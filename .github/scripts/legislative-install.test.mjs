import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { portableLock } from "./portable-npm-lock.mjs";

const installScript = resolve(".github/scripts/install-legislative-dependencies.sh");
const temporary = [];
afterEach(async () => {
  await Promise.all(temporary.splice(0).map(path => rm(path, { recursive: true, force: true })));
});

test("CI tarball conversion preserves every locked version and integrity", async () => {
  const original = JSON.parse(await readFile("package-lock.json", "utf8"));
  let injected = 0;
  for (const entry of Object.values(original.packages)) {
    if (!entry.resolved || !entry.integrity) continue;
    const url = new URL(entry.resolved);
    if (url.hostname !== "registry.npmjs.org") continue;
    entry.resolved = `https://package-firewall.replit.internal/npm${url.pathname}`;
    if (++injected === 2) break;
  }
  assert.equal(injected, 2);
  const { lock, changed } = portableLock(original);
  assert.equal(changed, injected);
  for (const [path, entry] of Object.entries(original.packages)) {
    const converted = lock.packages[path];
    assert.equal(converted.version, entry.version);
    assert.equal(converted.integrity, entry.integrity);
    const { resolved: oldUrl, ...oldMetadata } = entry;
    const { resolved: newUrl, ...newMetadata } = converted;
    assert.deepEqual(newMetadata, oldMetadata);
    if (converted.resolved) assert.notEqual(new URL(converted.resolved).hostname, "package-firewall.replit.internal");
  }
  assert.deepEqual(portableLock(lock), { lock, changed: 0 });
  assert.ok(Object.values(original.packages).some(p => p.resolved?.includes("package-firewall.replit.internal")));
});

test("the checked-in public lockfile needs no conversion", async () => {
  const original = JSON.parse(await readFile("package-lock.json", "utf8"));
  assert.deepEqual(portableLock(original), { lock: original, changed: 0 });
});

test("unsafe or unverifiable internal tarball URLs are rejected", () => {
  for (const entry of [
    { resolved: "http://package-firewall.replit.internal/other/pkg.tgz", integrity: "sha512-placeholder" },
    { resolved: "http://package-firewall.replit.internal/npm/pkg.tgz" },
    { resolved: "http://package-firewall.replit.internal/npm/pkg.tgz?token=private", integrity: "sha512-placeholder" },
  ]) assert.throws(() => portableLock({ packages: { "node_modules/pkg": entry } }));
});

async function simulate({ npmOutput = "", npmStatus = 0, tsx = true, smokeStatus = 0 } = {}) {
  const root = await mkdtemp(join(tmpdir(), "legislative-install-test-"));
  temporary.push(root);
  const bin = join(root, "bin");
  await mkdir(bin);
  await mkdir(join(root, "node_modules/.bin"), { recursive: true });
  await writeFile(join(bin, "npm"), `#!/usr/bin/env bash\nprintf '%s\\n' '${npmOutput}'\nexit ${npmStatus}\n`, { mode: 0o755 });
  // Simulates the CLI and import smoke check without network or a database.
  await writeFile(join(bin, "node"), `#!/usr/bin/env bash\nif [[ "$1" == "--import" ]]; then exit ${smokeStatus}; fi\nexit 0\n`, { mode: 0o755 });
  if (tsx) await writeFile(join(root, "node_modules/.bin/tsx"), "#!/usr/bin/env bash\nexit 0\n", { mode: 0o755 });
  return spawnSync("bash", [installScript], {
    cwd: root, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` }, encoding: "utf8",
  });
}

test("a real npm failure stops the step", async () => {
  const result = await simulate({ npmStatus: 1 });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /installation failed/);
});
test("an npm crash stops the step even if npm incorrectly exits zero", async () => {
  const result = await simulate({ npmOutput: "npm error Exit handler never called!" });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /reported an error despite returning success/);
});
test("missing tsx stops the step even after an apparently successful install", async () => {
  const result = await simulate({ tsx: false });
  assert.equal(result.status, 1);
  assert.match(result.stdout, /did not install the local tsx/);
});
test("a broken script dependency tree also stops the step", async () => {
  assert.equal((await simulate({ smokeStatus: 1 })).status, 1);
});
test("the step succeeds only after installation and runtime checks pass", async () => {
  const result = await simulate();
  assert.equal(result.status, 0, result.stderr);
});
