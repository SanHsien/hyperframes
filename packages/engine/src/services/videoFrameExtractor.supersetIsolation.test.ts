import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, it, vi } from "vitest";
import { extractAllVideoFrames, type VideoElement } from "./videoFrameExtractor.js";
import { runFfmpeg } from "../utils/runFfmpeg.js";

vi.mock("os", async (importOriginal) => ({
  ...(await importOriginal<typeof import("os")>()),
  cpus: () => Array(8).fill(null),
}));

vi.mock("../utils/ffprobe.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/ffprobe.js")>()),
  extractMediaMetadata: async () => ({
    durationSeconds: 10,
    videoStreamDurationSeconds: 10,
    width: 32,
    height: 32,
    fps: 4,
    videoCodec: "h264",
    hasAudio: false,
    isVFR: false,
    hasAlpha: false,
    colorSpace: null,
  }),
  keyframeGapSeconds: async () => 0,
}));

vi.mock("../utils/runFfmpeg.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/runFfmpeg.js")>()),
  runFfmpeg: vi.fn(),
}));

it("leaves a slow superset extraction's folder intact while another render finishes", async () => {
  const dir = mkdtempSync(join(tmpdir(), "hf-superset-isolation-"));
  const cacheDir = join(dir, "cache");
  const firstSource = join(dir, "first.mp4");
  const secondSource = join(dir, "second.mp4");
  writeFileSync(firstSource, "first");
  writeFileSync(secondSource, "second");
  const entered = Promise.withResolvers<string>();
  const release = Promise.withResolvers<void>();

  vi.mocked(runFfmpeg).mockImplementation(async (args) => {
    const pattern = args.at(-1) ?? "";
    if (pattern.includes("%05d")) {
      const source = args[args.indexOf("-i") + 1];
      if (source === firstSource && pattern.includes("__superset-")) {
        entered.resolve(dirname(pattern));
        await release.promise;
      }
      const duration = Number(args[args.indexOf("-t") + 1]);
      for (let frame = 1; frame <= duration * 4; frame++) {
        writeFileSync(pattern.replace("%05d", String(frame).padStart(5, "0")), source);
      }
    }
    return { success: true, exitCode: 0, stderr: "", durationMs: 0, terminationReason: "exit" };
  });

  const render = (src: string, prefix: string) => {
    const videos: VideoElement[] = [0, 2].map((mediaStart, index) => ({
      id: `${prefix}-${index}`,
      src,
      start: 0,
      end: 4,
      mediaStart,
      loop: false,
      hasAudio: false,
    }));
    return extractAllVideoFrames(videos, dir, { fps: 4, outputDir: join(dir, prefix) }, undefined, {
      extractCacheDir: cacheDir,
    });
  };

  const first = render(firstSource, "first");
  try {
    const firstFolder = await Promise.race([
      entered.promise,
      first.then(() => {
        throw new Error("The first render completed without a superset extraction");
      }),
    ]);
    expect(dirname(firstFolder)).toBe(cacheDir);
    const second = await render(secondSource, "second");
    expect(second.errors).toEqual([]);
    expect(second.extracted.map((clip) => clip.totalFrames)).toEqual([16, 16]);
    expect(existsSync(firstFolder)).toBe(true);
    release.resolve();
    const completed = await first;
    expect(completed.errors).toEqual([]);
    expect(completed.extracted.map((clip) => clip.totalFrames)).toEqual([16, 16]);
    for (const clip of completed.extracted) {
      expect(readFileSync(clip.framePaths.get(0)!, "utf8")).toBe(firstSource);
    }
    expect(readdirSync(cacheDir).filter((name) => name.startsWith("__superset-"))).toEqual([]);
  } finally {
    release.resolve();
    await Promise.allSettled([first]);
    rmSync(dir, { recursive: true, force: true });
  }
});
