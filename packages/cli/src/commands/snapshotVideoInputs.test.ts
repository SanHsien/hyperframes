import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSnapshotVideoInputs } from "./snapshotVideoInputs.js";

const preview = "http://127.0.0.1:8123/";
let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "hf-snapshot-inputs-test-"));
  writeFileSync(join(project, "clip.mp4"), "local clip");
  writeFileSync(join(project, ".env"), "fixture");
});

afterEach(() => rmSync(project, { recursive: true, force: true }));

it("checks local video contents before returning a decoder input", async () => {
  writeFileSync(join(project, "missing-video.mp4"), "<!doctype html><title>Missing video</title>");
  const warn = vi.fn();
  const inputs = createSnapshotVideoInputs(project, preview, warn);
  try {
    const url = `${preview}missing-video.mp4`;
    expect(await Promise.all([inputs.resolve(url), inputs.resolve(url)])).toEqual([null, null]);
    expect(warn).toHaveBeenCalledTimes(1);
  } finally {
    await inputs.close();
  }
});

it("uses a project file only for the preview origin and reuses a staged remote clip", async () => {
  const download = vi.fn(async (_url: string, dir: string) => {
    const file = join(dir, "download.mp4");
    writeFileSync(file, "remote clip");
    return file;
  });
  const inputs = createSnapshotVideoInputs(project, preview, vi.fn(), download);
  const url = "https://media.example.com/clip.mp4";
  let downloaded: string | null = null;
  try {
    expect(await inputs.resolve(`${preview}clip.mp4`)).toBe(join(project, "clip.mp4"));
    expect(await inputs.resolve(`${preview}missing.mp4`)).toBeNull();
    expect(await inputs.resolve(`${preview}.env`)).toBeNull();
    const [first, second] = await Promise.all([inputs.resolve(url), inputs.resolve(url)]);
    downloaded = first;
    expect(first).not.toBeNull();
    expect(first).not.toBe(join(project, "clip.mp4"));
    expect(second).toBe(first);
    expect(download).toHaveBeenCalledExactlyOnceWith(
      url,
      expect.any(String),
      30_000,
      expect.any(AbortSignal),
    );
    expect(existsSync(first!)).toBe(true);
  } finally {
    await inputs.close();
  }
  expect(existsSync(downloaded!)).toBe(false);
});

it("skips disallowed formats and passes neither failed downloads nor URLs to extraction", async () => {
  const download = vi.fn().mockRejectedValue(new Error("download failed"));
  const warn = vi.fn();
  const inputs = createSnapshotVideoInputs(project, preview, warn, download);
  const url = "https://media.example.com/missing.mp4?token=fixture";
  try {
    expect(await inputs.resolve("http://media.example.com/clip.mp4")).toBeNull();
    expect(await inputs.resolve("https://127.0.0.1/clip.mp4")).toBeNull();
    expect(await inputs.resolve("data:video/mp4;base64,AA==")).toBeNull();
    expect(await inputs.resolve("http://[invalid")).toBeNull();
    expect(download).not.toHaveBeenCalled();
    expect(await Promise.all([inputs.resolve(url), inputs.resolve(url)])).toEqual([null, null]);
    expect(download).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls.flat()).toEqual([
      "Remote video from media.example.com could not be downloaded",
      "Remote video from 127.0.0.1 could not be downloaded",
      "Remote video from media.example.com could not be downloaded",
    ]);
  } finally {
    await inputs.close();
  }
});
