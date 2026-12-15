import { strict as assert } from "node:assert";
import { test } from "node:test";
import { sfxProvider } from "./sfx-provider.mjs";

const HOSTILE = "\x1b]52;c;aGk=\x07\x1b[2J";
const SHOWN = "\\u001b]52;c;aGk=\\u0007\\u001b[2J";

test("an unreachable Openverse error prints with control characters as visible escapes", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new Error(`proxy said ${HOSTILE}`);
  });
  const lines = [];
  t.mock.method(console, "error", (...args) => lines.push(args.join(" ")));
  assert.equal(await sfxProvider.search("whoosh"), null);
  const out = lines.join("\n");
  assert.ok(out.includes(SHOWN), out);
  for (const raw of ["\x1b", "\x07"]) assert.ok(!out.includes(raw), JSON.stringify(out));
});
