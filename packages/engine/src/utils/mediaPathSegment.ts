import { createHash } from "node:crypto";

const GENERATED_SUFFIX = /~[0-9a-f]{12}$/i;
const DEVICE_NAME = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³]) *(?:\.|$)/i;
const PLAIN_MAX_BYTES = 220;
const READABLE_MAX_BYTES = 64;

/**
 * The one path segment a media id names on disk. A plain segment maps to itself. Any other id,
 * including a plain one that already ends like a generated name, maps to a byte-capped readable
 * form plus a digest of the whole id, so the two namespaces never meet.
 */
export function mediaIdPathSegment(id: string): string {
  const sanitized = id.replace(/[<>:"/\\|?*\p{Cc}]/gu, "_");
  if (
    id === sanitized &&
    id !== "" &&
    !/[. ]$/.test(id) &&
    !DEVICE_NAME.test(id) &&
    !GENERATED_SUFFIX.test(id) &&
    Buffer.byteLength(id, "utf8") <= PLAIN_MAX_BYTES
  )
    return id;
  const readable = truncateUtf8(
    DEVICE_NAME.test(sanitized) ? `_${sanitized}` : sanitized,
    READABLE_MAX_BYTES,
  );
  const digest = createHash("sha256").update(id).digest("hex").slice(0, 12);
  return `${readable}~${digest}`;
}

function truncateUtf8(text: string, maxBytes: number): string {
  let bytes = 0;
  let out = "";
  for (const char of text) {
    bytes += Buffer.byteLength(char, "utf8");
    if (bytes > maxBytes) break;
    out += char;
  }
  return out;
}
