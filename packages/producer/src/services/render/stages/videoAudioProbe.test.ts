import { afterEach, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as engine from "@hyperframes/engine";
import { collectRenderMedia } from "../../renderMediaCollector.js";
import { appendVideoAudioFromProbe } from "./extractVideosStage.js";

const HAS_FFMPEG = spawnSync(engine.getFfmpegBinary(), ["-version"]).status === 0;

describe.skipIf(!HAS_FFMPEG)("appendVideoAudioFromProbe", () => {
  let dir: string;
  let originalNetworkSetting: string | undefined;
  beforeEach(() => {
    originalNetworkSetting = process.env.PRODUCER_RESTRICT_PAGE_NETWORK;
    dir = mkdtempSync(join(tmpdir(), "hf-video-audio-probe-"));
    mkdirSync(join(dir, "compiled"));
  });
  afterEach(() => {
    mock.restore();
    if (originalNetworkSetting === undefined) delete process.env.PRODUCER_RESTRICT_PAGE_NETWORK;
    else process.env.PRODUCER_RESTRICT_PAGE_NETWORK = originalNetworkSetting;
    rmSync(dir, { recursive: true, force: true });
  });

  const make = (name: string, withAudio: boolean) => {
    const args = [
      "-v",
      "error",
      "-y",
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=64x64:rate=25:duration=4",
    ];
    if (withAudio)
      args.push("-f", "lavfi", "-i", "sine=frequency=440:sample_rate=48000:duration=4");
    args.push("-c:v", "mpeg4", ...(withAudio ? ["-c:a", "aac"] : []), join(dir, name));
    expect(spawnSync(engine.getFfmpegBinary(), args).status).toBe(0);
  };

  it("adds the sound of a video that has some, once per source, without extracting any frames", async () => {
    make("talk.mp4", true);
    make("silent.mp4", false);
    const composition =
      collectRenderMedia(`<div data-composition-id="root" data-start="0" data-duration="8">
      <video id="a" src="talk.mp4" data-start="0" data-duration="2" data-has-audio="true"></video>
      <video id="b" src="talk.mp4" data-start="2" data-duration="2" data-media-start="1" data-has-audio="true"></video>
      <video id="c" src="silent.mp4" data-start="4" data-duration="2" data-has-audio="true"></video>
    </div>`);
    composition.audios.length = 0;

    await appendVideoAudioFromProbe({
      projectDir: dir,
      compiledDir: join(dir, "compiled"),
      composition,
    });

    expect(composition.audios.map((audio) => audio.id)).toEqual(["a-audio"]);
    expect(readdirSync(join(dir, "compiled"))).toEqual([]);
  });

  const mediaUrl = "https://media.example.com/talk.mp4";
  function remoteInput(src: string, attrs = 'data-has-audio="true"') {
    process.env.PRODUCER_RESTRICT_PAGE_NETWORK = " ON ";
    const composition = collectRenderMedia(
      `<div data-composition-id="example" data-start="0" data-duration="2">
        <video id="clip" src="${src}" data-start="0" data-duration="2" ${attrs}></video>
      </div>`,
    );
    composition.audios.length = 0;
    return { composition, projectDir: dir, compiledDir: join(dir, "compiled") };
  }

  it.each(["authored", "mapped"])("probes the checked local copy of a %s URL", async (kind) => {
    make("talk.mp4", true);
    const download = spyOn(engine, "downloadToTemp").mockResolvedValue(join(dir, "talk.mp4"));
    const src = kind === "mapped" ? "missing.mp4" : mediaUrl;
    const input = remoteInput(src);
    const fallback = new Map([[join(dir, "missing.mp4"), mediaUrl]]);
    const signal = new AbortController().signal;
    const downloadDir = join(dir, "audio-work");

    await appendVideoAudioFromProbe({
      ...input,
      downloadDir,
      signal,
      urlByAbsentLocalPath: fallback,
    });

    expect(download).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledWith(
      mediaUrl,
      downloadDir,
      undefined,
      signal,
      undefined,
      expect.any(Object),
    );
    expect(input.composition.audios.map(({ src }) => src)).toEqual([src]);
  });

  it("skips address refusals while preserving unrelated failures", async () => {
    const download = spyOn(engine, "downloadToTemp");
    download.mockRejectedValueOnce(new engine.UrlNotPermittedError("Denied by media policy"));
    const refused = remoteInput(mediaUrl);
    await appendVideoAudioFromProbe(refused);
    expect(refused.composition.audios).toEqual([]);
    download.mockRejectedValueOnce(new Error("fixture HTTP 404"));
    await expect(appendVideoAudioFromProbe(remoteInput(mediaUrl))).rejects.toThrow(/HTTP 404/);
    expect(download).toHaveBeenCalledTimes(2);
  });

  it.each(["", 'data-has-audio="true" muted'])(
    "does not download video without sound (%s)",
    async (attrs) => {
      const download = spyOn(engine, "downloadToTemp");
      await appendVideoAudioFromProbe(remoteInput(mediaUrl, attrs));
      expect(download).not.toHaveBeenCalled();
    },
  );
});
