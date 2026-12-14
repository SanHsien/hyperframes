import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { Inspector } from "../src/service";

const pages = vi.hoisted(() => [] as string[]);
vi.mock("puppeteer-core", () => ({
  default: {
    launch: async () => ({
      close: async () => {},
      newPage: async () => ({
        setViewport: async () => {},
        goto: async (url: string) => {
          pages.push(url);
        },
        waitForFunction: async () => {},
        evaluate: async () => {},
        content: async () => "",
        close: async () => {},
      }),
    }),
  },
}));

function statusFor(
  url: string,
  host: string,
  headers: Record<string, string> = {},
): Promise<number> {
  return new Promise((resolve, reject) => {
    request(url, { headers: { host, ...headers } }, (response) => {
      response.resume();
      resolve(response.statusCode ?? 0);
    })
      .on("error", reject)
      .end();
  });
}

it("serves local preview requests and rejects requests for other hosts", async () => {
  const project = mkdtempSync(join(tmpdir(), "hf-inspector-preview-host-"));
  writeFileSync(
    join(project, "index.html"),
    '<!doctype html><html><head></head><body><main data-composition-id="root" data-duration="1" data-width="320" data-height="180"></main></body></html>',
  );
  writeFileSync(join(project, "asset.txt"), "fixture");
  const inspector = new Inspector(project, {
    executablePath: "browser-stand-in",
    instrument: false,
  });
  try {
    await inspector.withPage(async () => {});
    const url = new URL(pages[0]!);
    expect(await statusFor(`${url.origin}/`, url.host)).toBe(200);
    expect(await statusFor(`${url.origin}/asset.txt`, `localhost:${url.port}`)).toBe(200);
    expect(
      await statusFor(`${url.origin}/asset.txt`, url.host, { "service-worker": "script" }),
    ).toBe(403);
    expect(
      await statusFor(`${url.origin}/asset.txt`, url.host, { "sec-fetch-dest": "serviceworker" }),
    ).toBe(403);
    for (const path of ["/", "/__hf-runtime.js", "/asset.txt"]) {
      expect(await statusFor(`${url.origin}${path}`, `other.invalid:${url.port}`)).toBe(403);
    }
  } finally {
    await inspector.dispose();
    rmSync(project, { recursive: true, force: true });
  }
});
