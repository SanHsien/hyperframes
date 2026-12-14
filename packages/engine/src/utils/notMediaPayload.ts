import { createHash } from "node:crypto";
import { open as openFile, realpath, stat } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import { namesAnotherNetworkRoot } from "@hyperframes/parsers/asset-resolution";

export const NOT_MEDIA_PAYLOAD = "NOT_MEDIA_PAYLOAD" as const;

/** Cap the joined fingerprint list so the message stays bounded. */
const MAX_LISTED_FINGERPRINTS = 8;

/**
 * Thrown when a file behind a `<video>`/`<audio>` src is a text document
 * (HTML, XML, SVG, JSON) rather than a media container.
 *
 * Motivating incident: STUDIO-5433 — an authoring bug produced an a-roll
 * element whose src pointed at a `streamed-preview.html` URL that downloaded
 * to a legitimate 6.5 KB `<!DOCTYPE html>` page instead of the expected MP4.
 * ffprobe's `[mov,mp4,m4a,3gp,3g2,mj2 @ ...] moov atom not found` masked the
 * cause (the `mov,mp4,…` prefix is ffprobe's demuxer probe order, not the
 * file's true format), so the alert routed as an ffmpeg/codec bug.
 *
 * Only a 2xx response reaches this classifier. `downloadToTemp` rejects a
 * 404/410 as `http_not_found` before writing a byte (urlDownloader.ts
 * `classifyHttpFailure`), and an authored http src is downloaded first (a cloud-held
 * project file is read by URL, which the sniff cannot open). So the shapes that land here are a soft-404 or
 * interstitial HTML body, an S3/CloudFront error document, or a JSON API error
 * body, each served with a success status.
 *
 * Deliberately says nothing about *why* the payload is a document: an
 * unresolved nested-composition URL and a CDN error page served with a 200
 * both land here, and naming only the first sends on-call after the wrong
 * cause.
 *
 * Message discipline mirrors `AssetMediaTypeMismatchError`: bounded text with
 * hashed element correlation keys, never the authored src or the payload's own
 * bytes — producer forwards `error.message` to API clients.
 */
export class NotMediaPayloadError extends Error {
  readonly code = NOT_MEDIA_PAYLOAD;
  readonly owner = "user" as const;
  readonly retryable = false as const;
  readonly elementFingerprints: readonly string[];

  constructor(elementFingerprints: readonly string[]) {
    const listed = elementFingerprints.slice(0, MAX_LISTED_FINGERPRINTS).join(",");
    const elided = elementFingerprints.length - MAX_LISTED_FINGERPRINTS;
    super(
      `${elementFingerprints.length} media source(s) are text documents ` +
        `(HTML/XML/JSON or playlists with unsafe local references), not media containers ` +
        `[elements=${listed}${elided > 0 ? `,+${elided}` : ""}]. Either an unresolved ` +
        "nested-composition preview URL was authored as a media src, or the source answered with " +
        "an error page or API error body carrying a success status.",
    );
    this.name = "NotMediaPayloadError";
    this.elementFingerprints = elementFingerprints;
  }
}

/** Stable, bounded correlation key. Never the raw element id or source. */
export function fingerprintElementId(elementId: string): string {
  return createHash("sha256").update(elementId).digest("hex").slice(0, 16);
}

const SNIFF_BYTES = 512;
// `<` opens HTML/XML/SVG and an S3 `<Error>` body; `{` and `[` open a JSON API
// error body, which some gateways return with a 200.
const DOCUMENT_OPENING_BYTES = new Set([0x3c, 0x7b, 0x5b]);
// NUL is skippable so UTF-16-encoded text (`3C 00 68 00 …`) is caught, and so
// is a payload padded with NULs. No supported container is defeated by this:
// mp4/mov open with a box size whose first non-NUL byte is the size itself, and
// MPEG-PS `00 00 01 BA` stops at 0x01.
const SKIPPABLE_LEADING_BYTES = new Set([0x00, 0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20]);
const BYTE_ORDER_MARKS = [
  Buffer.from([0xef, 0xbb, 0xbf]), // UTF-8
  Buffer.from([0xff, 0xfe]), // UTF-16 LE
  Buffer.from([0xfe, 0xff]), // UTF-16 BE
];

