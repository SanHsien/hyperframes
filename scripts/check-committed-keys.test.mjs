import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasKeyShapedValue } from "./check-committed-keys.mjs";

const random = (length) =>
  Array.from({ length }, (_, i) => "aZ3kQ9mP2xR7bN5vL8cT4wY6"[(i * 7 + 3) % 24]).join("");
const liveShapedSk = ["sk", "V2", "hgu", random(11), random(32)].join("_");
const liveShapedHg = ["hg", random(40)].join("_");

describe("committed key check", () => {
  it("finds values shaped like a live sk_V2_ or hg_ key", () => {
    assert.equal(hasKeyShapedValue(`const k = "${liveShapedSk}";`), true);
    assert.equal(hasKeyShapedValue(`key=${liveShapedHg}\n`), true);
  });

  it("passes obvious fakes and short toy values", () => {
    const fakeSk = ["sk", "V2", "hgu", "0".repeat(11), "x".repeat(32)].join("_");
    for (const text of [fakeSk, "hg_test_abc", "hg_legacy_key", "sk_V2_hgu_abcd123", "hg_x"]) {
      assert.equal(hasKeyShapedValue(text), false, text);
    }
  });

  it("checks subsequent matches after an obvious fake", () => {
    const fakeHg = `hg_${"x".repeat(40)}`;
    assert.equal(hasKeyShapedValue(`key=${fakeHg} replacement=${liveShapedHg}`), true);
  });
});
