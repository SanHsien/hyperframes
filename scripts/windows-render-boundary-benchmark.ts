#!/usr/bin/env bun

/**
 * Bounded Windows-only measurement for roadmap items 7.4 and 7.6.
 *
 * The fixture is intentionally synthetic and offline: two solid-color scenes
 * with one deterministic hard boundary. Two real producer renders are decoded
 * to RGB for frame-hash repeatability and boundary-difference measurements.
 * The producer run uses two workers with drawElement disabled so the normal
 * multi-worker disk path can overlap capture with the CPU H.264 encoder.
 */

import { createHash } from "node:crypto";
import { execFile, spawn, spawnSync } from "node:child_process";
import { promisify } from "node:util";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";

import {
  createRenderJob,
  executeRenderJob,
  type ProducerLogger,
} from "../packages/producer/src/index.ts";
import { getFfmpegBinary, getFfprobeBinary, resolveConfig } from "../packages/engine/src/index.ts";

const execFileAsync = promisify(execFile);
const FPS = 30;
const WIDTH = 320;
const HEIGHT = 180;
const DURATION_SECONDS = 2;
const EXPECTED_FRAMES = FPS * DURATION_SECONDS;
const BOUNDARY_FRAME = FPS;
const RUNS = 2;

const FIXTURE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      html, body { width: ${WIDTH}px; height: ${HEIGHT}px; margin: 0; overflow: hidden; }
      #root { position: relative; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; }
      .scene { position: absolute; inset: 0; }
      #scene-a { background: #d84a4a; }
      #scene-b { background: #2a6fdb; }
      .bar { position: absolute; left: 24px; right: 24px; height: 24px; }
      #bar-a { top: 44px; background: #ffd166; }
      #bar-b { top: 112px; background: #f7f7f7; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="windows-boundary" data-root="true"
      data-width="${WIDTH}" data-height="${HEIGHT}" data-start="0"
      data-duration="${DURATION_SECONDS}" data-no-timeline>
      <section id="scene-a" class="scene clip" data-start="0" data-duration="1" data-track-index="0">
        <div id="bar-a" class="bar"></div>
      </section>
      <section id="scene-b" class="scene clip" data-start="1" data-duration="1" data-track-index="1">
        <div id="bar-b" class="bar"></div>
      </section>
    </div>
    <script>window.__timelines = window.__timelines || {};</script>
  </body>
