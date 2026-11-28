import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";

const tracked = () => execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const text = path => readFileSync(path, "utf8");

test("only the required original upload is tracked and runtime asset imports exist", () => {
  assert.deepEqual(tracked().filter(path => path.startsWith("attached_assets/")), [
    "attached_assets/Citizai_icon_1773704198364.png",
  ]);
  const visit = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (/\.[jt]sx?$/.test(path)) {
        for (const match of text(path).matchAll(/@assets\/([^"'\s]+)/g)) {
          assert.ok(existsSync(join("attached_assets", match[1])), `Missing asset referenced by ${path}`);
        }
      }
    }
  };
  visit("client/src");
});

test("test screenshots and generated output are absent from the tracked tree", () => {
  const output = tracked().filter(path =>
    (!path.includes("/") && /\.(png|jpe?g|webp)$/.test(path)) ||
    /^(?:test-results|generated-artifacts|dist|playwright-report|coverage)\//.test(path));
  assert.deepEqual(output, []);
});

test("environment example contains only empty assignments and documents used settings", () => {
  const example = text(".env.example");
  const assignments = [...example.matchAll(/^([A-Z][A-Z0-9_]*)=(.*)$/gm)];
  assert.equal(assignments.length, new Set(assignments.map(match => match[1])).size);
  for (const [, name, value] of assignments) assert.equal(value.trim(), "", `${name} must not contain a value`);
  for (const name of [
    "DATABASE_URL", "CLERK_SECRET_KEY", "CLERK_PUBLISHABLE_KEY",
    "VITE_CLERK_PUBLISHABLE_KEY", "VITE_CLERK_PROXY_URL", "GEMINI_API_KEY",
    "CONGRESS_API_KEY", "DC_LIMS_API_KEY", "OPENSTATES_API_KEY", "GITHUB_TOKEN",
    "PORT", "NODE_ENV", "REPL_ID", "REPLIT_DEV_DOMAIN", "REPLIT_DEPLOYMENT",
  ]) assert.ok(example.includes(name), `Undocumented setting: ${name}`);
});

test("maintainer documentation has no broken local Markdown links", () => {
  for (const file of [
    "README.md", "CONTRIBUTING.md", "SECURITY.md", "CODE_OF_CONDUCT.md",
    "docs/security/secret-scan.md", "docs/development-test-access.md",
  ]) {
    for (const [, href] of text(file).matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:https?:|mailto:|#)/.test(href)) continue;
      assert.ok(existsSync(join(dirname(file), href.split("#")[0])), `${file} links to a missing file`);
    }
  }
});

test("dependency tarball locations work outside the internal package cache", () => {
  const lock = JSON.parse(text("package-lock.json"));
  for (const [path, entry] of Object.entries(lock.packages ?? {})) {
    assert.ok(!entry.resolved?.includes("package-firewall.replit.internal"), `Internal registry location: ${path}`);
  }
});

test("conduct, security, templates and the MIT license are present", () => {
  assert.ok(text("LICENSE").startsWith("MIT License"));
  assert.ok(text("CODE_OF_CONDUCT.md").includes("version 2.1"));
  assert.ok(!text("CODE_OF_CONDUCT.md").includes("INSERT CONTACT"));
  assert.ok(text("SECURITY.md").includes("context@pasquines.us"));
  for (const path of [
    ".github/ISSUE_TEMPLATE/bug_report.yml",
    ".github/ISSUE_TEMPLATE/feature_request.yml",
    ".github/ISSUE_TEMPLATE/data_source.yml",
    ".github/ISSUE_TEMPLATE/config.yml",
    ".github/PULL_REQUEST_TEMPLATE.md",
  ]) assert.ok(existsSync(path));
});

test("Git credential helper refuses other hosts and requires a supplied token", () => {
  const helper = "./scripts/security/git-askpass.sh";
  const run = (prompt, env = {}) => spawnSync(helper, [prompt], { env, encoding: "utf8" });
  for (const prompt of [
    "Password for 'https://example.org': ",
    "Password for 'https://x-access-token@github.com.example.org': ",
    "Password for 'https://x-access-token@github.com@evil.example': ",
  ]) {
    const result = run(prompt, { GITHUB_TOKEN: "fixture" });
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, "");
  }
  assert.equal(run("Username for 'https://github.com': ").stdout.trim(), "x-access-token");
  assert.equal(run("Password for 'https://x-access-token@github.com': ", { GITHUB_TOKEN: "fixture" }).stdout.trim(), "fixture");
  assert.notEqual(run("Password for 'https://x-access-token@github.com': ").status, 0);
});
