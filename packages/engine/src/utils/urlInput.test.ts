import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VideoSourceExtractionError } from "../services/videoFrameExtractor.js";
import { redactUrlQueriesInError, urlInputArgs, withMediaProxy } from "./urlInput.js";

const proxy = vi.hoisted(() => ({ open: vi.fn(), close: vi.fn() }));
vi.mock("../services/publicNetwork/captureProxy.js", () => ({ startCaptureProxy: proxy.open }));

const signed =
  "https://bucket.s3.us-east-2.amazonaws.com/a/b?X-Amz-Credential=AKID&X-Amz-Signature=deadbeef";

describe("urlInputArgs", () => {
  beforeEach(() => vi.stubEnv("PRODUCER_RESTRICT_PAGE_NETWORK", undefined));
  afterEach(() => vi.unstubAllEnvs());

  const caBundles = ["/nonexistent.crt", import.meta.filename];
  const verifyAndReconnect = [
    "-tls_verify",
    "1",
    "-ca_file",
    import.meta.filename,
    "-rw_timeout",
    "30000000",
    "-reconnect",
    "1",
    "-reconnect_delay_max",
    "2",
  ];

  it("makes ffmpeg verify the certificate of an https input and reconnect on network errors", () => {
    expect(urlInputArgs(signed, { caBundles })).toEqual([
      ...verifyAndReconnect,
      "-reconnect_on_network_error",
      "1",
    ]);
  });

  it("gives ffprobe only the options its 4.0 build accepts", () => {
    expect(urlInputArgs(signed, { tool: "ffprobe", caBundles })).toEqual(verifyAndReconnect);
  });

  it.each(["ffmpeg", "ffprobe"] as const)(
    "limits the protocols opened for the HTTPS input in %s on a restricted host",
    (tool) => {
      vi.stubEnv("PRODUCER_RESTRICT_PAGE_NETWORK", "true");
      const args = urlInputArgs(signed, { tool, caBundles });
      expect(args.slice(-4, -2)).toEqual(["-protocol_whitelist", "https,tls,tcp,httpproxy"]);
      expect(args.at(-2)).toBe("-format_whitelist");
      const formats = args.at(-1)!.split(",");
      expect(formats).toContain("mov");
      expect(formats).not.toContain("hls");
      expect(formats).not.toContain("concat");
      expect(urlInputArgs("/plan/compiled/bg.mp4", { tool, caBundles: [] })).toEqual([
        "-protocol_whitelist",
        "file,crypto,data",
      ]);
    },
  );

  it("starts a direct public proxy for HTTPS, strips bypass settings, and closes on failure", async () => {
    vi.stubEnv("PRODUCER_RESTRICT_PAGE_NETWORK", "true");
    vi.stubEnv("NO_PROXY", "*");
    vi.stubEnv("HTTP_PROXY", "http://example.com:8080");
    proxy.open.mockResolvedValueOnce({ url: "http://127.0.0.1:12345", close: proxy.close });
    const run = vi.fn(async (env?: NodeJS.ProcessEnv) => {
      expect(env?.http_proxy).toBe("http://127.0.0.1:12345");
      expect(Object.keys(env ?? {}).filter((key) => /^no_proxy$/i.test(key))).toEqual([]);
      throw new Error("media process failed");
    });
    await expect(withMediaProxy(urlInputArgs(signed, { caBundles }), run)).rejects.toThrow(
      "media process failed",
    );
    expect(proxy.open).toHaveBeenCalledWith(null, undefined, { httpsOnly: true });
    expect(proxy.close).toHaveBeenCalledOnce();
  });

  it("refuses plain HTTP under the render service policy", () => {
    vi.stubEnv("PRODUCER_RESTRICT_PAGE_NETWORK", "true");
    expect(() => urlInputArgs("http://example.com/clip.mp4", { caBundles })).toThrow(/HTTPS/i);
  });

  it("adds nothing for local paths and plain http", () => {
    expect(urlInputArgs("/plan/compiled/bg.mp4", { caBundles: [] })).toEqual([]);
    expect(urlInputArgs("http://127.0.0.1:8080/bg.mp4", { caBundles: [] })).toEqual([]);
  });

  it("refuses an https input when no CA bundle exists", () => {
    expect(() => urlInputArgs(signed, { caBundles: ["/nonexistent.crt"] })).toThrow(/no CA bundle/);
  });
});

describe("redactUrlQueriesInError", () => {
  it("strips a signed URL's query from the message, diagnostic and stack", () => {
    const error = redactUrlQueriesInError(
      new VideoSourceExtractionError("ffmpeg_failed", false, `read ${signed}`, `${signed}: 403`),
    );
    for (const text of [error.message, error.diagnostic, error.stack]) {
      expect(text).toContain("https://bucket.s3.us-east-2.amazonaws.com/a/b?");
      expect(text).not.toContain("deadbeef");
    }
  });

  it("also strips it from a wrapped cause", () => {
    const error = redactUrlQueriesInError(
      new Error("render failed", { cause: new Error(`read ${signed}`) }),
    );
    expect(String((error.cause as Error).message)).not.toContain("deadbeef");
  });
});
