import * as childProcess from "node:child_process";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { chromeMajorCeiling, exceedsChromeCeiling, shellStarts } from "./chromeHostCeiling.js";

vi.mock("node:child_process", async (importOriginal) => {
  const original = await importOriginal<typeof childProcess>();
  return { ...original, spawnSync: vi.fn(original.spawnSync) };
});

describe("chromeMajorCeiling", () => {
  it.each([
    ["darwin", "21.6.0", 150],
    ["darwin", "22.1.0", undefined],
    ["linux", "21.0.0", undefined],
    ["win32", "10.0.19045", undefined],
  ])("%s %s -> %s", (platform, release, expected) => {
    expect(chromeMajorCeiling(platform, release)).toBe(expected);
  });
});

describe("exceedsChromeCeiling", () => {
  it.each([
    ["mac-152.0.7977.30", 150, true],
    ["mac_arm-150.0.7871.124", 150, false],
    ["151.0.1.2", 150, true],
    ["mac-152.0.7977.30", undefined, false],
  ])("%s with ceiling %s -> %s", (name, ceiling, expected) => {
    expect(exceedsChromeCeiling(name, ceiling)).toBe(expected);
  });
});

it("probes a shell again with the required sandbox after an unrestricted probe", () => {
  const spawn = vi.mocked(childProcess.spawnSync);
  spawn.mockReturnValue({
    status: 0,
    signal: null,
    output: [],
    pid: 1,
    stdout: Buffer.alloc(0),
    stderr: Buffer.alloc(0),
  });
  try {
    vi.stubEnv("HYPERFRAMES_CHROME_SANDBOX", "0");
    expect(shellStarts("mock-headless-shell")).toBe(true);
    vi.stubEnv("HYPERFRAMES_CHROME_SANDBOX", "1");
    expect(shellStarts("mock-headless-shell")).toBe(true);
    expect(spawn).toHaveBeenCalledTimes(2);
    expect(spawn.mock.calls[0]?.[1]).toContain("--no-sandbox");
    expect(spawn.mock.calls[1]?.[1]).toEqual(["--dump-dom", "about:blank"]);
  } finally {
    spawn.mockReset();
    vi.unstubAllEnvs();
  }
});

describe.skipIf(process.platform === "win32")("shellStarts", () => {
  it("returns at its timeout even when the shell ignores SIGTERM", () => {
    const dir = mkdtempSync(join(tmpdir(), "hf-shell-probe-"));
    const binary = join(dir, "shell.sh");
    writeFileSync(binary, "#!/bin/sh\ntrap '' TERM\nsleep 6\n");
    chmodSync(binary, 0o755);
    const started = Date.now();
    try {
      expect(shellStarts(binary, 300)).toBe(false);
      expect(Date.now() - started).toBeLessThan(3000);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
