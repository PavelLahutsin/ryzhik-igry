import { platform } from "./platform";
import type { PlatformStorage } from "./platform/types";

/**
 * «Находки»: a set of things a child has discovered in a free-play game
 * (surprises tapped, dishes tasted, pictures drawn). Stored under
 * "ryzhik-igry:<gameId>:found". Nothing is ever lost or locked by it.
 */
export function normalizeFinds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is string => typeof x === "string"))];
}

export function addFind(list: readonly string[], id: string): { list: string[]; isNew: boolean } {
  if (list.includes(id)) return { list: [...list], isNew: false };
  return { list: [...list, id], isNew: true };
}

export function gameFinds(gameId: string, storage: PlatformStorage = platform.storage) {
  const key = `${gameId}:found`;
  let cache: string[] | null = null;
  /** One shared first read: two concurrent adds must not fetch two diverging lists. */
  let loading: Promise<string[]> | null = null;
  const read = (): Promise<string[]> => {
    loading ??= storage.get<unknown>(key).then((value) => (cache = normalizeFinds(value)));
    return loading;
  };
  return {
    async load(): Promise<string[]> {
      cache = normalizeFinds(await storage.get<unknown>(key));
      return cache;
    },
    /** Returns true when the find is new. */
    async add(id: string): Promise<boolean> {
      // With the list already loaded this stays synchronous up to the write
      // (callers rely on the find being stored right after the tap). Only the
      // very first read awaits; afterwards `cache` is re-read so a concurrent
      // add that already updated it is never overwritten (progress.ts race).
      if (!cache) await read();
      const { list, isNew } = addFind(cache!, id);
      cache = list;
      if (isNew) await storage.set(key, list);
      return isNew;
    },
  };
}
