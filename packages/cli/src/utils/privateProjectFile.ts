import { readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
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

export function receivedFiles(projectDir: string): (path: string) => boolean {
  let listed: unknown;
  try {
    listed = JSON.parse(
      readFileSync(join(projectDir, ".hyperframes", "received-files.json"), "utf-8"),
    ).files;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return () => false;
  }
  if (!Array.isArray(listed)) return () => true;
  if (!listed.every((path) => typeof path === "string")) return () => true;
  const key = (path: string) => {
    const full = resolve(projectDir, path.replaceAll("\\", "/")).normalize("NFC");
    return process.platform === "win32" ? full.toLowerCase() : full;
  };
  const files = new Set(listed.map(key));
  return (path) => files.has(key(path));
}

/** Project files no composition loads, so none is served or uploaded for one: env files, Git data, tool records. */
export function isPrivateCompositionFile(projectDir: string, filePath: string): boolean {
  return (
    isEnvOrGitPath(relative(projectDir, filePath)) ||
    isEnvOrGitPath(relative(realFilePath(projectDir), realFilePath(filePath))) ||
    isPrivateProjectFile(projectDir, filePath)
  );
}
