/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { createRng } from "../../shared/rng";
import { VOICE_LINES } from "../../shared/voice-lines";
import { COUNT_LEVELS, MORE_LEVELS } from "./levels";
import { countRounds, countVoice, moreRounds, pileScale, spotsFor } from "./logic";
import { numberButtonSvg } from "./play";
import { countArt } from "./things";

describe("skolko compare rounds are correct for every pair", () => {
  it("«more» points at the bigger pile, «less» at the smaller, never a tie", () => {
    for (const l of MORE_LEVELS) {
      const rounds = moreRounds(l);
      expect(rounds.length, l.id).toBe(l.pairs.length);
      rounds.forEach((r, i) => {
        const [a, b] = l.pairs[i]!;
        expect(r.left, l.id).toBe(a);
        expect(r.right, l.id).toBe(b);
        expect(a, `${l.id} pair ${i}`).not.toBe(b);
        const bigger = a > b ? "left" : "right";
        expect(r.answer, `${l.id} pair ${i}`).toBe(l.want === "more" ? bigger : bigger === "left" ? "right" : "left");
      });
    }
  });

  it("bigFew makes the smaller pile look bigger (don't trust the eye)", () => {
    for (const l of MORE_LEVELS) {
      for (const r of moreRounds(l)) {
        const smaller = r.left < r.right ? "left" : "right";
        const bigger = smaller === "left" ? "right" : "left";
        if (l.bigFew) {
          expect(pileScale(l, r, smaller), l.id).toBeGreaterThan(1);
          expect(pileScale(l, r, bigger), l.id).toBeLessThan(1);
        } else {
          expect(pileScale(l, r, "left"), l.id).toBe(1);
          expect(pileScale(l, r, "right"), l.id).toBe(1);
        }
      }
    }
  });
});

describe("skolko count rounds over many seeds and edge randoms", () => {
  const rngs: Array<[string, () => number]> = [
    ["zero", () => 0],
    ["almost-one", () => 0.9999999],
    ...Array.from({ length: 40 }, (_, i): [string, () => number] => [`seed${i + 1}`, createRng(i + 1)]),
  ];
  it("options are unique, sorted, contain the answer once; things and spots match n", () => {
    for (const l of COUNT_LEVELS) {
      for (const [name, r] of rngs) {
        const rounds = countRounds(l, r);
        expect(rounds.length, `${l.id} ${name}`).toBe(l.rounds);
        rounds.forEach((round, i) => {
          const tag = `${l.id} ${name} round ${i}`;
          expect(round.n, tag).toBeGreaterThanOrEqual(l.min);
          expect(round.n, tag).toBeLessThanOrEqual(l.max);
          expect(round.things.length, tag).toBe(round.n);
          expect(round.spots.length, tag).toBe(round.n);
          expect(round.options.length, tag).toBe(l.options);
          expect(new Set(round.options).size, tag).toBe(l.options);
          expect([...round.options].sort((a, b) => a - b), tag).toEqual(round.options);
          expect(round.options.filter((v) => v === round.n), tag).toHaveLength(1);
          expect(round.options[round.answer], tag).toBe(round.n);
          for (const t of round.things) expect(countArt(t).svg, `${tag} ${t}`).toMatch(/^<(svg|img)/);
          for (const [x, y] of round.spots) {
            expect(x, tag).toBeGreaterThanOrEqual(0);
            expect(x, tag).toBeLessThanOrEqual(100);
            expect(y, tag).toBeGreaterThanOrEqual(0);
            expect(y, tag).toBeLessThanOrEqual(100);
          }
          if (i > 0 && l.max > l.min) expect(round.n, tag).not.toBe(rounds[i - 1]!.n);
        });
      }
    }
  });

  it("scatter never overlaps for any n and many seeds", () => {
    for (let n = 1; n <= 10; n++) {
      for (let seed = 1; seed <= 20; seed++) {
        const pts = spotsFor("scatter", n, createRng(seed * 7 + n));
        expect(pts.length, `${n}/${seed}`).toBe(n);
        for (let i = 0; i < n; i++)
          for (let j = i + 1; j < n; j++) expect(Math.hypot(pts[i]![0] - pts[j]![0], pts[i]![1] - pts[j]![1]), `${n}/${seed}`).toBeGreaterThan(9);
      }
    }
  });
});

describe("skolko answer buttons and voice", () => {
  it("numberButtonSvg draws exactly n dots and the digit n", () => {
    for (let n = 1; n <= 10; n++) {
      const svg = numberButtonSvg(n);
      const dots = (svg.match(/<circle /g) ?? []).length;
      expect(dots, String(n)).toBe(n);
      expect(svg, String(n)).toContain(`>${n}</text>`);
      expect(svg).toContain('viewBox="0 0 100 100"');
      expect(svg).not.toMatch(/NaN|undefined/);
      if (n > 5) {
        expect(svg).toContain('cy="76"');
        expect(svg).toContain('cy="90"');
      }
    }
  });

  it("countVoice covers 1…10 with recorded lines and is silent outside", () => {
    for (let n = 1; n <= 10; n++) expect(VOICE_LINES[countVoice(n)!], String(n)).toBeTruthy();
    expect(countVoice(0)).toBeUndefined();
    expect(countVoice(11)).toBeUndefined();
    expect(countVoice(7)).toBe("v161");
    expect(countVoice(10)).toBe("v164");
  });
});
