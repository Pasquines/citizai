import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

// GitHub runners cannot reach Replit's package-cache host. These packages
// already have locked versions/integrities; only change their tarball origin
// in the disposable CI checkout, never resolve or upgrade dependencies.
export function portableLock(lock) {
  const result = structuredClone(lock);
  let changed = 0;
  for (const [path, entry] of Object.entries(result.packages ?? {})) {
    if (!entry.resolved) continue;
    const url = new URL(entry.resolved);
    if (url.hostname !== "package-firewall.replit.internal") continue;
    if (!["http:", "https:"].includes(url.protocol) || !url.pathname.startsWith("/npm/") ||
        url.username || url.password || url.search || url.hash || !entry.integrity) {
      throw new Error(`Cannot safely make locked package portable: ${path}`);
    }
    entry.resolved = `https://registry.npmjs.org/${url.pathname.slice("/npm/".length)}`;
    changed++;
  }
  return { lock: result, changed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2] ?? "package-lock.json";
  const { lock, changed } = portableLock(JSON.parse(await readFile(path, "utf8")));
  await writeFile(path, `${JSON.stringify(lock, null, 2)}\n`);
  console.log(`Prepared CI lockfile: ${changed} internal tarball URLs made portable; versions and integrity hashes preserved.`);
}
