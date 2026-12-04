import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { namesAnotherNetworkRoot } from "@hyperframes/parsers/asset-resolution";
import { isPathInside, refusesOutsideAsset } from "../utils/paths.js";
import { existsSync } from "node:fs";
import {
  fingerprintElementId,
  isNotMediaPayload,
  playlistLeavesItsFolder,
  NotMediaPayloadError,
  probeMediaProfile,
  resolveProjectRelativeSrc,
  type AudioElement,
  type ImageElement,
  type MediaProbeProfile,
  type VideoElement,
} from "@hyperframes/engine";
import { withMediaProbeSlot } from "../utils/mediaProbeConcurrency.js";

export const ASSET_MEDIA_TYPE_MISMATCH = "ASSET_MEDIA_TYPE_MISMATCH" as const;

export type AssetElementMediaType = "audio" | "image" | "video";
export type DetectedAssetMediaType = AssetElementMediaType | "unknown";

export interface AssetMediaTypeMismatch {
  expected: AssetElementMediaType;
  detected: DetectedAssetMediaType;
  /** Stable, bounded correlation key. Never the raw element id or source. */
  elementFingerprint: string;
}

export class AssetMediaTypeMismatchError extends Error {
  // The render API reads these fields structurally when serializing errors.
  // fallow-ignore-next-line unused-class-member
  readonly code = ASSET_MEDIA_TYPE_MISMATCH;
  // fallow-ignore-next-line unused-class-member
  readonly owner = "user" as const;
  // fallow-ignore-next-line unused-class-member
  readonly retryable = false as const;
  readonly mismatches: readonly AssetMediaTypeMismatch[];

  constructor(mismatches: readonly AssetMediaTypeMismatch[]) {
    const expectedKinds = [...new Set(mismatches.map((item) => item.expected))].sort().join(",");
    super(
      `${mismatches.length} composition asset(s) do not match their authored media element type` +
        (expectedKinds ? ` (expected: ${expectedKinds})` : ""),
    );
    this.name = "AssetMediaTypeMismatchError";
    this.mismatches = mismatches;
  }
}

function detectedAssetMediaType(profile: MediaProbeProfile): DetectedAssetMediaType {
  if (profile.visualKind === "moving") return "video";
  if (profile.visualKind === "still") return "image";
  if (profile.hasAudioStream) return "audio";
  return "unknown";
}

export function mediaProfileMatchesElementType(
  expected: AssetElementMediaType,
  profile: MediaProbeProfile,
): boolean {
  if (expected === "audio") return profile.hasAudioStream;
  if (expected === "image") return profile.visualKind === "still";
  return profile.visualKind === "moving";
}

export function assertAssetMediaTypeProfile(
  expected: AssetElementMediaType,
  profile: MediaProbeProfile,
  elementIdentity: string,
): void {
  if (mediaProfileMatchesElementType(expected, profile)) return;
  throw new AssetMediaTypeMismatchError([
    {
      expected,
      detected: detectedAssetMediaType(profile),
      elementFingerprint: fingerprintElementId(elementIdentity),
    },
  ]);
}

interface CompositionMediaAssets {
  videos: readonly VideoElement[];
  audios: readonly AudioElement[];
  images: readonly ImageElement[];
}

interface MediaReference {
  id: string;
  src: string;
  expected: AssetElementMediaType;
}

function isRemoteOrInlineSource(src: string): boolean {
  return /^(?:https?:|data:|blob:|about:)/i.test(src.trim());
}

async function refusedMediaReferences(
  path: string,
  references: MediaReference[],
): Promise<MediaReference[]> {
  if (await playlistLeavesItsFolder(path)) return references;
  // A document behind a timed video is unusable. Images may use SVG, and
  // non-playlist audio failures remain non-fatal in the audio mixer.
  const videos = references.filter(({ expected }) => expected === "video");
  return videos.length > 0 && (await isNotMediaPayload(path)) ? videos : [];
}

/**
 * Fail early when a successfully-probed local asset cannot satisfy the HTML
 * element that owns it. Missing, corrupt, remote-at-runtime, and unprobeable
 * inputs deliberately remain untouched so their existing source/download/
 * invalid-media classification is preserved downstream.
 */
export async function preflightCompositionAssetMediaTypes(input: {
  projectDir: string;
  compiledDir: string;
  composition: CompositionMediaAssets;
  signal?: AbortSignal;
}): Promise<void> {
  const references: MediaReference[] = [
    ...input.composition.videos.map((asset) => ({
      id: asset.id,
      src: asset.src,
      expected: "video" as const,
    })),
    ...input.composition.audios.map((asset) => ({
      id: asset.id,
      src: asset.src,
      expected: "audio" as const,
    })),
    ...input.composition.images.map((asset) => ({
      id: asset.id,
      src: asset.src,
      expected: "image" as const,
    })),
  ];

  const byPath = new Map<string, MediaReference[]>();
  for (const reference of references) {
    if (!reference.src || isRemoteOrInlineSource(reference.src)) continue;
    const resolvedPath = resolveProjectRelativeSrc(
      reference.src,
      input.projectDir,
      input.compiledDir,
    );
    if (!existsSync(resolvedPath)) continue;
    byPath.set(resolvedPath, [...(byPath.get(resolvedPath) ?? []), reference]);
  }

  const mismatches: AssetMediaTypeMismatch[] = [];
  const notMediaFingerprints: string[] = [];
  const entries = [...byPath];
  await Promise.all(
    entries.map(([resolvedPath, pathReferences]) =>
      withMediaProbeSlot(async () => {
        const refusedReferences = await refusedMediaReferences(resolvedPath, pathReferences);
        if (refusedReferences.length > 0) {
          notMediaFingerprints.push(
            ...refusedReferences.map((ref) => fingerprintElementId(ref.id)),
          );
          return;
        }

        let profile: MediaProbeProfile;
        try {
          profile = await probeMediaProfile(resolvedPath, { signal: input.signal });
        } catch (error) {
          if (input.signal?.aborted) throw input.signal.reason ?? error;
          return;
        }
        for (const reference of pathReferences) {
          if (mediaProfileMatchesElementType(reference.expected, profile)) continue;
          mismatches.push({
            expected: reference.expected,
            detected: detectedAssetMediaType(profile),
            elementFingerprint: fingerprintElementId(reference.id),
          });
        }
      }),
    ),
  );

  // Thrown ahead of the mismatch aggregate: "this file is an HTML page" is the
  // actionable diagnosis, while the type mismatch it also produces is a symptom.
  if (notMediaFingerprints.length > 0) throw new NotMediaPayloadError(notMediaFingerprints);
  if (mismatches.length > 0) throw new AssetMediaTypeMismatchError(mismatches);
}

export function dropRefusedOutsideMedia(input: {
  projectDir: string;
  workDir: string;
  composition: { videos: VideoElement[]; audios: AudioElement[]; images: ImageElement[] };
}): void {
  const keep = ({ src }: { src: string }) => {
    if (!src || isRemoteOrInlineSource(src)) return true;
    if (/^file:/i.test(src)) {
      try {
        src = fileURLToPath(src);
      } catch {
        return false;
      }
    }
    const path = resolveProjectRelativeSrc(src, input.projectDir, join(input.workDir, "compiled"));
    if (namesAnotherNetworkRoot(input.projectDir, path)) return false;
    if (isPathInside(path, input.workDir)) return true;
    return !refusesOutsideAsset(input.projectDir, path);
  };
  input.composition.videos = input.composition.videos.filter(keep);
  input.composition.audios = input.composition.audios.filter(keep);
  input.composition.images = input.composition.images.filter(keep);
}
