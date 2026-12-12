import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { buildPublishFileMap, stagePublishFiles } from "./publishProject.js";

it("stages composition assets while excluding credential and agent state files", () => {
  const project = mkdtempSync(join(tmpdir(), "hf-publish-private-"));
  try {
    for (const name of [
      "index.html",
      "assets/main.css",
      "assets/.NPMRC",
      "assets/signing.PEM",
      ".config/gh/hosts.yml",
      ".codex/settings.json",
    ]) {
      const path = join(project, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(
        path,
        name === "index.html" ? '<link rel="stylesheet" href="assets/main.css">' : "fixture",
      );
    }
    writeFileSync(join(project, ".hyperframesignore"), "!.*\n!**/.*\n");
    const expected = [".hyperframesignore", "assets/main.css", "index.html"];
    expect([...buildPublishFileMap(project).keys()].sort()).toEqual(expected);
    expect([...stagePublishFiles(project, 1).keys()].sort()).toEqual(expected);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});
