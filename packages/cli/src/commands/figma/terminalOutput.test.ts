// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { runCommand } from "citty";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { FigmaClient } from "@hyperframes/core/figma";

vi.mock("@hyperframes/core/figma", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@hyperframes/core/figma")>();
  const client: FigmaClient = {
    renderNode: () => Promise.reject(new Error("no render expected")),
    renderNodes: () => Promise.reject(new Error("no render expected")),
    imageFills: () => Promise.resolve(new Map()),
    variables: () => Promise.resolve({ variables: {}, variableCollections: {} }),
    styles: () => Promise.resolve([]),
    nodeTree: () => Promise.resolve({ id: "1:2", name: "n", type: "FRAME" }),
    fileVersion: () => Promise.resolve({ version: "7", lastModified: "2026-07-01" }),
  };
  return { ...actual, createFigmaClient: () => client };
});
vi.mock("../../telemetry/index.js", () => ({ trackFigmaImport: vi.fn() }));

const { default: assetCommand } = await import("./asset.js");
const { default: tokensCommand } = await import("./tokens.js");

function runAsset(dir: string): Promise<unknown> {
  return runCommand(assetCommand, { rawArgs: ["FILEKEY:1:2", "--format", "png", "--dir", dir] });
}

function captureOutput(): string[] {
  const lines: string[] = [];
  const capture = (...parts: unknown[]) => void lines.push(parts.map(String).join(" "));
  vi.spyOn(console, "log").mockImplementation(capture);
  vi.spyOn(console, "warn").mockImplementation(capture);
  return lines;
}

function writeRow(mediaRoot: string, row: Record<string, unknown>): void {
  writeFileSync(join(mediaRoot, "manifest.jsonl"), `${JSON.stringify(row)}\n`);
}

const PROVENANCE = {
  source: "figma",
  fileKey: "FILEKEY",
  nodeId: "1:2",
  version: "7",
  format: "png",
};
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

const dirs: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

it("escapes controls in reused manifest text without changing the manifest", async () => {
  const dir = mkdtempSync(join(tmpdir(), "hf-figma-term-"));
  dirs.push(dir);
  const path = ".media/images/logo.png";
  mkdirSync(join(dir, ".media", "images"), { recursive: true });
  writeFileSync(join(dir, path), PNG);
  writeRow(join(dir, ".media"), {
    id: "image_001\tlabel",
    type: "image",
    path,
    source: "figma:FILEKEY/1:2",
    description: "logo\u0085detail",
    provenance: PROVENANCE,
  });
  const manifest = join(dir, ".media", "manifest.jsonl");
  const before = readFileSync(manifest);
  const lines = captureOutput();
  await runAsset(dir);
  expect(lines[0]).toContain("image_001\\tlabel");
  expect(lines[1]).toContain("logo\\u0085detail");
  expect(readFileSync(manifest)).toEqual(before);
});

it("shows a visible escape in the tokens output directory", async () => {
  const root = mkdtempSync(join(tmpdir(), "hf-figma-tokens-term-"));
  dirs.push(root);
  const dir = join(root, "project\u0085label");
  mkdirSync(dir);
  const lines = captureOutput();
  await runCommand(tokensCommand, { rawArgs: ["FILEKEY", "--dir", dir] });
  expect(lines.join("\n")).toContain("project\\u0085label");
});
