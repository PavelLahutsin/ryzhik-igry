import { describe, expect, it } from "vitest";
import { createRng, shuffle } from "../../shared/rng";
import { CHARACTER_NAMES } from "../../shared/assets";
import { levels, roundsOf, specOf, thing } from "./levels";
// thing() reads the art registry; the full picture set fills it (the game
// itself loads only the packs a level needs, see shape-loader.ts).
import "./shapes";
import { TENI_V23, TENI_V23_AFTER } from "./levels-v23";
import { difficulty, hintTarget, judge, mainMechanic, NEW_IN, noteFor, roundFeatures, rowsOf, shadowsWord } from "./logic";

const HIDES = new Set(["bush", "cloud", "box", "fir"]);

describe("teni v23 wiring", () => {
  it("every v23 level is inserted once, right after its anchor", () => {
    const ids = levels.map((l) => l.id);
    for (const l of TENI_V23) {
      expect(ids.filter((id) => id === l.id), l.id).toHaveLength(1);
      const anchor = TENI_V23_AFTER[l.id]!;
      expect(ids, `${l.id} anchor`).toContain(anchor);
      expect(ids[ids.indexOf(anchor) + 1], l.id).toBe(l.id);
    }
  });
});

describe("teni every round is solvable in any order", () => {
  it("seeded shuffles: each picture finds its own shadow, extras and decoys never fit", () => {
    for (const level of levels) {
      for (const round of roundsOf(level)) {
        const items = round.items.map((s) => specOf(s).id);
        const board = [...items, ...(round.decoys ?? []).map((s) => specOf(s).id)];
        const extras = (round.extra ?? []).map((s) => specOf(s).id);
        for (let seed = 1; seed <= 6; seed++) {
          const filled = new Set<string>();
          for (const id of shuffle(items, createRng(seed))) {
            // Mid-solve: an extra picture matches no open shadow.
            for (const x of extras) for (const sh of board) if (!filled.has(sh)) expect(judge(x, sh, filled), `${level.id} ${x}`).toBe("wrong");
            expect(judge(id, id, filled), `${level.id} ${id}`).toBe("placed");
            filled.add(id);
          }
          // Once every picture is home, its shadow takes nothing more.
          for (const id of items) expect(judge(id, id, filled), `${level.id} ${id}`).toBe("none");
          for (const x of extras) expect(judge(x, null, filled)).toBe("none");
        }
      }
    }
  });
});

describe("teni specs are well-formed", () => {
  it("hide is a known cover, turn is a sane angle, ids resolve to art", () => {
    for (const level of levels) {
      for (const round of roundsOf(level)) {
        for (const spec of [...round.items, ...(round.decoys ?? []), ...(round.extra ?? [])]) {
          const s = specOf(spec);
          if (s.hide !== null) expect(HIDES.has(s.hide), `${level.id} ${s.id}`).toBe(true);
          expect(Number.isFinite(s.turn), `${level.id} ${s.id}`).toBe(true);
          expect(Math.abs(s.turn), `${level.id} ${s.id}`).toBeLessThanOrEqual(180);
          expect(() => thing(s.id), `${level.id} ${s.id}`).not.toThrow();
        }
      }
    }
  });

  it("every character picture has a name, small copies are marked", () => {
    const used = new Set(levels.flatMap((l) => roundsOf(l).flatMap((r) => [...r.items, ...(r.decoys ?? []), ...(r.extra ?? [])].map((s) => specOf(s).id))));
    for (const id of used) {
      const t = thing(id);
      const base = id.replace(/@s$/, "");
      expect(t.name.length, id).toBeGreaterThan(2);
      if (base.startsWith("char:")) expect(CHARACTER_NAMES[base.slice(5)], id).toBeTruthy();
      if (id.endsWith("@s")) {
        expect(t.small, id).toBe(true);
        expect(t.name, id).toContain("(поменьше)");
        expect(() => thing(id.slice(0, -2)), id).not.toThrow();
      } else expect(t.small, id).toBe(false);
    }
  });
});

describe("teni helpers over their whole domain", () => {
  it("rowsOf lays out 1…8 in at most two rows of at most four", () => {
    for (let n = 1; n <= 8; n++) {
      const rows = rowsOf(n);
      expect(rows.reduce((a, b) => a + b, 0), String(n)).toBe(n);
      expect(rows.length, String(n)).toBeLessThanOrEqual(2);
      for (const r of rows) expect(r, String(n)).toBeLessThanOrEqual(4);
    }
  });

  it("shadowsWord counts 100…114 in Russian", () => {
    expect([100, 101, 102, 105, 111, 112, 114].map(shadowsWord)).toEqual(["100 теней", "101 тень", "102 тени", "105 теней", "111 теней", "112 теней", "114 теней"]);
  });

  it("difficulty is positive and the note names a real mechanic first", () => {
    for (const level of levels) {
      expect(difficulty(level), level.id).toBeGreaterThan(0);
      for (const round of roundsOf(level)) {
        expect(noteFor(round).length, level.id).toBeGreaterThan(0);
        const fresh = NEW_IN[level.world ?? ""];
        const main = mainMechanic(round, fresh);
        const f = roundFeatures(round);
        const present: Record<string, boolean> = { extras: f.extras > 0, hidden: f.hidden > 0, turned: f.turned > 0, small: f.small > 0, twins: f.twins >= 2 };
        if (main) expect(present[main], `${level.id} ${main}`).toBe(true);
        if (main === fresh) expect(present[fresh!], level.id).toBe(true);
      }
    }
  });

  it("hintTarget skips filled pictures and returns null when done", () => {
    expect(hintTarget(["a", "b", "c"], new Set(["a", "b"]))).toBe("c");
    expect(hintTarget(["a", "b"], new Set(["a", "b"]))).toBeNull();
    expect(hintTarget([], new Set())).toBeNull();
  });

  it("tray pictures stay at least 56px and show a focus ring", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./play.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.tn-item \{[\s\S]*max\(56px/);
    expect(css).toContain(".tn-item:focus-visible");
    expect(css).toMatch(/\.tn-note \{[\s\S]*?background: var\(--surface\)/);
  });
});
