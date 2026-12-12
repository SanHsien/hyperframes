import { AsyncLocalStorage } from "node:async_hooks";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { channel } from "node:diagnostics_channel";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const trackedFonts = new AsyncLocalStorage<Map<string, RemoteFont>>();
const remoteFontChannel = channel("hyperframes:resolved-remote-font");
const families = ["Inter", "Helvetica Neue", "Helvetica", "Arial", "sans-serif"];
const weights: ReadonlyArray<readonly [number, string]> = [
  [300, "light"],
  [400, "regular"],
  [700, "bold"],
  [900, "black"],
];

type RemoteFont = { url: string; source: string } & ReturnType<typeof fileHash>;

export async function withRegressionFontDiagnostics<T>(run: () => Promise<T>): Promise<T> {
  const fonts = new Map<string, RemoteFont>();
  const onFont = (raw: unknown) => {
    const event = trackedFonts.getStore() === fonts ? parseRemoteFontEvent(raw) : null;
    if (!event) return;
    const key = JSON.stringify([event.url, event.path]);
    if (!fonts.has(key) || event.source === "download") {
      // The render's compiler can clean up its private download directory before PSNR runs.
      fonts.set(key, { url: event.url, source: event.source, ...fileHash(event.path) });
    }
  };

  remoteFontChannel.subscribe(onFont);
  try {
    return await trackedFonts.run(fonts, run);
  } finally {
    remoteFontChannel.unsubscribe(onFont);
  }
}

function parseRemoteFontEvent(
  event: unknown,
): { url: string; path: string; source: string } | null {
  if (!event || typeof event !== "object") return null;
  const { url, path, source } = event as Record<string, unknown>;
  if (typeof url !== "string" || typeof path !== "string" || typeof source !== "string") {
    return null;
  }
  return { url, path, source };
}

function fileHash(path: string) {
  try {
    return { sha256: createHash("sha256").update(readFileSync(path)).digest("hex") };
  } catch (error) {
    return { error: String(error) };
  }
}

function runCommand(command: string, args: string[]) {
  const result = spawnSync(command, args, { encoding: "utf8", timeout: 5000 });
  return {
    status: result.status,
    stdout: result.stdout?.trimEnd() ?? "",
    stderr: result.stderr?.trimEnd() ?? "",
    error: result.error?.message,
  };
}

export function writeRegressionFontDiagnostics(failuresDir: string): void {
  const fonts = trackedFonts.getStore();
  if (!fonts) return;

  const packages = runCommand("dpkg-query", ["-W"]);
  const fontConfigMatches = families.flatMap((family) =>
    weights.map(([weight, weightName]) => {
      const match = runCommand("fc-match", [
        "-f",
        "%{file}\n%{family}\n%{style}\n%{index}\n",
        `${family}:weight=${weightName}`,
      ]);
      const [path, matchedFamily, style, index] = match.stdout.split("\n");
      return {
        family,
        weight,
        matchedFamily,
        style,
        index,
        path,
        ...(match.status === 0 && path ? fileHash(path) : { command: match }),
      };
    }),
  );
  const remoteFonts = [...fonts.values()].sort((left, right) => left.url.localeCompare(right.url));

  mkdirSync(failuresDir, { recursive: true });
  writeFileSync(join(failuresDir, "dpkg-packages.txt"), `${packages.stdout}\n`, "utf8");
  writeFileSync(
    join(failuresDir, "font-diagnostics.json"),
    JSON.stringify(
      {
        dpkgQuery: { status: packages.status, stderr: packages.stderr, error: packages.error },
        fontConfigMatches,
        remoteFonts,
      },
      null,
      2,
    ) + "\n",
    "utf8",
  );
}
