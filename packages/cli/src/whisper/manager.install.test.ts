import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { ensureWhisper, findWhisper, WhisperUnavailableError } from "./manager.js";
const calls = vi.hoisted(() => ({ exec: vi.fn() }));
vi.mock("node:child_process", () => ({ execFileSync: calls.exec }));
vi.mock("node:os", async (original) => ({
  ...(await original<typeof import("node:os")>()),
  platform: () => "darwin",
}));
afterEach(() => {
  vi.unstubAllEnvs();
  calls.exec.mockReset();
});
it("never installs when the runtime vanishes after discovery and installation is disabled", async () => {
  const dir = mkdtempSync(join(tmpdir(), "hf-missing-runtime-"));
  const binary = join(dir, "whisper-cli");
  writeFileSync(binary, "runtime");
  vi.stubEnv("HYPERFRAMES_WHISPER_PATH", binary);
  calls.exec.mockImplementation((command: string, args: string[]) => {
    if ((command === "which" || command === "where") && args[0] !== "whisper-cli")
      return `/bin/${args[0]}\n`;
    throw new Error("not available");
  });
  try {
    expect(findWhisper()?.executablePath).toBe(binary);
    rmSync(binary);
    await expect(ensureWhisper({ installRuntime: false })).rejects.toBeInstanceOf(
      WhisperUnavailableError,
    );
    expect(
      calls.exec.mock.calls.filter(
        ([command]) => command === "brew" || command === "git" || command === "cmake",
      ),
    ).toEqual([]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

it("names the missing build tool when whisper.cpp cannot be built", async () => {
  vi.stubEnv("HYPERFRAMES_CACHE_DIR", mkdtempSync(join(tmpdir(), "hf-whisper-cache-")));
  vi.resetModules();
  const { ensureWhisper: ensure } = await import("./manager.js");
  calls.exec.mockImplementation((command: string, args: string[]) => {
    if ((command === "which" || command === "where") && args[0] !== "git")
      throw new Error("not available");
    return `/bin/${args[0]}\n`;
  });
  await expect(ensure()).rejects.toThrow(/cannot build whisper\.cpp: cmake not found on PATH/);
});

it("refuses to build when the whisper.cpp tag resolves to a different commit", async () => {
  const cache = mkdtempSync(join(tmpdir(), "hf-whisper-cache-"));
  vi.stubEnv("HYPERFRAMES_CACHE_DIR", cache);
  vi.resetModules();
  const { ensureWhisper: ensure } = await import("./manager.js");
  calls.exec.mockImplementation((command: string, args: string[]) => {
    if (command === "where" || command === "which") {
      if (args[0] === "brew" || args[0] === "whisper-cli") throw new Error("not available");
      return `/bin/${args[0]}\n`;
    }
    if (command === "git" && args[0] === "rev-parse") return `${"0".repeat(40)}\n`;
    return "";
  });
  try {
    await expect(ensure()).rejects.toThrow(/whisper\.cpp v1\.9\.5.*refusing to build/i);
    expect(calls.exec).toHaveBeenCalledWith(
      "git",
      expect.arrayContaining(["clone", "--branch", "v1.9.5"]),
      expect.any(Object),
    );
    expect(calls.exec.mock.calls.some(([command]) => command === "cmake")).toBe(false);
  } finally {
    rmSync(cache, { recursive: true, force: true });
  }
});

it("gives a Linux user one runnable line to get a working engine", async () => {
  vi.resetModules();
  vi.doMock("node:os", async (original) => ({
    ...(await original<typeof import("node:os")>()),
    platform: () => "linux",
  }));
  const { getInstallInstructions } = await import("./manager.js");
  expect(getInstallInstructions()).toContain("sudo apt-get install -y git cmake build-essential");
  vi.doUnmock("node:os");
});

it("gives a Windows user one runnable winget line, and finds a Release-built whisper-cli.exe", async () => {
  const cache = mkdtempSync(join(tmpdir(), "hf-whisper-cache-"));
  vi.stubEnv("HYPERFRAMES_CACHE_DIR", cache);
  vi.resetModules();
  vi.doMock("node:os", async (original) => ({
    ...(await original<typeof import("node:os")>()),
    platform: () => "win32",
  }));
  try {
    const { getInstallInstructions, findWhisper: find } = await import("./manager.js");
    expect(getInstallInstructions()).toContain("winget install -e --id Kitware.CMake");
    calls.exec.mockImplementation(() => {
      throw new Error("not available");
    });
    const exe = join(cache, "whisper", "whisper.cpp", "build", "bin", "Release", "whisper-cli.exe");
    mkdirSync(dirname(exe), { recursive: true });
    writeFileSync(exe, "binary");
    expect(find()?.executablePath).toBe(exe);
  } finally {
    vi.doUnmock("node:os");
    rmSync(cache, { recursive: true, force: true });
  }
});
