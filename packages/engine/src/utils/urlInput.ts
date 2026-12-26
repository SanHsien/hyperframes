import { existsSync } from "node:fs";
import { redactUrlQueryStrings } from "@hyperframes/core";
import { resolveRestrictPageNetwork } from "../config.js";
import { startCaptureProxy } from "../services/publicNetwork/captureProxy.js";
import { assertPublicHttpsUrl } from "./urlDownloader.js";

// The Lambda nodejs image (Amazon Linux 2023) ships the first; Debian/Ubuntu the second; macOS the third.
const CA_BUNDLES = [
  "/etc/pki/tls/certs/ca-bundle.crt",
  "/etc/ssl/certs/ca-certificates.crt",
  "/etc/ssl/cert.pem",
];

// Lambda's ffprobe 4.0 accepts these but not -reconnect_on_network_error; a stalled read fails after 30 s.
const RECONNECT_ARGS = ["-rw_timeout", "30000000", "-reconnect", "1", "-reconnect_delay_max", "2"];

const HTTPS_VIA_PROXY = "https,tls,tcp,httpproxy";
const SELF_CONTAINED_FORMATS =
  "mov,matroska,mxf,avi,mpeg,mpegts,mpegvideo,flv,asf,ogg,wav,mp3,aac,flac,aiff,gif,image2,png_pipe,jpeg_pipe,webp_pipe,bmp_pipe,tiff_pipe";
const LOCAL_PROTOCOLS = "file";
/** A URL scheme ffmpeg opens itself (2+ letters, so `C:\` stays a path); `subfile,` names the URL it opens. */
const SCHEME = /^([a-z][a-z0-9+.-]+):/i;
const ROUTES = new Map<string, "local" | "remote">([
  ["file", "local"],
  ["http", "remote"],
  ["https", "remote"],
]);
const PROXY_ENV_KEY = /^(?:https?|all|no)_proxy$/i;

/** Keep the private proxy alive only for the process that reads remote media. */
export async function withMediaProxy<T>(
  args: readonly string[],
  run: (env?: NodeJS.ProcessEnv) => Promise<T>,
): Promise<T> {
  const restrictedHttps = args.some(
    (arg, index) => arg === "-protocol_whitelist" && args[index + 1] === HTTPS_VIA_PROXY,
  );
  if (!restrictedHttps) return run();
  const proxy = await startCaptureProxy(null, undefined, { httpsOnly: true });
  try {
    const env = Object.fromEntries(
      Object.entries(process.env).filter(([key]) => !PROXY_ENV_KEY.test(key)),
    );
    env.http_proxy = proxy.url;
    return await run(env);
  } finally {
    await proxy.close();
  }
}

function schemeRoute(input: string): "local" | "remote" {
  const scheme = /^subfile,/i.test(input) ? "subfile" : SCHEME.exec(input)?.[1]?.toLowerCase();
  const route = scheme === undefined ? "local" : ROUTES.get(scheme);
  if (route) return route;
  throw new Error(`[FFmpeg] a ${scheme}: input is not read`);
}

/** ffmpeg and ffprobe skip TLS certificate checks unless told to; an https input must be verified. */
export function urlInputArgs(
  input: string,
  {
    tool = "ffmpeg",
    caBundles = CA_BUNDLES,
  }: { tool?: "ffmpeg" | "ffprobe"; caBundles?: readonly string[] } = {},
): string[] {
  const restricted = resolveRestrictPageNetwork();
  if (schemeRoute(input) === "local") return ["-protocol_whitelist", LOCAL_PROTOCOLS];
  if (!/^https:/i.test(input)) {
    if (restricted) assertPublicHttpsUrl(input);
    return [];
  }
  if (restricted) assertPublicHttpsUrl(input);
  const caFile = caBundles.find((path) => existsSync(path));
  if (!caFile) {
    throw new Error(
      `[FFmpeg] cannot verify TLS for an https input: no CA bundle at ${caBundles.join(", ")}`,
    );
  }
  const networkRetry = tool === "ffmpeg" ? ["-reconnect_on_network_error", "1"] : [];
  const inputLimits = restricted
    ? ["-protocol_whitelist", HTTPS_VIA_PROXY, "-format_whitelist", SELF_CONTAINED_FORMATS]
    : [];
  return [
    "-tls_verify",
    "1",
    "-ca_file",
    caFile,
    ...RECONNECT_ARGS,
    ...networkRetry,
    ...inputLimits,
  ];
}

/** A signed URL grants access until it expires: strip query strings from every string field of an error and its causes. */
export function redactUrlQueriesInError<T>(error: T): T {
  if (!(error instanceof Error)) return error;
  const fields = error as unknown as Record<string, unknown>;
  for (const key of ["message", "stack", ...Object.keys(error)]) {
    if (typeof fields[key] === "string") fields[key] = redactUrlQueryStrings(fields[key]);
  }
  if (error.cause !== error) redactUrlQueriesInError(error.cause);
  return error;
}
