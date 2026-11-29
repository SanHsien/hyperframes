import { expect, it, vi } from "vitest";

// Simulate Windows paths and record each filesystem lookup without touching a network share.
const probes = vi.hoisted(() => [] as string[]);
vi.mock("node:path", async (importOriginal) => {
  const { win32 } = await importOriginal<typeof import("node:path")>();
  return { ...win32, default: win32 };
});
vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  const realpath = (path: string) => {
    probes.push(path);
    return path;
  };
  const mocked = { ...fs, realpathSync: Object.assign(realpath, { native: realpath }) };
  return { ...mocked, default: mocked };
});

const { resolveWithinProject } = await import("./safePath.js");

it.each([
  "\\\\remote.example\\share\\file.html",
  "//remote.example/share/file.html",
  "\\\\?\\UNC\\remote.example\\share\\file.html",
  "\\\\.\\pipe\\file",
])("rejects %s before any filesystem lookup", (path) => {
  probes.length = 0;
  expect(resolveWithinProject("C:\\project", path)).toBeNull();
  expect(probes).toEqual([]);
});

it.each(["\\\\nas\\films\\project", "\\\\?\\UNC\\nas\\films\\project"])(
  "allows relative paths on the project's own network share %s",
  (project) => {
    probes.length = 0;
    const scene = `${project}\\scenes\\intro.html`;
    expect(resolveWithinProject(project, "scenes\\intro.html")).toBe(scene);
    expect(probes).toEqual([project, scene]);
  },
);

it("compares the share as well as the extended UNC namespace", () => {
  probes.length = 0;
  expect(
    resolveWithinProject(
      "\\\\?\\UNC\\nas\\films\\project",
      "\\\\?\\UNC\\nas\\other-share\\scene.html",
    ),
  ).toBeNull();
  expect(probes).toEqual([]);
});
