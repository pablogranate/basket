import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getUserContext: vi.fn() }));

import { isMatchingApiKey } from "@/lib/api/with-api-key";

describe("isMatchingApiKey", () => {
  it("accepts the exact key", () => {
    expect(isMatchingApiKey("s3cret-key", "s3cret-key")).toBe(true);
  });

  it.each([
    ["a different key of the same length", "s3cret-kez"],
    ["a prefix", "s3cret"],
    ["a longer key", "s3cret-key-extra"],
    ["an empty key", ""],
  ])("rejects %s", (_name, provided) => {
    expect(isMatchingApiKey(provided, "s3cret-key")).toBe(false);
  });

  it("rejects everything when no key is configured", () => {
    expect(isMatchingApiKey("", "")).toBe(false);
    expect(isMatchingApiKey("anything", "")).toBe(false);
  });
});
