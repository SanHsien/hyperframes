/**
 * Content-addressing for a project directory, shared by the distributed-render
 * adapters' `deploySite` verbs.
 *
 * Each adapter uploads a project under `…/sites/<siteId>/` (AWS: a file list,
 * Cloud Run: a tarball) and skips content already uploaded. `siteId` is a
 * SHA-256 over the project's files so identical content always maps to the
 * same key — that contract has to be byte-identical across adapters, which is
 * exactly why it lives here rather than being copy-pasted per adapter.
 */

import { closeSync, openSync, readdirSync, readSync, realpathSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { isAbsolute, join, relative, sep } from "node:path";
import { PLAN_PROJECT_DIR_SKIP_SEGMENTS } from "./plan.js";

// Bump when the hashed set changes so uploads cached under an older scheme are never reused.
const SITE_ID_SCHEME = "site-v2\0";
const READ_CHUNK_BYTES = 256 * 1024;
// Env files hold the author's keys; no composition loads one, so none is uploaded.
const ENV_FILE = /^\.env([._-].*|rc)?$/i;

function isPrivateSitePath(path: string): boolean {
  const segments = path.toLowerCase().split(/[\\/]/);
  return segments.includes(".git") || ENV_FILE.test(segments.at(-1) ?? "");
}

function readSiteEntry(root: string, path: string, relativePath: string, isLink: boolean) {
  try {
    const realPath = realpathSync.native(path);
    const fromRoot = relative(root, realPath);
    if (isAbsolute(fromRoot) || fromRoot === ".." || fromRoot.startsWith(`..${sep}`))
      return undefined;
    if (isLink && isPrivateSitePath(realPath)) return undefined;
    return { realPath, stat: statSync(path) };
  } catch (err) {
    throw new Error(`[listSiteFiles] cannot read ${relativePath} (dangling symlink?)`, {
      cause: err,
    });
  }
}

function skipSiteEntry(name: string, relativeDir: string): boolean {
  return (
    isPrivateSitePath(name) || (relativeDir === "" && PLAN_PROJECT_DIR_SKIP_SEGMENTS.has(name))
  );
}

/**
 * The files a site upload ships, as `/`-separated paths under `projectDir`. Symlinks are followed
 * within the project (a linked root is allowed). Top-level {@link PLAN_PROJECT_DIR_SKIP_SEGMENTS}
 * are left out as the plan stage does. Env files and Git data are left out at every depth,
 * and a dangling symlink throws.
 */
export function listSiteFiles(projectDir: string): string[] {
  const files: string[] = [];
  const root = realpathSync.native(projectDir);
  const ancestors = new Set([root]);
  function walk(dir: string, rel: string): void {
    const entries = new Map(
      readdirSync(dir, { withFileTypes: true }).map((entry) => [entry.name, entry]),
    );
    for (const name of [...entries.keys()].sort()) {
      if (skipSiteEntry(name, rel)) continue;
      const full = join(dir, name);
      const relPath = rel === "" ? name : `${rel}/${name}`;
      const entry = readSiteEntry(root, full, relPath, entries.get(name)!.isSymbolicLink());
      if (!entry) continue;
      const { realPath: real, stat } = entry;
      if (stat.isFile()) {
        files.push(relPath);
      } else if (stat.isDirectory()) {
        // A folder linking back to an ancestor is skipped rather than walked forever.
        if (ancestors.has(real)) continue;
        ancestors.add(real);
        walk(full, relPath);
        ancestors.delete(real);
      }
    }
  }
  walk(projectDir, "");
  return files;
}

/**
 * SHA-256 over a scheme tag plus each of {@link listSiteFiles}'s paths and
 * bytes → 16-character hex prefix. The prefix is the `siteId`.
 *
 * The hash includes the relative path plus every byte of each file, so a
 * same-bytes rename still yields a fresh id. We trim to 16 chars because the
 * full 64 isn't useful in an object key for legibility. Pass `files` when the
 * caller already listed them, so the hashed set is the shipped set.
 * Files are read in fixed-size chunks, so no file is ever held whole in memory.
 */
export function hashProjectDir(
  projectDir: string,
  files: readonly string[] = listSiteFiles(projectDir),
): string {
  const hash = createHash("sha256").update(SITE_ID_SCHEME);
  const chunk = Buffer.allocUnsafe(READ_CHUNK_BYTES);
  for (const rel of files) {
    hash.update(rel);
    hash.update("\0");
    const fd = openSync(join(projectDir, rel), "r");
    try {
      let read: number;
      while ((read = readSync(fd, chunk, 0, chunk.length, null)) > 0) {
        hash.update(chunk.subarray(0, read));
      }
    } finally {
      closeSync(fd);
    }
  }
  return hash.digest("hex").slice(0, 16);
}
