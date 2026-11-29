import { describe, expect, it } from "vitest";
import { addAnimationToScript as addWithRecast } from "./gsapParser.js";
import { parseGsapScriptAcorn } from "./gsapParserAcorn.js";
import { buildMotionPathObjectCode, type GsapAnimation } from "./gsapSerialize.js";
import { addAnimationToScript as addWithAcorn } from "./gsapWriterAcorn.js";

const script = 'const tl = gsap.timeline({ paused: true }); tl.set(".anchor", { x: 0 });';
const animation: Omit<GsapAnimation, "id"> = {
  targetSelector: ".caption",
  method: "to",
  properties: { x: 24 },
  position: 1,
};

describe.each([
  ["Recast", addWithRecast],
  ["Acorn", addWithAcorn],
] as const)("%s GSAP writer", (_name, write) => {
  it("preserves a literal HTML marker as JavaScript string data", () => {
    const label = "notes </script> and <!-- preserved";
    const saved = write(script, { ...animation, ease: label }).script;
    expect(saved).not.toContain("</script>");
    expect(saved).not.toContain("<!--");
    expect(parseGsapScriptAcorn(saved).animations.at(-1)?.ease).toBe(label);
  });

  it("rejects an unsupported tween method", () => {
    const malformed = { ...animation, method: "unknown" as GsapAnimation["method"] };
    expect(() => write(script, malformed)).toThrow(/Unsupported tween method/);
  });
});

it("rejects non-finite motion coordinates before generating code", () => {
  expect(() =>
    buildMotionPathObjectCode({
      waypoints: [
        { x: Number.NaN, y: 0 },
        { x: 24, y: 12 },
      ],
      segments: [{ curviness: 1 }],
      autoRotate: false,
    }),
  ).toThrow(/Motion path coordinates/);
});
