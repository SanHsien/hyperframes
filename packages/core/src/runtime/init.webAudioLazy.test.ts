import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSandboxRuntimeModular } from "./init";
import { createMockTimeline, resetRuntimeFixtureDom } from "./runtimeSeekFixture.test-helpers";
import { WebAudioTransport } from "./webAudioTransport";

describe("the audio context opens at the first clip that needs it", () => {
  let built = 0;
  let onOpen: () => void;
  const original = (globalThis as Record<string, unknown>).AudioContext;

  beforeEach(() => {
    resetRuntimeFixtureDom();
    built = 0;
    onOpen = () => {};
    (globalThis as Record<string, unknown>).AudioContext = class {
      state = "running";
      destination = {};
      currentTime = 0;
      constructor() {
        built += 1;
        onOpen();
      }
      resume = () => Promise.resolve();
      suspend = () => Promise.resolve();
      close = () => Promise.resolve();
      createGain = () => ({ gain: { value: 1 }, connect() {}, disconnect() {} });
      createMediaElementSource = () => ({ connect() {}, disconnect() {} });
    };
  });

  afterEach(() => {
    window.__hfRuntimeTeardown?.();
    (globalThis as Record<string, unknown>).AudioContext = original;
    vi.restoreAllMocks();
  });

  const mount = (withClip: boolean, clipStart = 0, clipDuration = 10) => {
    const duration = Math.max(10, clipStart + clipDuration);
    const root = document.createElement("div");
    root.setAttribute("data-composition-id", "main");
    root.setAttribute("data-root", "true");
    root.setAttribute("data-start", "0");
    root.setAttribute("data-duration", String(duration));
    root.setAttribute("data-width", "1920");
    root.setAttribute("data-height", "1080");
    document.body.appendChild(root);
    if (withClip) {
      const audio = document.createElement("audio");
      audio.setAttribute("data-start", String(clipStart));
      audio.setAttribute("data-duration", String(clipDuration));
      audio.setAttribute("src", "/assets/track.mp3");
      audio.load = () => {};
      audio.play = vi.fn(() => Promise.resolve());
      root.appendChild(audio);
    }
    window.__timelines = { main: createMockTimeline(duration) };
  };

  const flush = async () => {
    for (let turn = 0; turn < 4; turn++) await Promise.resolve();
  };

  it("builds none while a page with sound only loads", async () => {
    mount(true);
    initSandboxRuntimeModular();
    await flush();
    expect(built, "a paused page built an AudioContext").toBe(0);
  });

  it("builds none when a page with no sound plays", async () => {
    mount(false);
    initSandboxRuntimeModular();
    window.__player?.play();
    await flush();
    expect(built, "a page with no clips built an AudioContext").toBe(0);
  });

  it("builds one when a page with sound plays, however often it plays", async () => {
    mount(true);
    initSandboxRuntimeModular();
    window.__player?.play();
    await flush();
    window.__player?.pause();
    window.__player?.play();
    await flush();
    expect(built).toBe(1);
  });

  it("schedules an opening 20 ms clip even when opening the context takes seven seconds", () => {
    let now = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now);
    onOpen = () => {
      now += 7000;
    };
    const schedule = vi.spyOn(WebAudioTransport.prototype, "scheduleMediaElementPlayback");
    mount(true, 0, 0.02);
    initSandboxRuntimeModular();

    window.__player?.play();

    expect(built).toBe(1);
    expect(schedule).toHaveBeenCalledExactlyOnceWith(
      expect.any(HTMLAudioElement),
      0,
      0,
      0,
      1,
      expect.any(Number),
      1,
      0.02,
    );
  });

  it("opens on play even when its only audio clip starts at 60 seconds", () => {
    mount(true, 60);
    initSandboxRuntimeModular();
    expect(built).toBe(0);

    window.__player?.play();

    expect(built).toBe(1);
  });
});
