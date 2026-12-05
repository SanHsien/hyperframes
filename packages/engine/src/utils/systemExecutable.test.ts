import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { findSystemExecutable } from "./systemExecutable.js";

it.runIf(process.platform === "win32")("uses System32 for the Windows process probe", () => {
  const root = process.env.SystemRoot ?? "C:\\Windows";
  expect(findSystemExecutable("tasklist")).toBe(
    realpathSync.native(join(root, "System32", "tasklist.exe")),
  );
});

it.runIf(process.platform === "win32")(
  "skips project-local folders when resolving optional tools",
  () => {
    const root = mkdtempSync(join(tmpdir(), "hf-tool-path-"));
    const cwd = process.cwd();
    const project = join(root, "project");
    const localBin = join(project, "bin");
    const installedBin = join(root, "installed");
    try {
      mkdirSync(localBin, { recursive: true });
      mkdirSync(installedBin);
      writeFileSync(join(localBin, "nvidia-smi.exe"), "");
      const installed = join(installedBin, "nvidia-smi.exe");
      writeFileSync(installed, "");
      vi.stubEnv("SystemRoot", join(root, "unused-system"));
      vi.stubEnv("ProgramW6432", join(root, "unused-programs"));
      vi.stubEnv("PATH", `bin;${localBin};${installedBin}`);
      process.chdir(project);
      expect(findSystemExecutable("nvidia-smi")).toBe(realpathSync.native(installed));
    } finally {
      process.chdir(cwd);
      vi.unstubAllEnvs();
      rmSync(root, { recursive: true, force: true });
    }
  },
);
