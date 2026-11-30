import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import AdmZip from "adm-zip";
import { afterEach, describe, expect, it } from "vitest";
import { createPublishArchive, stagePublishFiles } from "./publishProject.js";

const roots: string[] = [];
afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

function project(reference: string, received?: unknown, target = "shared/logo.png") {
  const root = mkdtempSync(join(tmpdir(), "hf-boundary-"));
  roots.push(root);
  const dir = join(root, "p");
  mkdirSync(join(dir, ".hyperframes"), { recursive: true });
  mkdirSync(dirname(join(root, target)), { recursive: true });
  writeFileSync(join(root, target), "OUTSIDE_BYTES");
  writeFileSync(join(dir, "index.html"), `<img src="${reference.replaceAll("<root>", root)}">`);
  if (received !== undefined) {
    writeFileSync(join(dir, ".hyperframes/received-files.json"), JSON.stringify(received));
  }
  return { root, dir };
}

const outside = (dir: string) =>
  [...stagePublishFiles(dir, Infinity).keys()].filter((key) => key.startsWith("_ext/"));

describe("upload boundary", () => {
  it.each(["../.ssh/key.png", "<root>/.ssh/key.png", "%2e%2e/.ssh/key.png"])(
    "never archives a private outside file: %s",
    (reference) => {
      const { dir } = project(reference, undefined, ".ssh/key.png");
      expect(outside(dir)).toEqual([]);
      expect(
        new AdmZip(createPublishArchive(dir).buffer)
          .getEntries()
          .some((entry) => entry.getData().includes(Buffer.from("OUTSIDE_BYTES"))),
      ).toBe(false);
    },
  );

  it.each(["../shared/logo.png", "<root>/shared/logo.png", "%2e%2e/shared/logo.png"])(
    "never copies an imported page's outside reference: %s",
    (reference) => {
      const { dir } = project(reference, { files: ["index.html"] });
      expect(outside(dir)).toEqual([]);
    },
  );

  it.each([
    // Only Windows compares received paths without case.
    ...(process.platform === "win32"
      ? [{ files: ["INDEX.HTML"] }, { files: ["./INDEX.HTML"] }]
      : [{ files: ["./index.html"] }]),
    { files: ["scenes/../index.html"] },
    { broken: true },
  ])("normalizes received paths or fails closed: %j", (record) => {
    const { dir } = project("../shared/logo.png", record);
    expect(outside(dir)).toEqual([]);
  });

  it("fails closed on an unreadable received record", () => {
    const { dir } = project("../shared/logo.png");
    writeFileSync(join(dir, ".hyperframes/received-files.json"), "{broken");
    expect(outside(dir)).toEqual([]);
  });

  it("blocks an imported reference through a Windows junction", () => {
    const { root, dir } = project("linked/logo.png", { files: ["index.html"] });
    symlinkSync(join(root, "shared"), join(dir, "linked"), "junction");
    expect([...stagePublishFiles(dir, Infinity).keys()]).toEqual(["index.html"]);
  });

  it("blocks private targets through an ignored junction reference", () => {
    const { root, dir } = project("linked/key.png", undefined, ".ssh/key.png");
    symlinkSync(join(root, ".ssh"), join(dir, "linked"), "junction");
    writeFileSync(join(dir, ".hyperframesignore"), "linked/\n");
    expect([...stagePublishFiles(dir, Infinity).keys()]).not.toContain("linked/key.png");
  });

  it("keeps ordinary authored outside media", () => {
    const { dir } = project("../shared/logo.png");
    expect(outside(dir)).toEqual(["_ext/shared/logo.png"]);
  });

  it.each(["json", "pdf", "txt"])("does not copy arbitrary outside .%s files", (extension) => {
    const { dir } = project(`../shared/file.${extension}`, undefined, `shared/file.${extension}`);
    expect(outside(dir)).toEqual([]);
  });
});
