import { describe, expect, it } from "vitest";
import { levels } from "./levels";
import { LEVEL_META, worlds } from "./meta";
import { toPlace } from "./logic";

/** The picker reads meta.ts while play reads the lazy worlds: they must agree. */
describe("stroyka level meta", () => {
  it("lists the same levels in the same order as the assembled payloads", () => {
    expect(LEVEL_META.map((m) => m.id)).toEqual(levels.map((l) => l.id));
    expect(LEVEL_META.length).toBe(levels.length);
  });

  it("matches title, world, board size and block count of every level", () => {
    for (let i = 0; i < levels.length; i++) {
      const l = levels[i]!;
      const m = LEVEL_META[i]!;
      expect(m.title, l.id).toBe(l.title);
      expect(m.world, l.id).toBe(l.world);
      expect(m.cols, l.id).toBe(l.cols);
      expect(m.rows, l.id).toBe(l.rows);
      expect(m.n, l.id).toBe(toPlace(l.pieces));
    }
  });

  it("knows every world the levels use", () => {
    for (const l of levels) expect(worlds.map((w) => w.id)).toContain(l.world);
  });
});
