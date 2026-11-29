// @vitest-environment node
import {
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { snapshotBeforeWrite } from "./backupJournal.js";
import { stampProjectHfIds } from "./hfIdPersist.js";
import { createPreviewDocumentStore } from "./previewDocumentStore.js";
import { cleanupProxyCache } from "./proxyCache.js";
import { projectHistoryId } from "../history/historyId.js";
import { pruneThumbnailCache } from "../routes/thumbnail.js";

function project() {
  const dir = mkdtempSync(join(tmpdir(), "hf-owned-folder-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const html = join(dir, "index.html");
  const records = join(dir, ".hyperframes");
  const userFiles = join(dir, "user-files");
  mkdirSync(records);
  mkdirSync(userFiles);
  writeFileSync(html, '<div data-composition-id="scene"><p>Test</p></div>');
  return { dir, html, records, userFiles };
}

function linkFolder(target: string, path: string): void {
  symlinkSync(target, path, process.platform === "win32" ? "junction" : "dir");
}

it("leaves user files alone when a backup or preview folder is redirected inside the project", () => {
  const { dir, html, records, userFiles } = project();
  writeFileSync(join(userFiles, "note.txt"), "keep");
  linkFolder(userFiles, join(records, "backup"));
  linkFolder(userFiles, join(records, "preview"));

  expect(snapshotBeforeWrite(dir, html).backupPath).toBeNull();
  createPreviewDocumentStore(dir, "salt").write("key", "<html></html>");
  expect(readdirSync(userFiles)).toEqual(["note.txt"]);
});

it("replaces a hard-linked stamp record without changing the file it was linked to", () => {
  const { dir, records, userFiles } = project();
  const original = join(userFiles, "notes.txt");
  const record = join(records, "hf-ids-stamped.json");
  writeFileSync(original, "keep");
  linkSync(original, record);
  stampProjectHfIds(dir);
  expect(readFileSync(original, "utf-8")).toBe("keep");
  expect(JSON.parse(readFileSync(record, "utf-8"))).toHaveProperty("index.html");
});

it("skips pruning linked thumbnail and proxy cache directories", () => {
  const { dir, userFiles } = project();
  const thumbnails = join(dir, ".thumbnails");
  const proxies = join(dir, ".transcode-cache");
  const now = Date.now();
  const old = new Date(now - 30 * 24 * 60 * 60 * 1000);
  const file = join(userFiles, `${"a".repeat(64)}.mp4`);
  writeFileSync(file, "keep");
  linkFolder(userFiles, thumbnails);
  linkFolder(userFiles, proxies);
  utimesSync(file, old, old);

  expect(cleanupProxyCache(proxies, { maxIdleMs: 1, now }).removed).toEqual([]);
  pruneThumbnailCache(thumbnails, new Set(), now);
  expect(readFileSync(file, "utf-8")).toBe("keep");
});

it("writes a copied project's new history ID without changing the hard-linked original", () => {
  const { dir, records, userFiles } = project();
  const oldId = "00000000-0000-0000-0000-000000000001";
  const original = join(userFiles, "history-id");
  const historyRoot = join(dir, "history");
  mkdirSync(join(historyRoot, oldId), { recursive: true });
  writeFileSync(join(historyRoot, oldId, "project.json"), '{"ino":-1,"born":-1}');
  writeFileSync(original, `${oldId}\n`);
  linkSync(original, join(records, "history-id"));

  const id = projectHistoryId(dir, historyRoot);
  expect(id).not.toBe(oldId);
  expect(readFileSync(original, "utf-8")).toBe(`${oldId}\n`);
  expect(readFileSync(join(records, "history-id"), "utf-8")).toBe(`${id}\n`);
});