function byteOrderMarkLength(head: Buffer): number {
  for (const mark of BYTE_ORDER_MARKS) {
    if (head.length >= mark.length && head.subarray(0, mark.length).equals(mark)) {
      return mark.length;
    }
  }
  return 0;
}

/** Read up to {@link SNIFF_BYTES} from the front of the file. */
async function readHead(filePath: string, bytes = SNIFF_BYTES): Promise<Buffer> {
  const fh = await openFile(filePath, "r", 0o600);
  try {
    const size = bytes > SNIFF_BYTES ? Math.min((await fh.stat()).size || bytes, bytes) : bytes;
    const buf = Buffer.alloc(size);
    let filled = 0;
    // Looped because a single read can come back short on NFS/FUSE and on
    // FIFOs, which would truncate the window mid-prefix.
    while (filled < buf.length) {
      const { bytesRead } = await fh.read(buf, filled, buf.length - filled, filled);
      if (bytesRead === 0) break;
      filled += bytesRead;
    }
    return buf.subarray(0, filled);
  } finally {
    await fh.close().catch(() => {});
  }
}

function startsWithDocumentByte(head: Buffer): boolean {
  for (let index = byteOrderMarkLength(head); index < head.length; index++) {
    const byte = head[index];
    if (byte === undefined) break;
    if (SKIPPABLE_LEADING_BYTES.has(byte)) continue;
    return DOCUMENT_OPENING_BYTES.has(byte);
  }
  // Empty or all-whitespace: not this classifier's call.
  return false;
}

/**
 * True when the file's first meaningful byte opens a text document (`<`, `{`,
 * `[`) rather than a media container. BOM- and whitespace-tolerant.
 *
 * Three bytes replace an allowlist of document shapes: `<!doctype`, `<html`,
 * `<?xml`, a prolog-less `<svg`, an S3 `<Error>` body, and a JSON
 * `{"detail": "requested file not found"}` all start with one of them, and no
 * container this pipeline supports does — mp4/mov start with a box size,
 * Matroska/WebM `1A 45 DF A3`, Ogg `OggS`, RIFF `RIFF`, MPEG-TS `0x47`, FLAC
 * `fLaC`, ADTS `FF Fx`, MP3 `ID3`. An allowlist would need a new entry every
 * time a new payload shape shows up in production.
 *
 * Never throws: this is a classifier, not a gate. An unreadable file (EACCES,
 * EISDIR, a temp file evicted between `existsSync` and here) reports "not a
 * document" so the real probe still produces the real error, exactly as it did
 * before the sniff existed.
 */
export async function isNotMediaPayload(filePath: string): Promise<boolean> {
  try {
    const head = await readHead(filePath);
    return (
      startsWithDocumentByte(head) ||
      (isPlaylistHead(head) && (await playlistLeavesItsFolder(filePath)))
    );
  } catch {
    return false;
  }
}

/**
 * Throw {@link NotMediaPayloadError} if `filePath` is a text document.
 *
 * Only for sources whose element type can never legitimately be one —
 * `<video>` and `<audio>`. An `<img>` src may be an SVG, which ffprobe reads
 * through its `svg_pipe` demuxer, so image sources must not be sniffed.
 */
export async function assertMediaPayload(filePath: string, elementId: string): Promise<void> {
  if (await isNotMediaPayload(filePath)) {
    throw new NotMediaPayloadError([fingerprintElementId(elementId)]);
  }
}

const MAX_PLAYLIST_BYTES = 8 * 1024 * 1024;
const MAX_PLAYLIST_DEPTH = 8;
const MAX_PLAYLIST_REFERENCES = 4096;
const HLS_HEADER = "#EXTM3U";
const CONCAT_HEADER = /^ffconcat\s+version/i;
const HTTP_URL = /^https?:\/\//i;
const COLON_IN_FIRST_SEGMENT = /^[^/\\?#]*:/;
const QUERY_OR_FRAGMENT = /[?#]/;

function playlistText(head: Buffer): string {
  return head
    .toString("utf8")
    .replace(/^\uFEFF/, "")
    .trimStart();
}

function isPlaylistHead(head: Buffer): boolean {
  const text = playlistText(head);
  return text.startsWith(HLS_HEADER) || CONCAT_HEADER.test(text);
}

function playlistEntries(body: Buffer): string[] {
  const text = playlistText(body);
  const lines = text.split(/\r?\n/);
  if (text.startsWith(HLS_HEADER)) {
    return lines.flatMap((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith("#")) {
        return [...line.matchAll(/URI="([^"]*)"/gi)].map((match) => match[1]!);
      }
      return [line];
    });
  }
  return lines.flatMap((line) => {
    const value = /^\s*file\s+(.*)$/i.exec(line)?.[1]?.trim();
    if (!value) return [];
    const tokens = value.match(/^(?:'[^']*'|\\.|[^'\\\s])+/)?.[0] ?? value;
    return [tokens.replace(/'([^']*)'|\\(.)/g, (_, quoted, escaped) => quoted ?? escaped)];
  });
}

