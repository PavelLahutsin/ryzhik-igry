import { describe, expect, it } from "vitest";
import { levels } from "./levels";
import { LEVEL_META, worlds, WORLD_ORDER } from "./meta";

/** The picker reads meta.ts while play reads the lazy worlds: they must agree. */
describe("tochki level meta", () => {
  it("lists the same levels in the same order as the assembled payloads", () => {
    expect(LEVEL_META.map((m) => m.id)).toEqual(levels.map((l) => l.id));
    expect(LEVEL_META.length).toBe(levels.length);
  });

  it("matches title, world, counting rule, colour and dot count of every level", () => {
    for (let i = 0; i < levels.length; i++) {
      const l = levels[i]!;
      const m = LEVEL_META[i]!;
      expect(m.title, l.id).toBe(l.title);
      expect(m.world, l.id).toBe(l.world);
      expect(m.count, l.id).toEqual(l.count);
      expect(m.color, l.id).toBe(l.color);
      expect(m.n, l.id).toBe(l.dots.length);
    }
  });

  it("knows every world the levels use, in play order", () => {
    expect(WORLD_ORDER).toEqual(worlds.map((w) => w.id));
    for (const l of levels) expect(WORLD_ORDER).toContain(l.world);
  });
});
