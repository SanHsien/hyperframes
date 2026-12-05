import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { generateAgentPrompt } from "./agentPromptGenerator.js";
import type { DesignTokens } from "./types.js";

const tokens = {
  title: "Example",
  description: "",
  cssVariables: {},
  fonts: [],
  colors: ["#111111"],
} as unknown as DesignTokens;

describe("generateAgentPrompt", () => {
  let dir = "";
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("points agents at the hyperframes skill's film reference", () => {
    dir = mkdtempSync(join(tmpdir(), "hf-agent-prompt-"));
    generateAgentPrompt(dir, "https://example.com", tokens, undefined, false);
    const prompt = readFileSync(join(dir, "AGENTS.md"), "utf8");
    expect(prompt).toContain("use the `hyperframes` skill and read its `references/film.md`");
    expect(prompt).toContain("`references/types/launch.md`");
    expect(prompt).not.toContain("product-launch-video");
    expect(readFileSync(join(dir, "CLAUDE.md"), "utf8")).toBe(prompt);
  });

  it("preserves existing instructions and keeps captured page text as metadata", () => {
    dir = mkdtempSync(join(tmpdir(), "hf-agent-prompt-"));
    const agentsFile = join(dir, "AGENTS.md");
    const existing = "# Project notes\n\nSource: team notes\n";
    writeFileSync(agentsFile, existing);
    const page = {
      ...tokens,
      title: "Example page title",
      colors: ["#112233", "invalid"],
      fonts: [
        { family: "Example Sans", weights: [400], variable: false },
        { family: "Example\nFont label", weights: [], variable: false },
      ],
    };

    expect(generateAgentPrompt(dir, "https://example.com", page, undefined, false)).toEqual([
      "AGENTS.md",
    ]);
    expect(readFileSync(agentsFile, "utf8")).toBe(existing);
    const claudeFile = join(dir, "CLAUDE.md");
    const prompt = readFileSync(claudeFile, "utf8");
    expect(prompt).not.toContain("Example page title");
    expect(prompt).toContain("Example Sans (400)");
    expect(prompt).not.toContain("Font label");
    expect(prompt).not.toContain("invalid");
    generateAgentPrompt(
      dir,
      "https://another-example.com",
      { ...tokens, title: "New title" },
      undefined,
      false,
    );
    const refreshed = readFileSync(claudeFile, "utf8");
    expect(refreshed).toContain("Source: https://another-example.com");
    expect(refreshed).not.toContain("New title");
  });
});
