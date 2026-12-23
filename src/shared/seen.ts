import { platform } from "./platform";

/**
 * What the child has already been shown: «Как играть» cards per game and
 * one-time «Новое!» tips. One small record under "ryzhik-igry:seen";
 * «Родителям → Показать подсказки снова» clears it.
 */
export type Seen = { howto: string[]; tips: string[] };
const KEY = "seen";
let cache: Seen | null = null;
/** One shared init: two concurrent loads must not build two diverging caches. */
let loading: Promise<Seen> | null = null;
/** Writes run one after another (like progress.ts), so a reset and a mark never interleave. */
let queue: Promise<unknown> = Promise.resolve();

export function normalizeSeen(value: unknown): Seen {
  const v = (value ?? {}) as Partial<Seen>;
  const list = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
  return { howto: list(v.howto), tips: list(v.tips) };
}

export async function loadSeen(): Promise<Seen> {
  if (cache) return cache;
  loading ??= platform.storage.get(KEY).then((value) => (cache = normalizeSeen(value)));
  return loading;
}

export function markSeen(kind: keyof Seen, id: string): Promise<void> {
  const job = queue.then(async () => {
    const s = await loadSeen();
    if (s[kind].includes(id)) return;
    s[kind].push(id);
    await platform.storage.set(KEY, s);
  });
  queue = job.catch(() => undefined);
  return job;
}

export function resetSeen(): Promise<void> {
  const job = queue.then(async () => {
    cache = { howto: [], tips: [] };
    loading = null;
    await platform.storage.remove(KEY);
  });
  queue = job.catch(() => undefined);
  return job;
}
