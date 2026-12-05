import { afterEach, describe, expect, it } from "vitest";
import { Hono } from "hono";
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerFileRoutes } from "./files";
import { fileContentVersion } from "../helpers/fileVersion.js";
import type { StudioApiAdapter } from "../types";

const cleanups: Array<() => void | Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

function fixture(name: string) {
  const project = mkdtempSync(join(tmpdir(), "hf-held-file-"));
  mkdirSync(join(project, "sub"));
  const file = join(project, name);
  writeFileSync(file, "<div></div>");
  cleanups.push(() => rmSync(project, { recursive: true, force: true }));
  const adapter: StudioApiAdapter = {
    listProjects: () => [],
    resolveProject: async (id) => ({ id, dir: project }),
    bundle: async () => null,
    lint: async () => ({ findings: [] }),
    runtimeUrl: "/api/runtime.js",
    rendersDir: () => join(project, "renders"),
    startRender: () => ({ id: "job", status: "rendering", progress: 0, outputPath: "out.mp4" }),
  };
  const app = new Hono();
  registerFileRoutes(app, adapter);
  const get = (query = "") => app.request(`http://localhost/projects/demo/files/${name}${query}`);
  const put = (version = '"any"', body = "<div>edited</div>") =>
    app.request(`http://localhost/projects/demo/files/${name}`, {
      method: "PUT",
      headers: { "If-Match": version },
      body,
    });
  const remove = (id: string) =>
    app.request(`http://localhost/projects/demo/file-mutations/remove-elements/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targets: [{ id }] }),
    });
  const cut = (files: unknown[]) =>
    app.request("http://localhost/projects/demo/file-mutations/split-batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ files }),
    });
  const rollback = (expected: string, restore: string) =>
    app.request(`http://localhost/projects/demo/gsap-mutation-rollback/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expected, restore }),
    });
  const insert = (expectedVersion: string) =>
    app.request(`http://localhost/projects/demo/file-mutations/insert-composition/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourcePath: "child.html", start: 4, track: 0, expectedVersion }),
    });
  const patchBatch = (batches: unknown[]) =>
    app.request("http://localhost/projects/demo/file-mutations/patch-element-batches", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batches }),
    });
  return { project, file, get, put, remove, cut, rollback, insert, patchBatch };
}

const answered = async (response: Response) => ({
  status: response.status,
  why: ((await response.json()) as { why?: string }).why,
});

// fails without the fix: the edit replaced the read-only file (a rename ignores its mode) and answered 200.
it.skipIf(process.getuid?.() === 0)(
  "leaves a read-only file as it is when an element is removed, and answers 403",
  async () => {
    const { file, remove } = fixture("readonly.html");
    writeFileSync(file, '<div id="keep">kept</div><p id="gone">tag</p>');
    chmodSync(file, 0o444);
    cleanups.push(() => chmodSync(file, 0o644));
    expect(await answered(await remove("gone"))).toEqual({ status: 403, why: "permission" });
    expect(readFileSync(file, "utf8")).toBe('<div id="keep">kept</div><p id="gone">tag</p>');
  },
);

describe.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
  "a file the process may not open",
  () => {
    // fails without the fix: the read answered 404 "not found" and the save threw a 500, whatever the cause.
    it("answers a read 403 permission, not 404, and a save 403 permission, not 500", async () => {
      const { file, get, put } = fixture("locked.html");
      chmodSync(file, 0o000);
      expect(await answered(await get())).toEqual({ status: 403, why: "permission" });
      expect(await answered(await put())).toEqual({ status: 403, why: "permission" });
    });

    it("does not answer an optional read of it as a blank file", async () => {
      const { file, get } = fixture("locked.html");
      chmodSync(file, 0o000);
      expect(await answered(await get("?optional=1"))).toEqual({ status: 403, why: "permission" });
    });
  },
);

/** Holds `file` open with no sharing, as an antivirus scan or a sync client does, until the cleanup runs. */
async function holdOpen(file: string, sharing = "None") {
  const holder: ChildProcess = spawn(
    "powershell",
    [
      "-NoProfile",
      "-Command",
      ` $f=[IO.File]::Open('${file.replaceAll("'", "''")}','Open','ReadWrite','${sharing}'); 'held'; Start-Sleep 120`,
    ],
    { windowsHide: true },
  );
  const exited = new Promise<void>((resolve) => holder.once("exit", () => resolve()));
  cleanups.push(async () => {
    if (holder.exitCode === null && holder.signalCode === null) holder.kill();
    await exited;
  });
  await new Promise((resolve) => holder.stdout?.once("data", resolve));
  return holder;
}