function decodedEntry(entry: string): string {
  try {
    return decodeURIComponent(entry);
  } catch {
    return entry;
  }
}

function isInsideFolder(folder: string, candidate: string): boolean {
  const path = relative(folder, candidate);
  return path !== ".." && !/^\.\.[\\/]/.test(path) && !isAbsolute(path);
}

interface PlaylistWalk {
  folder: string;
  physicalFolder: string;
  seen: Set<string>;
  remainingBytes: number;
  remainingReferences: number;
}

function isMissing(error: unknown): boolean {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
}

function localPlaylistPath(path: string, base: string, folder: string): string | undefined {
  // FFmpeg resolves local references with URL rules as well as filesystem rules.
  if (QUERY_OR_FRAGMENT.test(base) || COLON_IN_FIRST_SEGMENT.test(path)) return undefined;
  if (isAbsolute(path) || path.startsWith("\\")) return undefined;
  const candidate = resolve(base, path);
  if (namesAnotherNetworkRoot(folder, candidate) || !isInsideFolder(folder, candidate))
    return undefined;
  return candidate;
}

async function nestedEntryLeavesFolder(
  candidate: string,
  state: PlaylistWalk,
  depth: number,
): Promise<boolean> {
  try {
    const physical = await realpath(candidate);
    if (!isInsideFolder(state.physicalFolder, physical)) return true;
    if (state.seen.has(playlistVisitKey(physical, candidate))) return false;
    if (!(await stat(physical)).isFile()) return true;
    return await inspectPlaylist(physical, candidate, state, depth + 1);
  } catch (error) {
    return !isMissing(error);
  }
}

async function localEntryLeavesFolder(
  entry: string,
  base: string,
  state: PlaylistWalk,
  depth: number,
): Promise<boolean> {
  for (const path of new Set([entry, decodedEntry(entry)])) {
    const candidate = localPlaylistPath(path, base, state.folder);
    if (!candidate || (await nestedEntryLeavesFolder(candidate, state, depth))) return true;
  }
  return false;
}

function playlistVisitKey(readPath: string, placedAt: string): string {
  return readPath + "\0" + dirname(placedAt);
}

async function inspectPlaylist(
  readPath: string,
  placedAt: string,
  state: PlaylistWalk,
  depth: number,
): Promise<boolean> {
  state.seen.add(playlistVisitKey(readPath, placedAt));
  if (!isPlaylistHead(await readHead(readPath))) return false;
  if (depth >= MAX_PLAYLIST_DEPTH) return true;

  const body = await readHead(readPath, state.remainingBytes + 1);
  state.remainingBytes -= body.length;
  if (state.remainingBytes < 0 || !isPlaylistHead(body)) return true;
  for (const entry of playlistEntries(body)) {
    if (--state.remainingReferences < 0) return true;
    if (
      !HTTP_URL.test(entry) &&
      (await localEntryLeavesFolder(entry, dirname(placedAt), state, depth))
    )
      return true;
  }
  return false;
}

/** Check local playlist references before media handling, using the eventual cache path for staged files. */
export async function playlistLeavesItsFolder(
  filePath: string,
  placedAt = filePath,
): Promise<boolean> {
  try {
    if (!(await stat(filePath)).isFile() || !isPlaylistHead(await readHead(filePath))) return false;
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
  const target = resolve(placedAt);
  const folder = dirname(target);
  return inspectPlaylist(
    await realpath(filePath),
    target,
    {
      folder,
      physicalFolder: await realpath(folder),
      seen: new Set(),
      remainingBytes: MAX_PLAYLIST_BYTES,
      remainingReferences: MAX_PLAYLIST_REFERENCES,
    },
    0,
  );
}
