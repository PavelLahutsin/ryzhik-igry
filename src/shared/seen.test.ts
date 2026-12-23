/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { platform } from "./platform";
import { loadSeen, markSeen, resetSeen } from "./seen";

/**
 * v17: seen marks run through one write queue and one shared first read, so a
 * reset and a mark that overlap never interleave and two fast marks never
 * overwrite each other (the progress.ts race).
 */
const data = new Map<string, unknown>();
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
  data.clear();
  vi.spyOn(platform.storage, "get").mockImplementation(async (key: string) => {
    await tick();
    return (data.get(key) as never) ?? null;
  });
  vi.spyOn(platform.storage, "set").mockImplementation(async (key: string, value: unknown) => {
    await tick();
    data.set(key, value);
  });
  vi.spyOn(platform.storage, "remove").mockImplementation(async (key: string) => {
    await tick();
    data.delete(key);
  });
  await resetSeen();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("seen: concurrent marks and reset (v17)", () => {
  it("two marks started together both survive", async () => {
    await Promise.all([markSeen("howto", "a"), markSeen("howto", "b")]);
    expect((await loadSeen()).howto.sort()).toEqual(["a", "b"]);
    expect((data.get("seen") as { howto: string[] }).howto.sort()).toEqual(["a", "b"]);
  });

  it("a mark is idempotent and keeps both kinds apart", async () => {
    await markSeen("tips", "t1");
    await markSeen("tips", "t1");
    await markSeen("howto", "h1");
    expect(await loadSeen()).toEqual({ howto: ["h1"], tips: ["t1"] });
  });

  it("reset between two marks wins in order: only the last mark remains", async () => {
    const m1 = markSeen("howto", "a");
    const r = resetSeen();
    const m2 = markSeen("howto", "b");
    await Promise.all([m1, r, m2]);
    expect(await loadSeen()).toEqual({ howto: ["b"], tips: [] });
    expect(data.get("seen")).toEqual({ howto: ["b"], tips: [] });
  });

  it("concurrent loads share one cache object", async () => {
    await resetSeen();
    const [a, b] = await Promise.all([loadSeen(), loadSeen()]);
    expect(a).toBe(b);
  });
});