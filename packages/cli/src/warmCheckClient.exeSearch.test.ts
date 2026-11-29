import { afterEach, expect, it, vi } from "vitest";
import { spawn } from "node:child_process";

vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>();
  return { ...actual, spawn: vi.fn(() => ({ unref() {} })) };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.skipIf(process.platform !== "win32")(
  "passes the Windows search setting to warm check",
  async () => {
    vi.stubEnv("NoDefaultCurrentDirectoryInExePath", undefined);
    const { startNextWarmCheck } = await import("./warmCheckClient.js");
    startNextWarmCheck({ address: "warm", token: "fixture" });

    expect(spawn).toHaveBeenCalledExactlyOnceWith(
      process.execPath,
      expect.any(Array),
      expect.objectContaining({
        env: expect.objectContaining({ NoDefaultCurrentDirectoryInExePath: "1" }),
      }),
    );
  },
);
