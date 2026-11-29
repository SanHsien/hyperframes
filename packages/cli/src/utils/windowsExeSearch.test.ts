import { expect, it } from "vitest";
import { skipWorkingDirectoryInExeSearch } from "./windowsExeSearch.js";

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
