import { strict as assert } from "node:assert";
import { test } from "node:test";
import { generateIndexContent } from "./index-gen.mjs";
import { generateIndexContent as generateSkillIndex } from "../../../../../skills/media-use/scripts/lib/index-gen.mjs";

test("media index writers display controls and use one line per record", () => {
  const records = [
    {
      id: "image\u0007",
      type: "image",
      path: "one\r\n  two",
      description: "a\u2028b\u0085c\u009b",
    },
    { id: "image2", type: "image", path: "next.png" },
  ];
  const content = generateIndexContent(records);
  assert.equal(content, generateSkillIndex(records));
  assert.equal(content.trimEnd().split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/u).length, 5);
  assert.ok(content.includes("image\\u0007"));
  assert.ok(content.includes("one two"));
  assert.ok(content.includes("a b c\\u009b"));
});
