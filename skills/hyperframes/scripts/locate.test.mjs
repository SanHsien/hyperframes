import assert from "node:assert/strict";
import childProcess from "node:child_process";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import test from "node:test";

test("grid rendering reads the system font directly", async (context) => {
  const font = "/System/Library/Fonts/Supplemental/Arial Bold.ttf";
  const checked = [];
  const filters = [];
  context.mock.method(fs, "existsSync", (path) => {
    checked.push(path);
    return path === font;
  });
  context.mock.method(fs, "mkdirSync", () => {});
  const copy = context.mock.method(fs, "copyFileSync", () => {});
  context.mock.method(childProcess, "execFileSync", (command, args) => {
    if (command === "ffprobe") return Buffer.from("320,180");
    filters.push(args[args.indexOf("-vf") + 1]);
    return Buffer.alloc(0);
  });
  const argv = process.argv;
  try {
    process.argv = [process.execPath, "locate.mjs", "overlay", "image.png", "--out", "grid"];
    syncBuiltinESMExports();
    await import("./locate.mjs");
  } finally {
    process.argv = argv;
    context.mock.restoreAll();
    syncBuiltinESMExports();
  }
  assert.deepEqual(checked, [font, font]);
  assert.equal(copy.mock.callCount(), 0);
  assert.equal(filters.length, 2);
  assert.ok(filters.every((filter) => filter.includes(`fontfile='${font}':`)));
});
