/**
 * Regenerate .media/index.md — the agent-readable inventory table — after a
 * figma import, exactly the way media-use does after a resolve. Both writers
 * regenerate the SAME file from the manifest's current rows (all writers'), so the
 * output format AND row selection here must stay byte-identical with
 * skills/media-use/scripts/lib/index-gen.mjs — including rendering every
 * JSON-parseable row (no shape filtering), or the file would flip-flop
 * depending on which writer ran last.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { readJsonlValues } from "./jsonl";
import { manifestPath, mediaDir } from "./manifest";

type IndexRow = Record<string, unknown>;

function isRow(value: unknown): value is IndexRow {
  return typeof value === "object" && value !== null;
}

export function indexPath(projectDir: string): string {
  return join(mediaDir(projectDir), "index.md");
}

const LINE_BREAK = /[\r\n\v\f\u0085\u2028\u2029]/u;

function cell(value: unknown): string {
  return String(value ?? "")
    .replace(/[\s\u0085]+/gu, (whitespace) => (LINE_BREAK.test(whitespace) ? " " : whitespace))
    .replace(/[\p{Cc}]/gu, (character) => {
      if (character === "\t") return "\\t";
      return `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`;
    });
}

function pad(str: unknown, len: number): string {
  return cell(str).padEnd(len);
}

function formatDur(r: IndexRow): string {
  if (r.duration == null) return "—";
  return `${String(r.duration)}s`;
}

function formatDims(r: IndexRow): string {
  if (r.width && r.height) return `${String(r.width)}×${String(r.height)}`;
  if (r.type === "icon" && r.transparent) return "svg";
  return "—";
}

export function generateIndexContent(records: IndexRow[]): string {
  const count = records.length;
  const header = `# .media · ${count} asset${count === 1 ? "" : "s"}\n`;
  if (count === 0) return header;

  const cols = { id: 4, type: 5, dur: 4, dims: 5, path: 5 };
  for (const r of records) {
    cols.id = Math.max(cols.id, cell(r.id).length);
    cols.type = Math.max(cols.type, cell(r.type).length);
    cols.dur = Math.max(cols.dur, cell(formatDur(r)).length);
    cols.dims = Math.max(cols.dims, cell(formatDims(r)).length);
    cols.path = Math.max(cols.path, cell(r.path).length);
  }

  const heading =
    pad("id", cols.id + 2) +
    pad("type", cols.type + 2) +
    pad("dur", cols.dur + 2) +
    pad("dims", cols.dims + 2) +
    pad("path", cols.path + 2) +
    "description";

  const lines = [header, heading];
  for (const r of records) {
    lines.push(
      pad(r.id, cols.id + 2) +
        pad(r.type, cols.type + 2) +
        pad(formatDur(r), cols.dur + 2) +
        pad(formatDims(r), cols.dims + 2) +
        pad(r.path, cols.path + 2) +
        cell(r.description),
    );
  }
  return lines.join("\n") + "\n";
}

/** Rebuild index.md from every writer's rows (media-use + figma), newest record per path. */
export function regenerateIndex(projectDir: string): string {
  const rows = readJsonlValues(manifestPath(projectDir)).filter(isRow);
  const last = new Map(rows.map((row, index) => [row.path, index]));
  const records = rows.filter((row, index) => !row.path || last.get(row.path) === index);
  const content = generateIndexContent(records);
  const p = indexPath(projectDir);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, content);
  return content;
}
