import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { runDestroy } from "./destroy.js";
import { deleteEcrRepository, samDelete } from "./sam.js";
import { deleteStackOutputs, requireStack } from "./state.js";

vi.mock("./repoRoot.js", () => ({ repoRoot: () => undefined }));
vi.mock("./sam.js", () => ({ samDelete: vi.fn(), deleteEcrRepository: vi.fn() }));
vi.mock("./state.js", () => ({ requireStack: vi.fn(), deleteStackOutputs: vi.fn() }));

const stack = {
  stackName: "Example",
  region: "us-east-1",
  bucketName: "example-bucket",
  stateMachineArn: "example-state-machine",
  functionName: "example-function",
  lambdaMemoryMb: 10240,
  videoRepository: "example-video",
  deployedAt: "2026-11-29T00:00:00Z",
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.mocked(requireStack).mockReturnValue(stack);
});

afterEach(() => vi.restoreAllMocks());

it("rejects a mismatched repository before deleting cloud resources or local state", async () => {
  vi.mocked(requireStack).mockReturnValue({ ...stack, videoRepository: "another-stack-video" });
  await expect(runDestroy({ stackName: stack.stackName })).rejects.toThrow(/video repository/i);
  expect(samDelete).not.toHaveBeenCalled();
  expect(deleteEcrRepository).not.toHaveBeenCalled();
  expect(deleteStackOutputs).not.toHaveBeenCalled();
});

it("deletes the matching repository and cleans the packaged CLI's temporary working directory", async () => {
  let workingDir = "";
  vi.mocked(samDelete).mockImplementation(({ samDir }) => {
    workingDir = samDir;
    expect(dirname(workingDir)).toBe(tmpdir());
    expect(basename(workingDir)).toMatch(/^hf-sam-/);
    expect(existsSync(workingDir)).toBe(true);
  });
  await runDestroy({ stackName: stack.stackName, awsProfile: "test-profile" });
  expect(existsSync(workingDir)).toBe(false);
  expect(deleteEcrRepository).toHaveBeenCalledExactlyOnceWith({
    repositoryName: "example-video",
    region: stack.region,
    awsProfile: "test-profile",
  });
  expect(deleteStackOutputs).toHaveBeenCalledExactlyOnceWith(stack.stackName);
});

it("retains saved state and cleans temporary files when SAM fails", async () => {
  let workingDir = "";
  vi.mocked(samDelete).mockImplementation(({ samDir }) => {
    workingDir = samDir;
    throw new Error("SAM failed");
  });
  await expect(runDestroy({ stackName: stack.stackName })).rejects.toThrow("SAM failed");
  expect(existsSync(workingDir)).toBe(false);
  expect(deleteEcrRepository).not.toHaveBeenCalled();
  expect(deleteStackOutputs).not.toHaveBeenCalled();
});