</html>
`;

type CpuProcess = { pid: number; name: string; cpuMs: number };
type CpuSample = { atMs: number; processes: CpuProcess[] };

type RenderRecord = {
  run: number;
  outputPath: string;
  elapsedMs: number;
  perfSummary: unknown;
  overlapLogSeen: boolean;
  streamingGateLog?: string;
  cpu: ReturnType<typeof summarizeCpu>;
  frameAnalysis: FrameAnalysis;
};

type FrameBoundaryDiff = {
  fromFrame: number;
  toFrame: number;
  meanAbsRgb: number;
  changedPixelRatio: number;
};

type FrameAnalysis = {
  codec: string | null;
  width: number;
  height: number;
  frameCount: number;
  durationSeconds: number | null;
  hashes: string[];
  boundaryDiffs: FrameBoundaryDiff[];
};

function logLine(message: string, meta?: Record<string, unknown>): string {
  return meta ? `${message} ${JSON.stringify(meta)}` : message;
}

function createCaptureLogger(lines: string[]): ProducerLogger {
  const add = (level: string, message: string, meta?: Record<string, unknown>) => {
    lines.push(`[${level}] ${logLine(message, meta)}`);
  };
  return {
    error: (message, meta) => add("error", message, meta),
    warn: (message, meta) => add("warn", message, meta),
    info: (message, meta) => add("info", message, meta),
    debug: (message, meta) => add("debug", message, meta),
    isLevelEnabled: () => true,
  };
}

async function readCpuTree(rootPid: number): Promise<CpuProcess[]> {
  const script = [
    "$ErrorActionPreference = 'SilentlyContinue'",
    `$rootPid = ${rootPid}`,
    "$all = @(Get-CimInstance Win32_Process)",
    "$ids = [System.Collections.Generic.HashSet[int]]::new()",
    "$queue = [System.Collections.Queue]::new()",
    "$ids.Add($rootPid) | Out-Null",
    "$queue.Enqueue($rootPid)",
    "while ($queue.Count -gt 0) {",
    "  $parent = [int]$queue.Dequeue()",
    "  foreach ($p in $all) {",
    "    if ([int]$p.ParentProcessId -eq $parent) {",
    "      $child = [int]$p.ProcessId",
    "      if ($ids.Add($child)) { $queue.Enqueue($child) }",
    "    }",
    "  }",
    "}",
    "$rows = @()",
    "foreach ($id in $ids) {",
    "  try {",
    "    $proc = Get-Process -Id $id -ErrorAction Stop",
    "    $rows += [pscustomobject]@{ pid = $id; name = $proc.ProcessName; cpuMs = [math]::Round($proc.TotalProcessorTime.TotalMilliseconds, 2) }",
    "  } catch {}",
    "}",
    "[pscustomobject]@{ processes = @($rows) } | ConvertTo-Json -Compress -Depth 4",
  ].join("\n");

  try {
    const result = await execFileAsync(
      "powershell.exe",
      ["-NoProfile", "-NonInteractive", "-Command", script],
      { windowsHide: true, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
    );
    const parsed = JSON.parse(String(result.stdout)) as {
      processes?: CpuProcess | CpuProcess[];
    };
    const processes = parsed.processes ?? [];
    return (Array.isArray(processes) ? processes : [processes]).filter(
      (row): row is CpuProcess =>
        Number.isInteger(row?.pid) &&
        typeof row?.name === "string" &&
        typeof row?.cpuMs === "number",
    );
  } catch {
    return [];
  }
}

class CpuSampler {
  private readonly samples: CpuSample[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private inFlight = false;

  constructor(private readonly rootPid: number) {}

  start(): void {
    void this.collect();
    this.timer = setInterval(() => void this.collect(), 500);
  }

  async stop(): Promise<ReturnType<typeof summarizeCpu>> {
    if (this.timer) clearInterval(this.timer);
    await this.collect();
    return summarizeCpu(this.samples);
  }

  private async collect(): Promise<void> {
    if (this.inFlight) return;
    this.inFlight = true;
    try {
      this.samples.push({ atMs: Date.now(), processes: await readCpuTree(this.rootPid) });
    } finally {
      this.inFlight = false;
    }
  }
}

function summarizeCpu(samples: CpuSample[]) {
  const byPid = new Map<number, { name: string; min: number; max: number }>();
  for (const sample of samples) {
    for (const process of sample.processes) {
      const existing = byPid.get(process.pid);
      if (!existing) {
        byPid.set(process.pid, { name: process.name, min: process.cpuMs, max: process.cpuMs });
      } else {
        existing.min = Math.min(existing.min, process.cpuMs);
        existing.max = Math.max(existing.max, process.cpuMs);
      }
    }
  }

  const elapsedMs =
    samples.length > 1 ? Math.max(1, samples[samples.length - 1]!.atMs - samples[0]!.atMs) : null;
  const cpuTimeMsLowerBound = [...byPid.values()].reduce(
    (sum, process) => sum + process.max - process.min,
    0,
  );
  const cpuPercentOfHostLowerBound = elapsedMs
    ? (cpuTimeMsLowerBound / (elapsedMs * availableParallelism())) * 100
    : null;
  return {
    sampleCount: samples.length,
    elapsedMs,
    cpuTimeMsLowerBound: Math.round(cpuTimeMsLowerBound),
    cpuPercentOfHostLowerBound:
      cpuPercentOfHostLowerBound == null ? null : Number(cpuPercentOfHostLowerBound.toFixed(2)),
    logicalCpuCount: availableParallelism(),
    processNames: [...new Set([...byPid.values()].map((process) => process.name))].sort(),
    note: "Win32 process-tree samples; short-lived children between samples make CPU time a lower bound.",
  };
}

function probeVideo(path: string) {
  const result = spawnSync(
    getFfprobeBinary(),
    [
      "-v",
      "error",
      "-count_frames",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,width,height,nb_read_frames,duration",
      "-of",
      "json",
      path,
    ],
    { encoding: "utf8", windowsHide: true },
  );
  if (result.status !== 0) throw new Error(`ffprobe failed: ${result.stderr}`);
  const stream = (JSON.parse(result.stdout) as { streams?: Array<Record<string, unknown>> })
    .streams?.[0];
  if (!stream) throw new Error("ffprobe returned no video stream");
  return {
    codec: typeof stream.codec_name === "string" ? stream.codec_name : null,
    width: Number(stream.width),
    height: Number(stream.height),
    frameCount: Number(stream.nb_read_frames),
    durationSeconds: stream.duration == null ? null : Number(stream.duration),
  };
}

function frameDiff(a: Buffer, b: Buffer): Omit<FrameBoundaryDiff, "fromFrame" | "toFrame"> {
  let absolute = 0;
  let changedPixels = 0;
  const pixels = a.length / 3;
  for (let offset = 0; offset < a.length; offset += 3) {
    const diff =
      Math.abs(a[offset]! - b[offset]!) +
      Math.abs(a[offset + 1]! - b[offset + 1]!) +
      Math.abs(a[offset + 2]! - b[offset + 2]!);
    absolute += diff;
    if (diff > 12) changedPixels++;
  }
  return {
    meanAbsRgb: Number((absolute / (a.length * 1.0)).toFixed(4)),
    changedPixelRatio: Number((changedPixels / pixels).toFixed(4)),
  };
}

async function analyzeFrames(path: string): Promise<FrameAnalysis> {
  const probe = probeVideo(path);
  const frameBytes = probe.width * probe.height * 3;
  const child = spawn(
    getFfmpegBinary(),
    [
      "-v",
      "error",
      "-i",
      path,
      "-map",
      "0:v:0",
      "-fps_mode",
      "passthrough",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-",
    ],
    { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  const hashes: string[] = [];
  const boundaryDiffs: FrameBoundaryDiff[] = [];
  let pending = Buffer.alloc(0);
  let previous: Buffer | undefined;
  let frameIndex = 0;
  let stderr = "";
  child.stderr?.setEncoding("utf8");
  child.stderr?.on("data", (chunk: string) => {
    stderr += chunk;
  });
  if (!child.stdout) throw new Error("ffmpeg rawvideo stdout was not available");
  for await (const chunk of child.stdout) {
    pending = Buffer.concat([pending, Buffer.from(chunk as Uint8Array)]);
    while (pending.length >= frameBytes) {
      const frame = Buffer.from(pending.subarray(0, frameBytes));
      pending = pending.subarray(frameBytes);
      hashes.push(createHash("sha256").update(frame).digest("hex"));
      if (previous && frameIndex >= BOUNDARY_FRAME - 2 && frameIndex <= BOUNDARY_FRAME + 2) {
        boundaryDiffs.push({
          fromFrame: frameIndex - 1,
          toFrame: frameIndex,
          ...frameDiff(previous, frame),
        });
      }
      previous = frame;
      frameIndex++;
    }
  }
  const exitCode = await new Promise<number>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", (code) => resolve(code ?? -1));
  });
  if (exitCode !== 0) throw new Error(`ffmpeg raw decode failed: ${stderr}`);
  if (pending.length !== 0)
    throw new Error(`raw frame stream ended with ${pending.length} trailing bytes`);
  return { ...probe, frameCount: hashes.length, hashes, boundaryDiffs };
}

async function renderOnce(
  fixtureDir: string,
  outputPath: string,
  run: number,
): Promise<RenderRecord> {
  const logs: string[] = [];
  const logger = createCaptureLogger(logs);
  const producerConfig = resolveConfig({
    browserGpuMode: "software",
    disableGpu: true,
    forceScreenshot: true,
    useDrawElement: false,
    lowMemoryMode: false,
    enableStreamingEncode: true,
    concurrency: 2,
  });
  const job = createRenderJob({
    fps: FPS,
    quality: "standard",
    workers: 2,
    strictness: "strict",
    hdrMode: "force-sdr",
    producerConfig,
    logger,
  });
  const sampler = new CpuSampler(process.pid);
  const startedAt = Date.now();
  sampler.start();
  let renderError: unknown;
  try {
    await executeRenderJob(job, fixtureDir, outputPath);
  } catch (error) {
    renderError = error;
  }
  const cpu = await sampler.stop();
  if (renderError) throw renderError;
  if (job.status !== "complete") {
    throw new Error(`run ${run} ended with status=${job.status} error=${job.error ?? "unknown"}`);
  }
  const frameAnalysis = await analyzeFrames(outputPath);
  const overlapLogSeen = logs.some((line) => line.includes("Encoded frames while capturing"));
  const streamingGateLog = logs.find((line) => line.includes("streaming-encode gate"));
  return {
    run,
    outputPath,
    elapsedMs: Date.now() - startedAt,
    perfSummary: job.perfSummary ?? null,
    overlapLogSeen,
    streamingGateLog,
    cpu,
    frameAnalysis,
  };
}

async function main(): Promise<void> {
  if (process.platform !== "win32")
    throw new Error(`Windows-only benchmark; got ${process.platform}`);
  const root = mkdtempSync(join(tmpdir(), "hyperframes-windows-7-"));
  const fixtureDir = join(root, "fixture");
  mkdirSync(fixtureDir, { recursive: true });
  const fixturePath = join(fixtureDir, "index.html");
  writeFileSync(fixturePath, FIXTURE_HTML, "utf8");
  const fixtureSha256 = createHash("sha256").update(readFileSync(fixturePath)).digest("hex");

  const records: RenderRecord[] = [];
  for (let run = 1; run <= RUNS; run++) {
    const outputPath = join(root, `run-${run}.mp4`);
    records.push(await renderOnce(fixtureDir, outputPath, run));
  }

  const first = records[0]!.frameAnalysis;
  const second = records[1]!.frameAnalysis;
  const comparableFrames = Math.min(first.hashes.length, second.hashes.length);
  const equalFrames = Array.from(
    { length: comparableFrames },
    (_, index) => first.hashes[index] === second.hashes[index],
  ).filter(Boolean).length;
  const differingFrameIndexes = Array.from(
    { length: comparableFrames },
    (_, index) => index,
  ).filter((index) => first.hashes[index] !== second.hashes[index]);
  const report = {
    status: "complete",
    platform: process.platform,
    nodeVersion: process.version,
    bunVersion: process.versions["bun"],
    fixture: {
      kind: "synthetic-offline-inline-html",
      path: fixturePath,
      sha256: fixtureSha256,
      width: WIDTH,
      height: HEIGHT,
      fps: FPS,
      durationSeconds: DURATION_SECONDS,
      expectedFrames: EXPECTED_FRAMES,
      expectedBoundary: { frame: BOUNDARY_FRAME, timeSeconds: BOUNDARY_FRAME / FPS },
      sourceNote:
        "Hard cut proxy for Windows scene-boundary measurement; not an upstream #7021/#7111 reproduction.",
    },
    renderConfig: {
      workers: 2,
      browserGpuMode: "software",
      disableGpu: true,
      forceScreenshot: true,
      useDrawElement: false,
      encoder: "CPU H.264 via producer's MP4 path",
      quality: "standard",
      runs: RUNS,
    },
    repeatability: {
      comparableFrames,
      equalFrames,
      differingFrames: differingFrameIndexes.length,
      exactDecodedRgbMatchRatio: comparableFrames
        ? Number((equalFrames / comparableFrames).toFixed(4))
        : null,
      firstDifferingFrame: differingFrameIndexes[0] ?? null,
    },
    boundary: {
      run1: first.boundaryDiffs,
      run2: second.boundaryDiffs,
    },
    runs: records.map(({ frameAnalysis, ...record }) => ({
      ...record,
      frameAnalysis: {
        codec: frameAnalysis.codec,
        width: frameAnalysis.width,
        height: frameAnalysis.height,
        frameCount: frameAnalysis.frameCount,
        durationSeconds: frameAnalysis.durationSeconds,
        boundaryDiffs: frameAnalysis.boundaryDiffs,
      },
    })),
    evidenceNote:
      "CPU is a lower-bound Win32 process-tree sample; perfSummary and overlapLogSeen are from the actual producer job.",
  };
  const reportPath = join(root, "report.json");
  writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");
  console.log(JSON.stringify(report, null, 2));
  console.log(`REPORT_PATH=${reportPath}`);
  console.log(`FIXTURE_PATH=${fixturePath}`);
  console.log(`OUTPUT_ROOT=${root}`);
}

await main();
