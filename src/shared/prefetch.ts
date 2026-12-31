import { loadPlayed } from "./played";

/**
 * Background download of game files. It waits until the home screen is idle,
 * stays off on a slow or metered connection, and yields as soon as a game opens.
 */

export type ConnectionHint = {
  saveData?: boolean;
  effectiveType?: string;
};

const SLOW = new Set(["slow-2g", "2g", "3g"]);

/** False when the parent asked to save data or the network is 3g or slower. */
export function prefetchAllowed(connection: ConnectionHint | null | undefined): boolean {
  if (!connection) return true;
  if (connection.saveData) return false;
  if (connection.effectiveType && SLOW.has(connection.effectiveType)) return false;
  return true;
}

export function readConnection(): ConnectionHint | null {
  const nav = navigator as Navigator & { connection?: ConnectionHint };
  return nav.connection ?? null;
}

let idleId = 0;
let timer = 0;

function post(message: unknown): void {
  const worker = navigator.serviceWorker?.controller;
  worker?.postMessage(message);
}

/** Stop the queue. Already cached files stay, so the next visit continues. */
export function pausePrefetch(): void {
  if (idleId && typeof cancelIdleCallback === "function") cancelIdleCallback(idleId);
  idleId = 0;
  if (timer) window.clearTimeout(timer);
  timer = 0;
  try {
    post({ type: "warm-pause" });
  } catch {
    /* Prefetch must never break the menu. */
  }
}

/**
 * After the home screen is on screen, wait for idle and then ask the worker
 * to fetch missing game files in small batches. Opened games go first.
 */
export function schedulePrefetch(connection: ConnectionHint | null = readConnection()): void {
  pausePrefetch();
  if (!prefetchAllowed(connection)) return;
  const start = (): void => {
    idleId = 0;
    timer = 0;
    void loadPlayed()
      .then((played) => {
        if (!prefetchAllowed(readConnection())) return;
        const opened = [...played.recent, ...played.opened.filter((id) => !played.recent.includes(id))];
        post({ type: "warm", opened });
      })
      .catch(() => undefined);
  };
  if (typeof requestIdleCallback === "function") idleId = requestIdleCallback(start, { timeout: 4000 });
  else timer = window.setTimeout(start, 1200);
}
