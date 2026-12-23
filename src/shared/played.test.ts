import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { platform } from "./platform";
import { loadPlayed, markOpened, normalizePlayed, pickToday, pushRecent, resetPlayed } from "./played";

describe("played (v13)", () => {
  it("recent: newest first, no repeats, at most 4", () => {
    let r: string[] = [];
    for (const id of ["a", "b", "a", "c", "d", "e"]) r = pushRecent(r, id);
    expect(r).toEqual(["e", "d", "c", "a"]);
  });
  it("normalizes junk", () => {
    expect(normalizePlayed({ recent: ["a", 1, "b"], opened: "x" })).toEqual({ recent: ["a", "b"], opened: [] });
    expect(normalizePlayed(null)).toEqual({ recent: [], opened: [] });
  });
  it("today: an unfinished game that is not the last one played, the same all day", () => {
    const games = [
      { id: "a", got: 3, max: 9 },
      { id: "b", got: 0, max: 9 },
      { id: "c", got: 9, max: 9 },
      { id: "d", got: 1, max: 9 },
    ];
    const played = { recent: ["a"], opened: ["a", "c", "d"] };
    expect(pickToday(games, played, 5)).toEqual({ id: "d", why: "continue" });
    expect(pickToday(games, played, 5)).toEqual(pickToday(games, played, 5));
    expect(pickToday(games.slice(1, 3), { recent: [], opened: ["c"] }, 0)).toEqual({ id: "b", why: "new" });
    expect(pickToday([{ id: "c", got: 9, max: 9 }], { recent: [], opened: ["c"] }, 0)).toBeNull();
  });
});

/**
 * v17: opens run through one write queue, so two fast opens never overwrite
 * each other and a reset between them wins in order.
 */
const data = new Map<string, unknown>();
const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

describe("played: concurrent opens (v17)", () => {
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
    await resetPlayed();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("two opens started together keep both games and the recent order", async () => {
    const [first, second] = await Promise.all([markOpened("a"), markOpened("b")]);
    expect(first).toBe(true);
    expect(second).toBe(true);
    const p = await loadPlayed();
    expect(p.opened.sort()).toEqual(["a", "b"]);
    expect(p.recent).toEqual(["b", "a"]);
    expect((data.get("played") as { opened: string[] }).opened.sort()).toEqual(["a", "b"]);
  });

  it("opening the same game twice is first only once", async () => {
    expect(await markOpened("a")).toBe(true);
    expect(await markOpened("a")).toBe(false);
    expect((await loadPlayed()).opened).toEqual(["a"]);
  });

  it("reset between two opens wins in order: only the last open remains", async () => {
    const m1 = markOpened("a");
    const r = resetPlayed();
    const m2 = markOpened("b");
    await Promise.all([m1, r, m2]);
    expect(await loadPlayed()).toEqual({ recent: ["b"], opened: ["b"] });
    expect(data.get("played")).toEqual({ recent: ["b"], opened: ["b"] });
  });
});
