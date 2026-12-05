import { accessSync, constants, realpathSync, statSync } from "node:fs";
import { delimiter, isAbsolute, join, relative, sep } from "node:path";

function pathKeys(env: NodeJS.ProcessEnv): string[] {
  if (process.platform !== "win32") return ["PATH"];
  const keys = Object.keys(env)
    .filter((key) => key.toUpperCase() === "PATH")
    .sort();
  return keys.length ? keys : ["Path"];
}

function isLocalAbsolute(path: string): boolean {
  return isAbsolute(path) && (process.platform !== "win32" || /^[a-z]:[\\/]/i.test(path));
}

function outsideProject(path: string, project: string): boolean {
  const rel = relative(project, path);
  return rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel);
}

function trustedPathFolders(pathValue: string, project: string): string[] {
  const folders = new Set<string>();
  for (const entry of pathValue.split(delimiter)) {
    const directory = entry.trim().replace(/^"(.+)"$/, "$1");
    if (!isLocalAbsolute(directory) || !outsideProject(directory, project)) continue;
    try {
      const canonical = realpathSync.native(directory);
      if (
        isLocalAbsolute(canonical) &&
        outsideProject(canonical, project) &&
        statSync(canonical).isDirectory()
      ) {
        folders.add(canonical);
      }
    } catch {
      // Stale PATH entries cannot locate helpers.
    }
  }
  return [...folders];
}

/** Scope implicit helper resolution to existing local folders outside the project. */
export function withOnlyTrustedPathFolders(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const keys = pathKeys(env);
  const project = realpathSync.native(process.cwd());
  const folders = trustedPathFolders(env[keys[0]!] ?? "", project);
  // A file cannot be searched as a directory. Empty PATH would imply the current directory.
  const sanitizedPath = folders.length ? folders.join(delimiter) : process.execPath;
  const scoped = { ...env };
  for (const key of keys) scoped[key] = sanitizedPath;
  skipWorkingDirectoryInExeSearch(scoped);
  return scoped;
}

/** Resolve one helper before launch, including the target of any executable symlink. */
export function findTrustedCliExecutable(name: "docker" | "unzip"): string | undefined {
  const project = realpathSync.native(process.cwd());
  const key = pathKeys(process.env)[0]!;
  const filename = process.platform === "win32" ? `${name}.exe` : name;
  for (const folder of trustedPathFolders(process.env[key] ?? "", project)) {
    try {
      const file = realpathSync.native(join(folder, filename));
      if (!isLocalAbsolute(file) || !outsideProject(file, project) || !statSync(file).isFile())
        continue;
      if (process.platform !== "win32") accessSync(file, constants.X_OK);
      return file;
    } catch {
      // Keep looking for an installed executable.
    }
  }
  return undefined;
}

/** Disable implicit Windows executable lookup in the project directory. */
export function skipWorkingDirectoryInExeSearch(
  env: NodeJS.ProcessEnv = process.env,
  platform: NodeJS.Platform = process.platform,
): void {
  if (platform === "win32") env.NoDefaultCurrentDirectoryInExePath ??= "1";
}

const scoped = withOnlyTrustedPathFolders(process.env);
for (const key of pathKeys(process.env)) process.env[key] = scoped[key];
skipWorkingDirectoryInExeSearch();
