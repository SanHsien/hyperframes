import { describe, expect, it } from "vitest";
import { decodableAudioStream, misstatesPcmByteRate } from "./mediaStreams";

it("checks the implied bitrate only when ffprobe reports the PCM sample layout", () => {
  const mono = { codec_name: "pcm_s16le", sample_rate: "48000", channels: 1, bits_per_sample: 16 };
  expect(misstatesPcmByteRate({ ...mono, bit_rate: "1536000" })).toBe(true);
  expect(misstatesPcmByteRate({ ...mono, bit_rate: "768000" })).toBe(false);
  expect(misstatesPcmByteRate(mono)).toBe(false);
  expect(misstatesPcmByteRate({ ...mono, codec_name: "aac", bit_rate: "128000" })).toBe(false);
});

describe("decodableAudioStream", () => {
  it("skips an audio track ffprobe names no codec for, counting only audio streams", () => {
    const phone = [
      { codec_type: "video", codec_name: "hevc" },
      { codec_type: "audio" },
      { codec_type: "audio", codec_name: "aac" },
    ];
    expect(decodableAudioStream(phone)).toBe(1);
  });

  it("takes the first decodable track, and none when no audio can be decoded", () => {
    const two = [
      { codec_type: "audio", codec_name: "aac" },
      { codec_type: "audio", codec_name: "ac3" },
    ];
    expect(decodableAudioStream(two)).toBe(0);
    expect(decodableAudioStream([{ codec_type: "video", codec_name: "h264" }])).toBeNull();
    expect(decodableAudioStream([{ codec_type: "audio" }])).toBeNull();
  });
});
