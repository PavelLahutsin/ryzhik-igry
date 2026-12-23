import { describe, expect, it } from "vitest";
import { addFind, gameFinds, normalizeFinds } from "./finds";
import type { PlatformStorage } from "./platform";

describe("finds", () => {
  it("keeps unique strings only", () => {
    expect(normalizeFinds(["a", 1, "a", null, "b"])).toEqual(["a", "b"]);
    expect(normalizeFinds("x")).toEqual([]);
  });
  it("adds once", () => {
    expect(addFind(["a"], "b")).toEqual({ list: ["a", "b"], isNew: true });
    expect(addFind(["a"], "a")).toEqual({ list: ["a"], isNew: false });
  });
});

/** A storage that answers slowly, so two concurrent calls really overlap. */
function slowStorage(): PlatformStorage & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
  return {
    data,
    async get<T>(key: string) {
      await tick();
      return (data.get(key) as T) ?? null;
    },
    async set<T>(key: string, value: T) {
      await tick();
      data.set(key, value);
    },
    async remove(key: string) {
      await tick();
      data.delete(key);
    },
  };
}

describe("gameFinds: concurrent adds (v17)", () => {
  it("two adds before the first read share one list and lose nothing", async () => {
    const storage = slowStorage();
    const finds = gameFinds("test-game", storage);
    const [first, second] = await Promise.all([finds.add("a"), finds.add("b")]);
    expect(first).toBe(true);
    expect(second).toBe(true);
    expect(await finds.load()).toEqual(["a", "b"]);
    expect(storage.data.get("test-game:found")).toEqual(["a", "b"]);
  });

  it("a repeat add after a concurrent one is not new and keeps the list", async () => {
    const storage = slowStorage();
    const finds = gameFinds("test-game", storage);
    await Promise.all([finds.add("a"), finds.add("b")]);
    expect(await finds.add("a")).toBe(false);
    expect(await finds.load()).toEqual(["a", "b"]);
  });
});
