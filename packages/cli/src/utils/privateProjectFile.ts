import { lstatSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { isPrivateProjectFile, realFilePath } from "@hyperframes/studio-server/safe-path";

import { isPrivateOutsideFile, linksOutside } from "@hyperframes/studio-server/outside-file";
export { isPrivateOutsideFile, linksOutside } from "@hyperframes/studio-server/outside-file";

const ENV_FILE = /^\.env([._-].*|rc)?$/;

export function isEnvOrGitPath(path: string): boolean {
  const segments = path.toLowerCase().split(/[\\/]/);
  return segments.includes(".git") || ENV_FILE.test(segments.at(-1) ?? "");
}

export function linksToPrivateOutsideFile(projectDir: string, filePath: string): boolean {
  return linksOutside(projectDir, filePath) && isPrivateOutsideFile(projectDir, filePath);
}

function readReceivedRecord(root: string): string[] | null | undefined {
  const directory = join(root, ".hyperframes");
  const record = join(directory, "received-files.json");
  try {
    if (!lstatSync(directory).isDirectory() || !lstatSync(record).isFile()) return null;
    const listed: unknown = JSON.parse(readFileSync(record, "utf-8"))?.files;
    return Array.isArray(listed) && listed.every((path) => typeof path === "string")
      ? listed
      : null;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? undefined : null;
  }
}

function receivedPath(root: string, path: string): string | null {
  const portablePath = path.replaceAll("\\", "/");
  if (portablePath.startsWith("/") || /^[a-z]:/i.test(portablePath) || portablePath.includes("\0"))
    return null;
  const full = resolve(root, portablePath);
  const fromRoot = relative(root, full);
  if (!fromRoot || fromRoot === ".." || fromRoot.startsWith(`..${sep}`) || isAbsolute(fromRoot))
    return null;
  const normalized = full.normalize("NFC");
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

export function receivedFiles(projectDir: string): (path: string) => boolean {
  const project = realFilePath(resolve(projectDir));
  const files = new Set<string>();
  for (let root = project; ; root = dirname(root)) {
    const listed = readReceivedRecord(root);
    if (listed === null) return () => true;
    for (const entry of listed ?? []) {
      const key = receivedPath(root, entry);
      if (key === null) return () => true;
      files.add(key);
    }
    if (dirname(root) === root) break;
  }
  return (path) => {
    const key = receivedPath(project, path);
    return key === null || files.has(key);
  };
}

/** Project files no composition loads, so none is served or uploaded for one: env files, Git data, tool records. */
export function isPrivateCompositionFile(projectDir: string, filePath: string): boolean {
  return (
    isEnvOrGitPath(relative(projectDir, filePath)) ||
    isEnvOrGitPath(relative(realFilePath(projectDir), realFilePath(filePath))) ||
    isPrivateProjectFile(projectDir, filePath)
  );
}
