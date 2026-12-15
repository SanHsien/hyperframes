import assert from "node:assert/strict";
import { test } from "node:test";
import { firstCharacterThatMakesPagesTwoByte } from "./page-script-one-byte.mjs";

// fails without the guard: one character above U+00FF makes the engine store a whole page at two bytes a character.
test("names the first character that makes a page two bytes a character", () => {
  assert.equal(firstCharacterThatMakesPagesTwoByte("plain ÿ latin-1 text"), null);
  assert.equal(firstCharacterThatMakesPagesTwoByte("a — b"), "U+2014 at 2");
  assert.equal(firstCharacterThatMakesPagesTwoByte("\u{1f600}"), "U+1f600 at 0");
});
