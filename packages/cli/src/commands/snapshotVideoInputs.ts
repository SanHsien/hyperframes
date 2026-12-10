import { createStagingDir } from "@hyperframes/core/atomic-file";
import { resolveWithinProject } from "@hyperframes/core/safe-path";
import { assertPublicHttpsUrl, downloadToTemp, isNotMediaPayload } from "@hyperframes/engine";
import { rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { isPrivateCompositionFile } from "../utils/privateProjectFile.js";

const DOWNLOAD_TIMEOUT_MS = 30_000;
const MEDIA_CHECK_TIMEOUT_MS = 30_000;

function projectVideoInput(projectDir: string, url: URL): string | null {
  const path = decodeURIComponent(url.pathname).replace(/^\//, "");
  const file = resolveWithinProject(projectDir, path);
  if (!file || isPrivateCompositionFile(projectDir, file)) return null;
  return statSync(file, { throwIfNoEntry: false })?.isFile() ? file : null;
}

async function refusesLocalVideo(file: string): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<boolean>((resolve) => {
    timer = setTimeout(() => resolve(true), MEDIA_CHECK_TIMEOUT_MS);
    timer.unref();
  });
  try {
    return await Promise.race([isNotMediaPayload(file), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

export function createSnapshotVideoInputs(
  projectDir: string,
  previewUrl: string,
  onWarning: (message: string) => void,
  download = downloadToTemp,
) {
  const previewOrigin = new URL(previewUrl).origin;
  const lifetime = new AbortController();
  const copies = new Map<string, Promise<string | null>>();
  const localChecks = new Map<string, Promise<string | null>>();
  let stagingDir: string | undefined;

  async function checkLocalVideo(file: string): Promise<string | null> {
    if (!(await refusesLocalVideo(file))) return lifetime.signal.aborted ? null : file;
    if (!lifetime.signal.aborted) onWarning("Skipped a project video that failed the media check");
    return null;
  }

  function resolveLocal(url: URL): Promise<string | null> | null {
    const file = projectVideoInput(projectDir, url);
    if (!file) return null;
    const check = localChecks.get(file) ?? checkLocalVideo(file);
    localChecks.set(file, check);
    return check;
  }

  async function downloadCopy(url: URL): Promise<string | null> {
    try {
      assertPublicHttpsUrl(url.href);
      stagingDir ??= createStagingDir(tmpdir(), "hf-snapshot-media-");
      return await download(url.href, stagingDir, DOWNLOAD_TIMEOUT_MS, lifetime.signal);
    } catch {
      if (!lifetime.signal.aborted) {
        onWarning(`Remote video from ${url.host} could not be downloaded`);
      }
      return null;
    }
  }

  return {
    async resolve(src: string): Promise<string | null> {
      if (lifetime.signal.aborted) return null;
      let url: URL;
      try {
        url = new URL(src, previewUrl);
        if (url.protocol !== "http:" && url.protocol !== "https:") return null;
        if (url.origin === previewOrigin) return resolveLocal(url);
      } catch {
        return null;
      }
      const copy = copies.get(url.href) ?? downloadCopy(url);
      copies.set(url.href, copy);
      return copy;
    },
    async close() {
      lifetime.abort();
      await Promise.allSettled(copies.values());
      if (stagingDir) rmSync(stagingDir, { recursive: true, force: true });
    },
  };
}
