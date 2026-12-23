import { describe, expect, it } from "vitest";
import { SCHITAEM } from "./schitaem";

/**
 * «Считаем» k1…k10: each group is a set of clean SVG path strings. The k8
 * stroke used to be built by a no-op `.replace` chain; it is now the literal
 * path. Guard that every stroke is a plain path (no leftover `.replace`/stray
 * text) so a corrupted stroke can never slip into the tracing outline.
 */
describe("schitaem counting groups", () => {
  it("has k1…k10 in order, each with a count, strokes and a fill", () => {
    expect(SCHITAEM.map((g) => g.id)).toEqual(["k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8", "k9", "k10"]);
    SCHITAEM.forEach((g, i) => {
      expect(g.world).toBe("schitaem");
      expect(g.count).toBe(i + 1);
      expect(g.strokes.length).toBeGreaterThan(0);
      expect(g.fill.length).toBeGreaterThan(0);
    });
  });

  it("every stroke is a plain path string, with no leftover replace or stray text", () => {
    for (const g of SCHITAEM) {
      for (const s of g.strokes) {
        expect(typeof s, g.id).toBe("string");
        expect(s.trimStart(), g.id).toMatch(/^M\s/);
        expect(s, g.id).not.toContain("łącz");
        expect(s, g.id).not.toContain(".replace");
        expect(s, g.id).toMatch(/^[MmCcLlHhVvQqZz0-9\s.,-]+$/);
      }
    }
  });

  it("k8's first stroke is the intended ball outline", () => {
    const k8 = SCHITAEM.find((g) => g.id === "k8")!;
    expect(k8.strokes[0]).toBe("M 39 15 C 71 15 71 63 39 63 C 10 63 10 15 39 15");
  });
});
