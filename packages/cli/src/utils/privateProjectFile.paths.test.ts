import { describe, expect, it, vi } from "vitest";
import { linksOutside, isPrivateOutsideFile } from "./privateProjectFile.js";

// Pure Windows path checks; never contact an actual UNC server or drive.
vi.mock("@hyperframes/studio-server/safe-path", () => ({
  realFilePath: (path: string) => path,
  isPrivateProjectFile: () => false,
}));
vi.mock("node:os", () => ({ homedir: () => "C:/home" }));

describe.skipIf(process.platform !== "win32")("Windows upload identities", () => {
  it.each([
    ["C:/work/p", "c:/WORK/p/logo.png", false],
    ["C:/work/p", "C:/work/p/../secret.png", true],
    ["C:/work/p", "D:/work/p/logo.png", true],
    ["//server/share/p", "//SERVER/SHARE/p/logo.png", false],
    ["//server/share/p", "//server/other/p/logo.png", true],
  ])("compares %s to %s", (project, target, expected) => {
    expect(linksOutside(project, target)).toBe(expected);
  });

  it("blocks an ancestor's hidden directory from a nested hidden worktree", () => {
    expect(isPrivateOutsideFile("C:/work/.tool/worktrees/p", "C:/work/.tool/auth/logo.png")).toBe(
      true,
    );
    expect(
      isPrivateOutsideFile("C:/work/.tool/worktrees/p", "C:/work/.tool/worktrees/shared/logo.png"),
    ).toBe(false);
  });

  it.each([
    [
      "C:/home/Library/CloudStorage/Dropbox/p",
      "C:/home/Library/Application Support/app/key.png",
      true,
    ],
    ["C:/home/Library/Mobile Documents/iCloud/p", "C:/home/Library/Cookies/key.png", true],
    ["C:/work/p", "C:/home/Library/CloudStorage/Dropbox/shared/logo.png", false],
    ["C:/home/AppData/Local/Temp/p", "C:/home/AppData/Roaming/app/key.png", true],
    ["C:/home/AppData/Local/Temp/p", "C:/home/AppData/Local/Temp/shared/logo.png", false],
    ["C:/work/p", "C:/work/AppData/logo.png", false],
  ])("classifies %s -> %s without reading home data", (project, target, expected) => {
    expect(isPrivateOutsideFile(project, target)).toBe(expected);
  });
});
