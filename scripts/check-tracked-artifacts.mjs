import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FORBIDDEN_BASENAMES = new Set([".DS_Store"]);
const ALLOWED_SYMLINKS = new Set([
  "packages/cli/src/audio/scripts",
  "packages/producer/tests/render-symlinked-assets/src/shared",
]);

export function isForbiddenTrackedPath(filePath) {
  const normalized = filePath.replaceAll("\\", "/");
  const segments = normalized.split("/");
  return segments.includes("node_modules") || FORBIDDEN_BASENAMES.has(segments.at(-1));
}

export function findForbiddenTrackedPaths(filePaths) {
  return filePaths.filter(isForbiddenTrackedPath).sort();
}

function gitIndexListing(cwd, ...args) {
  const result = spawnSync("git", ["ls-files", "-z", ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(result.stderr.trim() || `git ls-files exited with status ${result.status}`);
  }
  return result.stdout.split("\0").filter(Boolean);
}

export function readTrackedPaths(cwd = process.cwd()) {
  return gitIndexListing(cwd);
}

export function findUnexpectedSymlinks(entries) {
  const paths = entries
    .filter((entry) => entry.startsWith("120000 "))
    .map((entry) => entry.slice(entry.indexOf("\t") + 1));
  return [...new Set(paths.filter((path) => !ALLOWED_SYMLINKS.has(path)))].sort();
}

export function checkTrackedArtifacts(cwd = process.cwd()) {
  return findForbiddenTrackedPaths(readTrackedPaths(cwd));
}

function main() {
  const forbidden = checkTrackedArtifacts();
  const unexpectedLinks = findUnexpectedSymlinks(gitIndexListing(process.cwd(), "--stage"));
  if (forbidden.length === 0 && unexpectedLinks.length === 0) {
    console.log("Tracked artifact check passed.");
    return;
  }

  if (forbidden.length > 0) {
    console.error("Forbidden generated artifacts are tracked by Git:");
    for (const filePath of forbidden) console.error(`- ${filePath}`);
    console.error("Remove these paths from the index; .gitignore already excludes them.");
  }
  if (unexpectedLinks.length > 0) {
    console.error("Unexpected symbolic links are tracked by Git:");
    for (const path of unexpectedLinks) console.error(`- ${JSON.stringify(path)}`);
  }
  process.exitCode = 1;
}

const entryPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (entryPath === fileURLToPath(import.meta.url)) main();
