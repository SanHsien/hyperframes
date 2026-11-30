import { describe, expect, it, spyOn } from "bun:test";
import * as fs from "node:fs";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseVideoElements } from "@hyperframes/engine";
import { dropRefusedOutsideMedia } from "./assetMediaType.js";
import { collectExternalAssets, compileForRender } from "./htmlCompiler.js";
import { resolveLocalImageSourcePath } from "./animatedGifPrep.js";
import { createFileServer } from "./fileServer.js";

describe("local render outside-file policy", () => {
  it("leaves private locations and arbitrary file types out of compiled assets", () => {
    const root = mkdtempSync(join(tmpdir(), "hf-outside-policy-"));
    try {
      const project = join(root, "project");
      mkdirSync(project);
      mkdirSync(join(root, ".ssh"));
      writeFileSync(join(root, ".ssh", "image.png"), "private fixture");
      for (const name of [
        "notes.txt",
        "data.json",
        "report.pdf",
        "hero.png",
        "theme.css",
        "font.woff2",
        "app.js",
      ]) {
        writeFileSync(join(root, name), "fixture");
      }
      const html = `<html><head><link href="../notes.txt"><style>.x{background:url(../data.json)}</style></head><body><a href="../report.pdf">file</a><img src="../.ssh/image.png"><img src="../hero.png"><link href="../theme.css"><link href="../font.woff2"><script src="../app.js"></script></body></html>`;
      const assets = [...collectExternalAssets(html, project).externalAssets.values()];
      expect(assets.sort()).toEqual(
        ["hero.png", "theme.css", "font.woff2", "app.js"].map((name) => join(root, name)).sort(),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("does not serve project junctions to private or non-media outside files", async () => {
    const root = mkdtempSync(join(tmpdir(), "hf-outside-server-"));
    const project = join(root, "project");
    mkdirSync(project);
    mkdirSync(join(root, ".ssh"));
    mkdirSync(join(root, "shared"));
    writeFileSync(join(root, ".ssh", "image.png"), "private fixture");
    writeFileSync(join(root, "shared", "notes.txt"), "private fixture");
    writeFileSync(join(root, "shared", "hero.png"), "public fixture");
    symlinkSync(
      join(root, ".ssh"),
      join(project, "private"),
      process.platform === "win32" ? "junction" : "dir",
    );
    symlinkSync(
      join(root, "shared"),
      join(project, "shared"),
      process.platform === "win32" ? "junction" : "dir",
    );
    const server = await createFileServer({
      projectDir: project,
      headScripts: [],
      bodyScripts: [],
    });
    try {
      for (const path of ["private/image.png", "shared/notes.txt"]) {
        expect((await fetch(`${server.url}/${path}`)).status).toBe(404);
      }
      expect(await (await fetch(`${server.url}/shared/hero.png`)).text()).toBe("public fixture");
    } finally {
      await server.close();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("private linked render inputs", () => {
  function fixture() {
    const root = mkdtempSync(join(tmpdir(), "hf-private-input-"));
    const project = join(root, "project");
    mkdirSync(project);
    mkdirSync(join(root, ".ssh"));
    symlinkSync(
      join(root, ".ssh"),
      join(project, "private"),
      process.platform === "win32" ? "junction" : "dir",
    );
    return { root, project };
  }

  it("drops file-URL and percent-encoded private media before extraction", () => {
    const { root, project } = fixture();
    try {
      const file = join(root, ".ssh", "private clip.mp4");
      writeFileSync(file, "fixture");
      const composition = {
        videos: parseVideoElements(
          `<video id="url" src="${pathToFileURL(file).href}" data-start="0" data-duration="1"></video><video id="encoded" src="private/private%20clip.mp4" data-start="0" data-duration="1"></video>`,
        ),
        audios: [],
        images: [],
      };
      expect(composition.videos).toHaveLength(2);
      dropRefusedOutsideMedia({ projectDir: project, workDir: join(root, "work"), composition });
      expect(composition.videos).toHaveLength(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("does not prepare GIF or HEIC sources from a private junction", () => {
    const { root, project } = fixture();
    try {
      writeFileSync(join(root, ".ssh", "image.gif"), "fixture");
      expect(
        resolveLocalImageSourcePath("private/image.gif", {
          projectDir: project,
          downloadDir: join(root, "downloads"),
        }),
      ).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects a sub-composition linked to a private folder", async () => {
    const { root, project } = fixture();
    try {
      writeFileSync(
        join(root, ".ssh", "scene.html"),
        '<div data-composition-id="scene" data-duration="1"></div>',
      );
      const entry = join(project, "index.html");
      writeFileSync(
        entry,
        '<html><body><div data-composition-id="root" data-width="64" data-height="36" data-duration="1"><div data-composition-src="private/scene.html" data-start="0" data-duration="1"></div></div></body></html>',
      );
      await expect(compileForRender(project, entry, project)).rejects.toThrow(/private location/);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("does not embed a font linked to a private folder", async () => {
    const { root, project } = fixture();
    try {
      const bytes = Buffer.from("private-font-fixture");
      writeFileSync(join(root, ".ssh", "font.ttf"), bytes);
      const entry = join(project, "index.html");
      writeFileSync(
        entry,
        '<html><head><style>@font-face{font-family:Fixture;src:url(private/font.ttf)}</style></head><body><div data-composition-id="root" data-width="64" data-height="36" data-duration="1"></div></body></html>',
      );
      const compiled = await compileForRender(project, entry, project);
      expect(compiled.html).not.toContain(bytes.toString("base64"));
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Windows keeps the render work folder in AppData, which the policy treats as private. A hidden
// folder is private on every platform, so these tests cover the same case everywhere.
describe("the render's own downloads in a private location", () => {
  function fixture() {
    const root = mkdtempSync(join(tmpdir(), "hf-private-work-"));
    const project = join(root, "project");
    const downloadDir = join(root, ".work", "downloads");
    mkdirSync(project);
    mkdirSync(downloadDir, { recursive: true });
    return { root, project, downloadDir };
  }

  function silentWav(): Buffer {
    const samples = Buffer.alloc(8000 * 2);
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + samples.length, 4);
    header.write("WAVEfmt ", 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(8000, 24);
    header.writeUInt32LE(16000, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write("data", 36);
    header.writeUInt32LE(samples.length, 40);
    return Buffer.concat([header, samples]);
  }

  it("keeps downloaded media whose duration has to be measured", async () => {
    const { root, project, downloadDir } = fixture();
    try {
      // The downloader reuses this file, so the test needs no network.
      const url = "https://media.example.com/tone.wav";
      const name = createHash("md5").update(url).digest("hex").slice(0, 12);
      writeFileSync(join(downloadDir, `download_${name}.wav`), silentWav());
      const entry = join(project, "index.html");
      writeFileSync(
        entry,
        `<html><body><div data-composition-id="root" data-width="64" data-height="36" data-duration="1"><audio id="tone" src="${url}" data-start="0"></audio></div></body></html>`,
      );
      const compiled = await compileForRender(project, entry, downloadDir);
      expect(compiled.audios.map(({ id }) => id)).toEqual(["tone"]);
      expect(compiled.audios[0]!.end).toBeCloseTo(1);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("prepares a downloaded image but not one linked out of the download folder", () => {
    const { root, project, downloadDir } = fixture();
    try {
      const downloaded = join(downloadDir, "image.gif");
      writeFileSync(downloaded, "fixture");
      const url = "https://media.example.com/image.gif";
      const options = { projectDir: project, downloadDir };
      const sourceAssets = new Map([[url, downloaded]]);
      expect(resolveLocalImageSourcePath(url, { ...options, sourceAssets })).toBe(downloaded);
      expect(resolveLocalImageSourcePath("image.gif", options)).toBe(downloaded);

      mkdirSync(join(root, ".ssh"));
      writeFileSync(join(root, ".ssh", "image.gif"), "private fixture");
      symlinkSync(
        join(root, ".ssh"),
        join(downloadDir, "linked"),
        process.platform === "win32" ? "junction" : "dir",
      );
      const linked = join(downloadDir, "linked", "image.gif");
      expect(resolveLocalImageSourcePath("linked/image.gif", options)).toBeNull();
      expect(
        resolveLocalImageSourcePath(url, { ...options, sourceAssets: new Map([[url, linked]]) }),
      ).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

it.skipIf(process.platform !== "win32")(
  "never asks Windows to look up a network share named by the page",
  () => {
    const root = mkdtempSync(join(tmpdir(), "hf-network-root-"));
    const lookups: string[] = [];
    const exists = spyOn(fs, "existsSync").mockImplementation((path) => {
      lookups.push(String(path));
      return true;
    });
    try {
      const html = String.raw`<img src="\\server.invalid\share\first.png"><div style="background:url('\\server.invalid\share\second.png')"></div>`;
      const { externalAssets } = collectExternalAssets(html, root);
      expect(externalAssets.size).toBe(0);
      expect(lookups.filter((path) => path.includes("server.invalid"))).toEqual([]);
    } finally {
      exists.mockRestore();
      rmSync(root, { recursive: true, force: true });
    }
  },
);
