import { accessSync, constants, realpathSync, statSync } from "node:fs";
import { delimiter, isAbsolute, join, relative, sep } from "node:path";

type SystemExecutable = "nvidia-smi" | "vm_stat" | "ps" | "tasklist";

function isLocalAbsolute(path: string): boolean {
  if (!isAbsolute(path)) return false;
  return process.platform !== "win32" || /^[a-z]:[\\/]/i.test(path);
}

function isWithin(parent: string, path: string): boolean {
  const rel = relative(parent, path);
  return rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

function windowsFolders(name: SystemExecutable, pathFolders: string[]): string[] {
  const system = join(process.env.SystemRoot || "C:\\Windows", "System32");
  if (name === "tasklist") return [system];
  if (name !== "nvidia-smi") return [];
  const programFiles = process.env.ProgramW6432 || process.env.ProgramFiles || "C:\\Program Files";
  return [system, join(programFiles, "NVIDIA Corporation", "NVSMI"), ...pathFolders];
}

function candidateFolders(name: SystemExecutable): string[] {
  const pathFolders = (process.env.PATH ?? "").split(delimiter);
  if (process.platform === "win32") return windowsFolders(name, pathFolders);
  if (name === "ps") return ["/bin", "/usr/bin"];
  if (name === "vm_stat") return ["/usr/bin"];
  if (name === "nvidia-smi") return ["/usr/bin", "/usr/lib/wsl/lib", ...pathFolders];
  return [];
}

/** Resolve an optional system probe without shell or working-directory lookup. */
export function findSystemExecutable(name: SystemExecutable): string | undefined {
  const filename = process.platform === "win32" ? `${name}.exe` : name;
  const cwd = realpathSync.native(process.cwd());
  for (const raw of new Set(candidateFolders(name))) {
    const dir = raw.trim().replace(/^"(.+)"$/, "$1");
    if (!isLocalAbsolute(dir) || isWithin(cwd, dir)) continue;
    const candidate = join(dir, filename);
    try {
      const file = realpathSync.native(candidate);
      if (!isLocalAbsolute(file) || isWithin(cwd, file) || !statSync(file).isFile()) continue;
      if (process.platform !== "win32") accessSync(file, constants.X_OK);
      return file;
    } catch {
      // Optional helpers may not be installed.
    }
  }
  return undefined;
}
