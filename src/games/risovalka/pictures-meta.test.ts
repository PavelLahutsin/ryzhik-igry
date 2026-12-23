import { describe, expect, it } from "vitest";
import { curriculum, levels, pictures, worlds } from "./pictures";
import { loadAllPictures } from "./load";
import p01 from "./packs/p01";
import p02 from "./packs/p02";
import p03 from "./packs/p03";
import p04 from "./packs/p04";
import p05 from "./packs/p05";
import p06 from "./packs/p06";
import p07 from "./packs/p07";
import p08 from "./packs/p08";
import p09 from "./packs/p09";
import p10 from "./packs/p10";
import p11 from "./packs/p11";
import p12 from "./packs/p12";
import p13 from "./packs/p13";
import p14 from "./packs/p14";
import p15 from "./packs/p15";

const packs = [p01, p02, p03, p04, p05, p06, p07, p08, p09, p10, p11, p12, p13, p14, p15];

describe("lightweight metadata", () => {
  it("carries no drawing data, only a positive integer strokeCount", () => {
    for (const p of pictures) {
      expect("strokes" in p, p.id).toBe(false);
      expect("fill" in p, p.id).toBe(false);
      expect(Number.isInteger(p.strokeCount), p.id).toBe(true);
      expect(p.strokeCount, p.id).toBeGreaterThan(0);
    }
  });

  it("has unique ids r1…r172 in order, each in a known world", () => {
    expect(pictures).toHaveLength(172);
    expect(new Set(pictures.map((p) => p.id)).size).toBe(172);
    expect(pictures.map((p) => p.id)).toEqual(Array.from({ length: 172 }, (_, i) => `r${i + 1}`));
    const worldIds = new Set(worlds.map((w) => w.id));
    for (const p of pictures) expect(worldIds.has(p.world!), p.id).toBe(true);
  });

  it("every metadata entry has exactly one pack entry and vice versa", () => {
    const seen = new Map<string, number>();
    packs.forEach((pack, i) => {
      for (const id of Object.keys(pack)) {
        expect(seen.has(id), `${id} is in two packs`).toBe(false);
        seen.set(id, i);
      }
    });
    expect([...seen.keys()].sort()).toEqual(pictures.map((p) => p.id).sort());
    // Pack n holds exactly its 12-id slice (the last one is shorter).
    packs.forEach((pack, i) => {
      const from = i * 12 + 1;
      const to = Math.min(172, from + 11);
      const expected = Array.from({ length: to - from + 1 }, (_, k) => `r${from + k}`);
      expect(Object.keys(pack), `pack ${i + 1}`).toEqual(expected);
    });
  });

  it("strokeCount equals the real strokes.length of every loaded picture", async () => {
    const all = await loadAllPictures();
    expect(all).toHaveLength(pictures.length);
    for (const meta of pictures) {
      const full = all.find((p) => p.id === meta.id)!;
      expect(full.strokes.length, meta.id).toBe(meta.strokeCount);
    }
  });
});

describe("curriculum order without loading packs", () => {
  it("contains every level exactly once, world by world in the documented order", () => {
    expect(curriculum).toHaveLength(172);
    expect(new Set(curriculum.map((p) => p.id)).size).toBe(172);
    expect(new Set(curriculum)).toEqual(new Set(levels));
    expect([...new Set(curriculum.map((p) => p.world))]).toEqual(worlds.map((w) => w.id));
  });

  it("sorts by strokeCount inside each world (equal counts keep authored order), except «Длинные дорожки»", () => {
    for (const { id } of worlds) {
      const authored = levels.filter((p) => p.world === id);
      const group = curriculum.filter((p) => p.world === id);
      expect(group.length, id).toBe(authored.length);
      if (id === "paths") {
        // The long paths keep their authored sequence, whatever the counts.
        expect(group.map((p) => p.id)).toEqual(authored.map((p) => p.id));
        continue;
      }
      const expected = authored
        .map((p, i) => ({ p, i }))
        .sort((a, b) => a.p.strokeCount - b.p.strokeCount || a.i - b.i)
        .map((x) => x.p.id);
      expect(group.map((p) => p.id), id).toEqual(expected);
      const counts = group.map((p) => p.strokeCount);
      expect(counts, id).toEqual([...counts].sort((a, b) => a - b));
    }
  });
});
