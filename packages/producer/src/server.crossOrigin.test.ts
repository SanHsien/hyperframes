import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const started = vi.hoisted(() => ({ count: 0, debugDir: "" }));

vi.mock("./services/renderOrchestrator.js", () => {
  class RenderCancelledError extends Error {}

  return {
    RenderCancelledError,
    resolveRenderDebugDir: () => started.debugDir || join(tmpdir(), "producer-test-debug"),
    createRenderJob: (config: Record<string, unknown>) => ({
      config,
      progress: 0,
      currentStage: "queued",
      framesRendered: 0,
      totalFrames: 0,
      warnings: [],
    }),
    executeRenderJob: async (job: Record<string, unknown>) => {
      started.count += 1;
      job.outcome = "completed";
      job.perfSummary = { renderId: "internal-render-id", frames: 1 };
    },
  };
});

import { createProducerApp, startServer } from "./server.js";

function postRender(headers: Record<string, string>, allowedHosts?: readonly string[]) {
  return createProducerApp({ allowedHosts }).request("http://localhost:9847/render", {
    method: "POST",
    headers: { host: "localhost:9847", ...headers },
    body: JSON.stringify({ html: "<html><body></body></html>" }),
  });
}

describe("createProducerApp: cross-origin browser requests", () => {
  it("refuses a page on another origin, even as a text/plain simple request", async () => {
    const before = started.count;
    const res = await postRender({ origin: "https://example.com", "content-type": "text/plain" });
    expect(res.status).toBe(403);
    expect(started.count).toBe(before);
  });

  it("refuses a malformed origin", async () => {
    expect((await postRender({ origin: "null" })).status).toBe(403);
  });

  it.each(["cross-site", "same-site"])(
    "refuses a page the browser marks %s, even when Origin matches Host",
    async (fetchSite) => {
      const res = await postRender({
        origin: "http://localhost:9847",
        "sec-fetch-site": fetchSite,
      });
      expect(res.status).toBe(403);
    },
  );

  it.each([
    ["no Origin (curl, server-to-server)", {}],
    ["a same-origin page", { origin: "http://localhost:9847" }],
    ["a client without browser headers on a custom host", { host: "render.example.com" }],
  ])("renders for %s", async (_label, headers) => {
    const res = await postRender({ "content-type": "application/json", ...headers });
    expect(res.status).toBe(200);
  });

  it("serves an allowed same-origin page behind a proxy that rewrites Host", async () => {
    const response = await postRender(
      {
        origin: "https://render.example.com",
        "sec-fetch-site": "same-origin",
        "content-type": "application/json",
      },
      ["render.example.com"],
    );
    expect(response.status).toBe(200);
  });

  it("requires an approved request hostname for browser reads", async () => {
    const response = await createProducerApp().request("http://render.example.com/health", {
      headers: { host: "render.example.com", "sec-fetch-site": "same-origin" },
    });
    expect(response.status).toBe(403);
  });
});

describe("public producer request policy", () => {
  let root: string;
  let projectsDir: string;
  let rendersDir: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "producer-access-"));
    projectsDir = join(root, "projects");
    rendersDir = join(root, "renders");
    started.debugDir = join(projectsDir, "debug");
    for (const dir of [join(projectsDir, "sample"), started.debugDir, join(root, "other")]) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "index.html"), "<html><body>Example</body></html>");
    }
  });

  afterEach(() => {
    started.debugDir = "";
    rmSync(root, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  function post(path: string, body: Record<string, unknown>, allowDebug = false) {
    return createProducerApp({ projectsDir, rendersDir, allowDebug }).request(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("requires the configured bearer token on render, queue, lint and artifact routes", async () => {
    const app = createProducerApp({ authToken: "fixture-token" });
    const routes = [
      ["/render", "POST"],
      ["/render/stream", "POST"],
      ["/render/queue", "GET"],
      ["/lint", "POST"],
      ["/outputs/example", "GET"],
    ];
    for (const [path, method] of routes) {
      expect((await app.request(path, { method })).status).toBe(401);
      expect(
        (await app.request(path, { method, headers: { authorization: "Bearer wrong" } })).status,
      ).toBe(401);
    }
    expect((await app.request("/health")).status).toBe(200);
    const response = await app.request("/render/queue", {
      headers: { authorization: "Bearer fixture-token" },
    });
    expect(response.status).toBe(200);
  });

  it("refuses to start a non-loopback listener with a blank token", () => {
    vi.stubEnv("PRODUCER_AUTH_TOKEN", " ");
    expect(() => startServer({ hostname: "0.0.0.0", authToken: " " })).toThrow(/auth token/);
  });

  it("renders a project and relative output within their configured roots", async () => {
    const response = await post("/render", { projectDir: "sample", outputPath: "sample.mp4" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ perf: { frames: 1 } });
  });

  it("does not expose the internal render ID in the JSON and SSE results", async () => {
    for (const route of ["/render", "/render/stream"]) {
      const response = await post(route, { projectDir: "sample" });
      const body = await response.text();
      expect(response.status).toBe(200);
      expect(body).toContain('"frames":1');
      expect(body).not.toContain("internal-render-id");
    }
  });

  it("limits project and output selections to the configured roots", async () => {
    const other = join(root, "other");
    for (const route of ["/render", "/lint"]) {
      const response = await post(route, { projectDir: other });
      expect(response.status).toBe(400);
    }
    const before = started.count;
    const response = await post("/render", {
      projectDir: "sample",
      outputPath: join(other, "sample.mp4"),
    });
    expect(response.status).toBe(400);
    expect(started.count).toBe(before);
  });

  it("applies the entry boundary to render and lint on both Windows and POSIX", async () => {
    const sample = join(projectsDir, "sample");
    symlinkSync(
      join(root, "other"),
      join(sample, "linked"),
      process.platform === "win32" ? "junction" : "dir",
    );
    expect((await post("/lint", { projectDir: "sample" })).status).toBe(200);
    for (const route of ["/render", "/lint"]) {
      expect(
        (await post(route, { projectDir: "sample", entryFile: "linked/index.html" })).status,
      ).toBe(400);
      expect((await post(route, { projectDir: "debug" })).status).toBe(400);
    }
  });

  it("requires operator opt-in for request debug", async () => {
    expect((await post("/render", { projectDir: "sample", debug: true })).status).toBe(400);
    expect((await post("/render", { projectDir: "sample", debug: true }, true)).status).toBe(200);
  });
});
