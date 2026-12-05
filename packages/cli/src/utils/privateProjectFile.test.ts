import { afterEach, describe, expect, it } from "vitest";
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isEnvOrGitPath, isPrivateCompositionFile, receivedFiles } from "./privateProjectFile.js";

let dir: string | undefined;

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
});

describe("isEnvOrGitPath", () => {
  it("names env files and Git folders, whatever the letter case", () => {
    expect(isEnvOrGitPath("/home/me/.env")).toBe(true);
    expect(isEnvOrGitPath("a\\.Env.Local")).toBe(true);
    expect(isEnvOrGitPath("repo/.git/config")).toBe(true);
    expect(isEnvOrGitPath(".envrc")).toBe(true);
    expect(isEnvOrGitPath("sub/.env-local")).toBe(true);
    expect(isEnvOrGitPath(".env_prod")).toBe(true);
    expect(isEnvOrGitPath(".environment.json")).toBe(false);
    expect(isEnvOrGitPath("assets/environment.png")).toBe(false);
    expect(isEnvOrGitPath("dotfiles.git/logo.png")).toBe(false);
  });
});

describe("isPrivateCompositionFile", () => {
  it("covers env files, Git data and tool records, not composition assets", () => {
    dir = mkdtempSync(join(tmpdir(), "hf-private-file-"));
    const at = (path: string) => isPrivateCompositionFile(dir!, join(dir!, path));

    expect(at(".env")).toBe(true);
    expect(at(".env.production")).toBe(true);
    expect(at("sub/.env")).toBe(true);
    expect(at(".git/HEAD")).toBe(true);
    expect(at(".hyperframes/history-turn.json")).toBe(true);
    expect(at(".hyperframes/prepared-assets/gif/a.webm")).toBe(false);
    expect(at(".media/clip.mp4")).toBe(false);
    expect(at("environment.png")).toBe(false);
    expect(at("index.html")).toBe(false);
  });

  it.skipIf(process.platform === "win32")(
    "follows a link inside the project to an env file",
    () => {
      dir = mkdtempSync(join(tmpdir(), "hf-private-file-"));
      writeFileSync(join(dir, ".env"), "KEY=secret");
      mkdirSync(join(dir, "assets"));
      symlinkSync(join(dir, ".env"), join(dir, "assets", "logo.png"));

      expect(isPrivateCompositionFile(dir, join(dir, "assets", "logo.png"))).toBe(true);
    },
  );
});

describe("receivedFiles", () => {
  it("retains both parent and nested import records during publication", () => {
    dir = mkdtempSync(join(tmpdir(), "hf-received-"));
    const nested = join(dir, "nested");
    mkdirSync(join(dir, ".hyperframes"), { recursive: true });
    mkdirSync(join(nested, ".hyperframes"), { recursive: true });
    writeFileSync(
      join(dir, ".hyperframes", "received-files.json"),
      JSON.stringify({ files: ["nested/from-parent.mp4"] }),
    );
    writeFileSync(
      join(nested, ".hyperframes", "received-files.json"),
      JSON.stringify({ files: ["from-child.mp4"] }),
    );

    const received = receivedFiles(nested);
    expect(received("from-parent.mp4")).toBe(true);
    expect(received("from-child.mp4")).toBe(true);
    expect(received("locally-created.mp4")).toBe(false);
  });

  it("matches another name for an imported file without matching a copy", () => {
    dir = mkdtempSync(join(tmpdir(), "hf-received-identity-"));
    mkdirSync(join(dir, ".hyperframes"));
    writeFileSync(join(dir, ".hyperframes", "received-files.json"), '{"files":["received.mp4"]}');
    const original = join(dir, "received.mp4");
    writeFileSync(original, "fixture");
    linkSync(original, join(dir, "alias.mp4"));
    writeFileSync(join(dir, "copy.mp4"), "fixture");

    const received = receivedFiles(dir);
    expect(received("alias.mp4")).toBe(true);
    expect(received("copy.mp4")).toBe(false);
  });
});
