import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import puppeteer, { type Browser } from "puppeteer-core";

const executablePath =
  process.env.HYPERFRAMES_BROWSER_PATH ?? process.env.PUPPETEER_EXECUTABLE_PATH;
const componentHtml = readFileSync(
  new URL(
    "../../../../registry/components/caption-highlight/caption-highlight.html",
    import.meta.url,
  ),
  "utf8",
);
const gsapScript = readFileSync(
  createRequire(new URL("../../../core/package.json", import.meta.url)).resolve(
    "gsap/dist/gsap.min.js",
  ),
  "utf8",
);

describe.runIf(executablePath)("caption-highlight short word in Chromium", () => {
  let browser: Browser;

  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath, args: ["--no-sandbox"] });
  });

  afterAll(async () => {
    await browser?.close();
  });

  function componentWithShortWord(): string {
    const demoWord = '{ text: "great", start: 0.3, end: 0.55 }';
    if (!componentHtml.includes(demoWord)) throw new Error("the demo's second word changed");
    return componentHtml
      .replace(demoWord, '{ text: "great", start: 0.3, end: 0.34 }')
      .replace(/<script src="https:[^"]*gsap[^"]*"><\/script>/, `<script>${gsapScript}</script>`);
  }

  // fails without the fix: a frame inside the 0.01 s tail relit the pill until the phrase ended.
  it("clears a 0.04 s word's highlight once the word is over", async () => {
    const page = await browser.newPage();
    try {
      await page.setContent(componentWithShortWord());
      const opacity = await page.evaluate(() => {
        const timeline = (
          window as unknown as { __timelines: Record<string, { seek(t: number): void }> }
        ).__timelines["caption-highlight"];
        for (const time of [0, 0.3, 0.333, 0.367, 0.4, 0.433, 0.445, 0.467, 0.5])
          timeline!.seek(time);
        return Number(getComputedStyle(document.getElementById("hl-bg-1")!).opacity);
      });
      expect(opacity).toBe(0);
    } finally {
      await page.close();
    }
  });
});
