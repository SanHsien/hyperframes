export const VIDEO_EXTS = new Set([
  ".mp4",
  ".m4v",
  ".mov",
  ".webm",
  ".mkv",
  ".avi",
  ".mpg",
  ".mpeg",
  ".ts",
  ".m2ts",
  ".mts",
  ".flv",
  ".wmv",
  ".ogv",
  ".3gp",
]);
export const AUDIO_EXTS = new Set([
  ".wav",
  ".mp3",
  ".m4a",
  ".aac",
  ".ogg",
  ".oga",
  ".opus",
  ".flac",
  ".aif",
  ".aiff",
  ".wma",
]);
// Still images the API refuses; converted to PNG unless animated.
export const CONVERTIBLE_IMAGE_EXTS = new Set([".gif", ".avif", ".bmp", ".tif", ".tiff"]);

/** Input demuxers for file probes and transcodes that do not accept playlists. */
export const MEDIA_INPUT_ARGS = [
  "-format_whitelist",
  "mov,matroska,mxf,avi,mpeg,mpegts,mpegvideo,flv,asf,ogg,wav,mp3,aac,flac,aiff,gif,image2,png_pipe,jpeg_pipe,webp_pipe,bmp_pipe,tiff_pipe",
] as const;

export const NOT_MEDIA = "not a media file";

/** Inspect only the file prefix; binary media can also begin with a markup byte. */
export function startsAsMediaPlaylist(head: Buffer): boolean {
  const text = head.toString("utf8").trimStart();
  if (/^(?:#EXTM3U|ffconcat)/i.test(text)) return true;
  return text.startsWith("<") && !head.some((byte) => byte < 9 || (byte > 13 && byte < 32));
}
