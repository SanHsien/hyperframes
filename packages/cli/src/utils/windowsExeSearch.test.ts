import { mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { expect, it, vi } from "vitest";
import { skipWorkingDirectoryInExeSearch, withOnlyTrustedPathFolders } from "./windowsExeSearch.js";

it("opts Windows child processes out of implicit working-directory search", () => {
  const env: NodeJS.ProcessEnv = {};
  skipWorkingDirectoryInExeSearch(env, "win32");
  expect(env.NoDefaultCurrentDirectoryInExePath).toBe("1");
});

it("preserves an existing Windows setting and leaves other platforms alone", () => {
  const win = { NoDefaultCurrentDirectoryInExePath: "0" };
  const linux: NodeJS.ProcessEnv = {};
  skipWorkingDirectoryInExeSearch(win, "win32");
  skipWorkingDirectoryInExeSearch(linux, "linux");
  expect(win.NoDefaultCurrentDirectoryInExePath).toBe("0");
  expect(linux.NoDefaultCurrentDirectoryInExePath).toBeUndefined();
});

it("keeps installed helper folders and drops relative, missing and project folders", () => {
  const root = mkdtempSync(join(tmpdir(), "hf-cli-path-"));
  const project = join(root, "project");
  const local = join(project, "bin");
  const installed = join(root, "installed");
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(project);
  try {
    mkdirSync(local, { recursive: true });
    mkdirSync(installed);
    const PATH = ["", ".", local, join(root, "missing"), `"${installed}"`].join(delimiter);
    expect(withOnlyTrustedPathFolders({ PATH }).PATH).toBe(realpathSync.native(installed));
    expect(withOnlyTrustedPathFolders({ PATH: "." }).PATH).toBe(process.execPath);
  } finally {
    cwd.mockRestore();
    rmSync(root, { recursive: true, force: true });
  }
});
