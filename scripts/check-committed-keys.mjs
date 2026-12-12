import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEY_SHAPES = [
  /sk_V2_[A-Za-z0-9]+_[A-Za-z0-9]{8,}_[A-Za-z0-9]{24,}/g,
  /\bhg_[A-Za-z0-9]{24,}/g,
];

function looksRandom(value) {
  const tail = value.slice(value.lastIndexOf("_") + 1);
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/].filter((re) => re.test(tail)).length;
  return classes >= 2 && new Set(tail).size >= tail.length / 3;
}

export function hasKeyShapedValue(text) {
  return KEY_SHAPES.some((shape) =>
    Array.from(text.matchAll(shape)).some(([key]) => looksRandom(key)),
  );
}

function scanTrackedKeys(staged) {
  const pattern = KEY_SHAPES.map((shape) => shape.source.replace(/^\\b/, "")).join("|");
  const args = ["grep", "-I", "-n", "-z", "-E"];
  if (staged) args.push("--cached");
  const result = spawnSync("git", [...args, pattern, "--"], { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status === 1) return [];
  if (result.status !== 0) throw new Error("Could not scan tracked files for key-shaped values.");
  const hits = [];
  // With -z, Git separates paths and line numbers with NUL, even for paths containing newlines.
  const separator = String.fromCharCode(0);
  const records = new RegExp(`([^${separator}]+)${separator}(\\d+)${separator}([^\\n]*)\\n`, "g");
  for (const [, path, line, content] of result.stdout.matchAll(records)) {
    if (hasKeyShapedValue(content)) hits.push(`${path}:${line}`);
  }
  return hits.sort();
}

function main() {
  const hits = scanTrackedKeys(!process.argv.includes("--worktree"));
  if (hits.length === 0) {
    console.log("Committed key check passed.");
    return;
  }
  console.error("Values shaped like a live HeyGen API key are tracked by Git:");
  for (const hit of hits) console.error(`- ${hit}`);
  console.error('Build test keys at runtime from obvious filler, such as "x".repeat(32).');
  process.exitCode = 1;
}

const entryPath = process.argv[1] ? resolve(process.argv[1]) : null;
if (entryPath === fileURLToPath(import.meta.url)) main();