describe.runIf(process.platform === "win32")("a file another program holds open on Windows", () => {
  // fails without the fix: both answers were 404 "not found" (read) and 500 (save) for a file that exists.
  it("answers a read and a save 423 busy after waiting it out", async () => {
    const { file, get, put } = fixture("held.html");
    await holdOpen(file);
    expect(await answered(await get())).toEqual({ status: 423, why: "busy" });
    expect(await answered(await put())).toEqual({ status: 423, why: "busy" });
  }, 30_000);

  it("waits without blocking, then gives the first save the only backup", async () => {
    const { project, file, get, put } = fixture("overwrite.html");
    const etag = (await get()).headers.get("ETag");
    expect(etag).toBeTruthy();
    const holder = await holdOpen(file, "ReadWrite");
    const unlock = setInterval(() => {
      if (readdirSync(project).some((name) => name.endsWith(".tmp"))) {
        clearInterval(unlock);
        holder.kill();
      }
    }, 10);
    try {
      const first = put(etag!, "<div>first</div>");
      const second = put(etag!, "<div>second</div>");
      expect((await first).status).toBe(200);
      expect((await second).status).toBe(409);
      expect(readFileSync(file, "utf8")).toBe("<div>first</div>");
      expect(readdirSync(join(project, ".hyperframes", "backup"))).toHaveLength(1);
      expect(readdirSync(project).some((name) => name.endsWith(".tmp"))).toBe(false);
    } finally {
      clearInterval(unlock);
    }
  }, 30_000);

  it("does not answer an optional read of it as a blank file", async () => {
    const { file, get } = fixture("held.html");
    await holdOpen(file);
    expect(await answered(await get("?optional=1"))).toEqual({ status: 423, why: "busy" });
  }, 30_000);

  it("lets the event loop release a held DOM edit and creates one backup", async () => {
    const { project, file, remove } = fixture("mutation.html");
    writeFileSync(file, '<div id="keep">kept</div><p id="gone">tag</p>');
    const holder = await holdOpen(file, "ReadWrite");
    const unlock = setInterval(() => {
      if (readdirSync(project).some((name) => name.endsWith(".tmp"))) holder.kill();
    }, 10);
    try {
      expect((await remove("gone")).status).toBe(200);
      const content = readFileSync(file, "utf8");
      expect(content).toContain('id="keep">kept</div>');
      expect(content).not.toContain('id="gone"');
      expect(readdirSync(join(project, ".hyperframes", "backup"))).toHaveLength(1);
    } finally {
      clearInterval(unlock);
    }
  }, 30_000);

  it("keeps a newer save when a held GSAP rollback retries", async () => {
    const { project, file, rollback } = fixture("rollback.html");
    const holder = await holdOpen(file, "ReadWrite");
    const update = setInterval(() => {
      if (!readdirSync(project).some((name) => name.endsWith(".tmp"))) return;
      clearInterval(update);
      writeFileSync(file, "<div>newer edit</div>");
      holder.kill();
    }, 10);
    try {
      const response = await rollback("<div></div>", "<div>old edit</div>");
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, restored: false, conflict: true });
      expect(readFileSync(file, "utf8")).toBe("<div>newer edit</div>");
    } finally {
      clearInterval(update);
    }
  }, 30_000);

  it("commits a held composition insertion once Windows releases the file", async () => {
    const { project, file, insert } = fixture("index.html");
    const before =
      '<div data-composition-id="main" data-width="640" data-height="360" data-duration="2"></div>';
    writeFileSync(file, before);
    writeFileSync(
      join(project, "child.html"),
      '<template><div data-composition-id="child" data-width="640" data-height="360" data-duration="3"></div></template>',
    );
    const holder = await holdOpen(file, "ReadWrite");
    const unlock = setInterval(() => {
      if (readdirSync(project).some((name) => name.endsWith(".tmp"))) holder.kill();
    }, 10);
    try {
      const response = await insert(fileContentVersion(before));
      expect(response.status).toBe(200);
      const content = readFileSync(file, "utf8");
      expect(content).toContain("child.html");
      expect(response.headers.get("ETag")).toBe(fileContentVersion(content));
      expect(readdirSync(join(project, ".hyperframes", "backup"))).toHaveLength(1);
    } finally {
      clearInterval(unlock);
    }
  }, 30_000);

  it.each([false, true])(
    "rolls back a held element batch before retrying; external save: %s",
    async (externalSave) => {
      const { project, file, patchBatch } = fixture("second.html");
      const first = join(project, "first.html");
      const initial = '<div id="edit" style="z-index: 1">Original</div>';
      writeFileSync(first, initial);
      writeFileSync(file, initial);
      const backupDir = join(project, ".hyperframes", "backup");
      const holder = await holdOpen(file, "ReadWrite");
      let rolledBack: string | undefined;
      const unlock = setInterval(() => {
        if (!existsSync(backupDir) || readdirSync(backupDir).length < 2) return;
        clearInterval(unlock);
        rolledBack = readFileSync(first, "utf8");
        if (externalSave) writeFileSync(first, initial.replace("Original", "Newer save"));
        holder.kill();
      }, 10);
      try {
        const response = await patchBatch(
          ["first.html", "second.html"].map((sourceFile) => ({
            sourceFile,
            patches: [
              {
                target: { id: "edit" },
                operations: [{ type: "inline-style", property: "z-index", value: "2" }],
              },
            ],
          })),
        );
        expect(response.status).toBe(200);
        expect(rolledBack).toBe(initial);
        const firstResult = readFileSync(first, "utf8");
        expect(firstResult).toContain(externalSave ? "Newer save" : "Original");
        expect(firstResult).toContain("z-index: 2");
        expect(readFileSync(file, "utf8")).toContain("z-index: 2");
        expect(readdirSync(backupDir)).toHaveLength(externalSave ? 3 : 2);
      } finally {
        clearInterval(unlock);
      }
    },
    30_000,
  );

  it.each([false, true])(
    "rolls back a held cut before retrying; external save: %s",
    async (externalEdit) => {
      const { project, file, cut } = fixture("second.html");
      const first = join(project, "first.html");
      const original = '<div id="clip" data-start="0" data-duration="4">clip</div>';
      writeFileSync(first, original);
      writeFileSync(file, original);
      const holder = await holdOpen(file, "ReadWrite");
      const backupDir = join(project, ".hyperframes", "backup");
      let betweenAttempts: string | undefined;
      const unlock = setInterval(() => {
        if (!existsSync(backupDir) || readdirSync(backupDir).length !== 2) return;
        clearInterval(unlock);
        betweenAttempts = readFileSync(first, "utf8");
        if (externalEdit) writeFileSync(first, original + "<p>external save</p>");
        holder.kill();
      }, 5);
      try {
        const response = await cut(
          ["first.html", "second.html"].map((path) => ({
            path,
            expectedVersion: fileContentVersion(original),
            targets: [
              { target: { id: "clip" }, splitTime: 2, elementStart: 0, elementDuration: 4 },
            ],
          })),
        );
        expect(betweenAttempts).toBe(original);
        expect(response.status).toBe(externalEdit ? 409 : 200);
        expect(readdirSync(backupDir)).toHaveLength(2);
        expect(readdirSync(project).some((name) => name.endsWith(".tmp"))).toBe(false);
        if (externalEdit) {
          expect(readFileSync(first, "utf8")).toBe(original + "<p>external save</p>");
          expect(readFileSync(file, "utf8")).toBe(original);
        } else {
          expect(readFileSync(first, "utf8")).toContain('id="clip-split"');
          expect(readFileSync(file, "utf8")).toContain('id="clip-split"');
        }
      } finally {
        clearInterval(unlock);
      }
    },
    30_000,
  );

  it("answers a save of a read-only file 403 permission and still reads it", async () => {
    const { file, get, put } = fixture("readonly.html");
    spawnSync("attrib", ["+R", file]);
    cleanups.push(() => spawnSync("attrib", ["-R", file]));
    expect((await get()).status).toBe(200);
    expect(await answered(await put())).toEqual({ status: 403, why: "permission" });
  });
});
