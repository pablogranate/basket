// A tab opened before a deploy asks for chunks and server actions the new
// build no longer has. Reloading picks up the new build; the guard stops a
// loop if the reload does not help.

const LAST_RELOAD_KEY = "portal:stale-deploy-reload";
const MIN_RELOAD_GAP_MS = 30_000;

export function isStaleDeployError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    error.name === "ChunkLoadError" ||
    error.name === "UnrecognizedActionError" ||
    /Failed to load chunk|Loading chunk [\w-]+ failed|Server Action "?[\w-]*"? was not found/.test(error.message)
  );
}

type ReloadDeps = {
  storage: Pick<Storage, "getItem" | "setItem">;
  reload: () => void;
  now: number;
};

export function reloadIfStaleDeploy(error: unknown, deps?: ReloadDeps): boolean {
  if (!isStaleDeployError(error)) {
    return false;
  }

  try {
    const { storage, reload, now } = deps ?? {
      storage: window.sessionStorage,
      reload: () => window.location.reload(),
      now: Date.now(),
    };
    const last = Number(storage.getItem(LAST_RELOAD_KEY) ?? 0);
    if (now - last < MIN_RELOAD_GAP_MS) {
      return false;
    }

    storage.setItem(LAST_RELOAD_KEY, String(now));
    reload();
    return true;
  } catch {
    return false;
  }
}
