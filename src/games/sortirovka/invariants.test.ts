import { describe, expect, it } from "vitest";
import { createRng, shuffle } from "../../shared/rng";
import { EATS, FOODS, eaterOf, FEED_LEVELS } from "../zveri/feed-data";
import { ALL_AFTER, isFeed, levels as allLevels, WORLD_ORDER } from "./all";
import { itemCount, levels, objOf, sizeOf } from "./levels";
import { judge, targetFor } from "./logic";
import { thingArt } from "./things";

const HEX = /^#[0-9a-f]{6}$/i;

describe("sortirovka baskets are well-formed", () => {
  it("colours are hex, names are unique and non-empty, labels resolve to art", () => {
    for (const l of levels) {
      const names = l.baskets.map((b) => b.name);
      expect(new Set(names).size, l.id).toBe(names.length);
      for (const b of l.baskets) {
        expect(b.color, `${l.id} ${b.id}`).toMatch(HEX);
        expect(b.name.length, `${l.id} ${b.id}`).toBeGreaterThan(0);
        const label = b.label;
        if (label !== undefined) expect(() => thingArt(label), `${l.id} ${b.id}`).not.toThrow();
        // A size basket shows its size on a picture label or on the colour swatch.
        if (b.size) expect(b.label !== undefined || b.sorts !== undefined, `${l.id} ${b.id}`).toBe(true);
        if (b.need !== undefined) {
          expect(Number.isInteger(b.need), `${l.id} ${b.id}`).toBe(true);
          expect(b.need, `${l.id} ${b.id}`).toBeGreaterThanOrEqual(1);
          expect(b.items.length, `${l.id} ${b.id}`).toBe(b.need);
        }
      }
    }
  });

  it("«two features» baskets really ask for two features at once", () => {
    for (const l of levels.filter((x) => x.world === "cross")) {
      for (const b of l.baskets) {
        const two = (b.sorts !== undefined && b.size !== undefined) || (b.label !== undefined && b.size !== undefined);
        expect(two, `${l.id} ${b.id}`).toBe(true);
        for (const id of b.items) {
          expect(sizeOf(id), `${l.id} ${id}`).toBe(b.size);
          if (b.sorts) expect(thingArt(objOf(id)).name, id).toBeTruthy();
        }
      }
    }
  });

  it("a seeded shuffled table still sorts fully (judge + targetFor)", () => {
    for (const l of levels) {
      for (let seed = 1; seed <= 6; seed++) {
        const order = shuffle(l.baskets.flatMap((b) => b.items as string[]), createRng(seed));
        const fills = new Map<string, number>();
        for (const id of order) {
          const t = targetFor(l, id, fills)!;
          expect(t, `${l.id} ${id}`).toBeTruthy();
          expect(judge(l, id, t, fills.get(t) ?? 0), `${l.id} ${id} seed ${seed}`).toBe("placed");
          fills.set(t, (fills.get(t) ?? 0) + 1);
        }
        for (const b of l.baskets) if (b.need !== undefined) expect(fills.get(b.id), `${l.id} ${b.id}`).toBe(b.need);
        expect([...fills.values()].reduce((a, b) => a + b, 0), l.id).toBe(itemCount(l));
      }
    }
  });
});

describe("sortirovka feed levels (Кто что ест?)", () => {
  it("every treat feeds exactly one animal, spares feed nobody, all ids exist", () => {
    for (const l of FEED_LEVELS) {
      expect(new Set(l.foods).size, l.id).toBe(l.foods.length);
      expect(l.foods.length, l.id).toBe(l.animals.length);
      for (const a of l.animals) expect(EATS[a], `${l.id} ${a}`).toBeTruthy();
      for (const f of [...l.foods, ...l.extra]) expect(FOODS[f], `${l.id} ${f}`).toBeTruthy();
      for (const f of l.foods) {
        const eaters = l.animals.filter((a) => EATS[a]?.includes(f));
        expect(eaters.length, `${l.id} ${f}`).toBe(1);
        expect(eaterOf(l, f), `${l.id} ${f}`).toBe(eaters[0]);
      }
      for (const f of l.extra) expect(eaterOf(l, f), `${l.id} extra ${f}`).toBeNull();
    }
  });

  it("the combined list keeps sort and feed levels apart and the world order opens them", () => {
    expect(allLevels.length).toBe(levels.length + FEED_LEVELS.length);
    expect(allLevels.filter(isFeed).length).toBe(FEED_LEVELS.length);
    expect(allLevels.filter((l) => !isFeed(l)).length).toBe(levels.length);
    for (const w of ["feed1", "feed2", "feed3"]) expect(WORLD_ORDER).toContain(w);
    const ids = new Set(allLevels.map((l) => l.id));
    for (const target of Object.values(ALL_AFTER)) expect(ids.has(target), target).toBe(true);
    // The first feed level opens after the last colour level.
    const lastColor = levels.filter((l) => l.world === "colors").at(-1)!;
    expect(ALL_AFTER[FEED_LEVELS[0]!.id]).toBe(lastColor.id);
  });
});
