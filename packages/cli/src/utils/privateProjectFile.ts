import { lstatSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { isPrivateProjectFile, realFilePath } from "@hyperframes/studio-server/safe-path";

import { isPrivateOutsideFile, linksOutside } from "@hyperframes/studio-server/outside-file";
export { isPrivateOutsideFile, linksOutside } from "@hyperframes/studio-server/outside-file";

const ENV_FILE = /^\.env([._-].*|rc)?$/;
const CREDENTIAL_FILES = new Set([
  ".npmrc",
  ".yarnrc",
  ".yarnrc.yml",
  ".pypirc",
  "pip.conf",
  "pip.ini",
  ".netrc",
  "_netrc",
  ".git-credentials",
  ".gitconfig",
  ".mcp.json",
]);
const PRIVATE_FOLDERS = new Set([
  ".ssh",
  ".aws",
  ".gnupg",
  ".docker",
  ".kube",
  ".azure",
  ".claude",
  ".codex",
  ".cursor",
  ".agents",
  ".gemini",
  ".vscode",
  ".idea",
]);
const PRIVATE_CONFIG_FOLDERS = new Set(["gcloud", "gh"]);
const KEY_FILE = /^(?:id_(?:rsa|dsa|ecdsa|ed25519)|.*\.(?:pem|key|p12|pfx)$)/;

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
  return relative(root, full) && withinReceivedRoot(root, full) ? full : null;
}

function withinReceivedRoot(root: string, path: string): boolean {
  const fromRoot = relative(root, path);
  return fromRoot !== ".." && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot);
}

function receivedPathKey(path: string): string {
  const normalized = path.normalize("NFC");
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

function receivedFileIdentity(root: string, path: string): string | undefined {
  if (!withinReceivedRoot(root, realFilePath(dirname(path)))) return undefined;
  try {
    const stat = lstatSync(path, { bigint: true });
    return stat.ino === 0n ? undefined : `${stat.dev}:${stat.ino}`;
  } catch {
    return undefined;
  }
}

export function receivedFiles(projectDir: string): (path: string) => boolean {
  const project = realFilePath(resolve(projectDir));
  const files = new Map<string, { root: string; path: string }>();
  for (let root = project; ; root = dirname(root)) {
    const listed = readReceivedRecord(root);
    if (listed === null) return () => true;
    for (const entry of listed ?? []) {
      const path = receivedPath(root, entry);
      if (path === null) return () => true;
      files.set(receivedPathKey(path), { root, path });
    }
    if (dirname(root) === root) break;
  }
  let identities: Set<string> | undefined;
  return (path) => {
    const full = receivedPath(project, path);
    if (full === null || files.has(receivedPathKey(full))) return true;
    if (files.size === 0) return false;
    identities ??= new Set(
      [...files.values()].flatMap(({ root, path }) => receivedFileIdentity(root, path) ?? []),
    );
    const identity = receivedFileIdentity(project, full);
    return identity !== undefined && identities.has(identity);
  };
}

function fileSegment(segment: string): string {
  const name = (segment.split(":", 1)[0] ?? "").toLowerCase();
  let end = name.length;
  while (end > 0 && (name[end - 1] === "." || name[end - 1] === " ")) end--;
  return name.slice(0, end);
}

function isCredentialOrToolStatePath(path: string): boolean {
  const segments = path.split(/[\\/]/).map(fileSegment);
  const name = segments.at(-1) ?? "";
  return (
    CREDENTIAL_FILES.has(name) ||
    KEY_FILE.test(name) ||
    segments.some(
      (segment, index) =>
        PRIVATE_FOLDERS.has(segment) ||
        (segment === ".config" && PRIVATE_CONFIG_FOLDERS.has(segments[index + 1] ?? "")),
    )
  );
}

function isPrivateFile(
  projectDir: string,
  filePath: string,
  isPrivatePath: (path: string) => boolean,
): boolean {
  return (
    isPrivatePath(relative(projectDir, filePath)) ||
    isPrivatePath(relative(realFilePath(projectDir), realFilePath(filePath))) ||
    isPrivateProjectFile(projectDir, filePath)
  );
}

export function isPrivateCompositionFile(projectDir: string, filePath: string): boolean {
  return isPrivateFile(projectDir, filePath, isEnvOrGitPath);
}

/** Exclude credentials and tool state by both the requested spelling and the resolved path. */
export function isPrivateArchiveFile(projectDir: string, filePath: string): boolean {
  return isPrivateFile(
    projectDir,
    filePath,
    (path) => isEnvOrGitPath(path) || isCredentialOrToolStatePath(path),
  );
}
