import { describe, expect, it, vi } from "vitest";

import { isStaleDeployError, reloadIfStaleDeploy } from "@/lib/stale-deploy";

function named(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

describe("isStaleDeployError", () => {
  it("recognizes a missing chunk and an unknown server action", () => {
    expect(isStaleDeployError(named("ChunkLoadError", "Failed to load chunk /_next/static/chunks/072a.js"))).toBe(true);
    expect(isStaleDeployError(named("UnrecognizedActionError", 'Server Action "7f3a" was not found on the server.'))).toBe(true);
    expect(isStaleDeployError(new Error("Loading chunk 590726 failed."))).toBe(true);
  });

  it("leaves every other error alone", () => {
    expect(isStaleDeployError(new TypeError("Cannot read properties of undefined (reading 'id')"))).toBe(false);
    expect(isStaleDeployError("Failed to load chunk")).toBe(false);
  });
});

describe("reloadIfStaleDeploy", () => {
  it("reloads once, then not again within 30 seconds", () => {
    const storage = memoryStorage();
    const reload = vi.fn();
    const stale = named("ChunkLoadError", "Failed to load chunk x.js");

    expect(reloadIfStaleDeploy(stale, { storage, reload, now: 1_000_000 })).toBe(true);
    expect(reloadIfStaleDeploy(stale, { storage, reload, now: 1_010_000 })).toBe(false);
    expect(reloadIfStaleDeploy(stale, { storage, reload, now: 1_031_000 })).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("never reloads for an ordinary error", () => {
    const reload = vi.fn();
    expect(reloadIfStaleDeploy(new Error("boom"), { storage: memoryStorage(), reload, now: 0 })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
