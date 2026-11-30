import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";
import { createPrivateKey, X509Certificate } from "node:crypto";
import { createCaptureTlsFixture } from "./captureTls.js";

it("does not track the capture TLS private key or paired certificate", () => {
  const tracked = execFileSync(
    "git",
    [
      "ls-files",
      "--",
      "packages/cli/src/capture/fixtures/capture-fixture-key.pem",
      "packages/cli/src/capture/fixtures/capture-fixture-certificate.pem",
    ],
    { encoding: "utf8", cwd: new URL("../../../../../", import.meta.url) },
  );
  expect(tracked.trim()).toBe("");
});

it("generates a fresh matching TLS pair in memory", async () => {
  const first = await createCaptureTlsFixture();
  const second = await createCaptureTlsFixture();
  expect(first.key === second.key).toBe(false);
  const certificate = new X509Certificate(first.cert);
  expect(certificate.checkPrivateKey(createPrivateKey(first.key))).toBe(true);
  expect(certificate.checkHost("assets.capture-fixture.com")).toBe("assets.capture-fixture.com");
});
