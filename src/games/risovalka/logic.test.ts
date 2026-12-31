import { describe, expect, it } from "vitest";
import { advance, countedSlips, numberWord, offTrack, resample, splitSubpaths, starsFor, strokeDone } from "./logic";
import { levels as letters } from "../bukvy/letters";
import { curriculum as metaCurriculum, worlds } from "./pictures";
import { loadAllPictures, loadPicture } from "./load";
import { levelOpen } from "../../shared/progress";

// The drawing data lives in lazy packs now; these checks load every pack and
// keep testing the real geometry of every picture.
const levels = await loadAllPictures();
const curriculum = await Promise.all(metaCurriculum.map((p) => loadPicture(p.id)));

const line = resample([
  { x: 0, y: 0 },
  { x: 100, y: 0 },
]);

describe("risovalka", () => {
  it("samples a line evenly", () => {
    expect(line[0]).toEqual({ x: 0, y: 0 });
    expect(line[line.length - 1]).toEqual({ x: 100, y: 0 });
    expect(line.length).toBeGreaterThan(30);
  });
  it("moves forward only when the finger is on the line just ahead", () => {
    let i = 0;
    i = advance(line, i, { x: 20, y: 5 });
    expect(i).toBeGreaterThan(3);
    const before = i;
    expect(advance(line, i, { x: 95, y: 0 })).toBe(before); // too far ahead: no jumping
    expect(advance(line, i, { x: 0, y: 0 })).toBe(before); // never goes back
    expect(advance(line, i, { x: 25, y: 40 })).toBe(before); // off the line
  });
  it("can trace the whole line and notices slips", () => {
    let i = 0;
    for (let x = 0; x <= 100; x += 5) i = advance(line, i, { x, y: 3 });
    expect(strokeDone(line, i)).toBe(true);
    expect(offTrack(line, 10, { x: 30, y: 80 })).toBe(true);
    expect(offTrack(line, 10, { x: 30, y: 4 })).toBe(false);
  });
  it("is kind with stars and knows number words", () => {
    expect(starsFor(0, 0).stars).toBe(3);
    expect(starsFor(5, 0).stars).toBe(2);
    expect(starsFor(3, 3).stars).toBe(2);
    expect(starsFor(7, 2).stars).toBe(1);
    expect(numberWord(3)).toBe("Три");
  });
  it("has 178 pictures, old ids first so progress keeps working (v17: r31–r51, v18: r52–r62, v20: r63–r100, v22: r101–r160, v23: r161–r172, then r173–r178)", () => {
    expect(levels).toHaveLength(178);
    expect(levels.map((l) => l.id)).toEqual(Array.from({ length: 178 }, (_, i) => `r${i + 1}`));
    expect(levels.slice(0, 172).map((l) => l.id)).toEqual(Array.from({ length: 172 }, (_, i) => `r${i + 1}`));
    expect(new Set(levels.map((l) => l.title)).size).toBe(levels.length);
    for (const l of levels) {
      expect(l.strokes.length).toBeGreaterThan(0);
      for (const d of l.strokes) expect(d).toMatch(/^M[\d. ]+/);
      expect(worlds.some((w) => w.id === l.world)).toBe(true);
    }
  });
  it("gets harder: more lines in later worlds, less help at the end", () => {
    const avg = (w: string): number => {
      const list = levels.filter((l) => l.world === w);
      return list.reduce((n, l) => n + l.strokes.length, 0) / list.length;
    };
    expect(avg("first")).toBeLessThan(avg("harder"));
    expect(avg("animals")).toBeLessThan(avg("harder"));
    expect(avg("harder")).toBeLessThan(avg("master"));
    // Help goes away step by step: full help → only the current line (arrow
    // kept) → only the current line, no arrow. It never comes back.
    // v17: checked in the order the child plays (world by world), not the array order.
    const rank = { full: 0, next: 1, less: 2 } as const;
    const ranks = curriculum.map((l) => rank[l.help ?? "full"]);
    for (let i = 1; i < ranks.length; i++) expect(ranks[i]!).toBeGreaterThanOrEqual(ranks[i - 1]!);
    for (const l of levels) expect(l.help !== undefined).toBe(l.world === "master" || l.world === "big" || l.world === "things" || l.world === "paths" || l.world === "newpics");
    expect(levels.filter((l) => l.help === "next").map((l) => l.id)).toEqual(["r19", "r20", "r21"]);
    // «Длинные дорожки»: the longest lines of the game, drawn without lifting the finger.
    const len = (d: string): number => d.length;
    const longest = (w: string): number => Math.max(...levels.filter((l) => l.world === w).flatMap((l) => l.strokes.map(len)));
    expect(longest("paths")).toBeGreaterThan(longest("first"));
    for (const l of levels.filter((x) => x.world === "master")) expect(l.strokes.length).toBeGreaterThanOrEqual(5);
  });
  it("v13: slips in «Первые рисунки» cost no star", () => {
    expect(starsFor(countedSlips("first", 9), 0).stars).toBe(3);
    expect(starsFor(countedSlips("animals", 9), 0).stars).toBeLessThan(3);
    expect(countedSlips(undefined, 4)).toBe(4);
  });
  it("v14: every line to trace is one subpath (both wings of «Сова» are two lines)", () => {
    expect(splitSubpaths("M1 2 L3 4 M5 6 L7 8")).toEqual(["M1 2 L3 4", "M5 6 L7 8"]);
    expect(splitSubpaths("M1 2 L3 4")).toEqual(["M1 2 L3 4"]);
    for (const l of [...levels, ...letters])
      for (const d of l.strokes.flatMap(splitSubpaths)) {
        expect(d.startsWith("M"), `${l.id}: ${d}`).toBe(true);
        expect(/[Mm]/.test(d.slice(1)), `${l.id}: ${d}`).toBe(false);
      }
    const owl = levels.find((l) => l.title === "Сова")!;
    const lines = owl.strokes.flatMap(splitSubpaths);
    expect(lines).toHaveLength(7);
    expect(lines.slice(-2)).toEqual(["M44 120 C 30 130 32 150 48 156", "M156 120 C 170 130 168 150 152 156"]);
  });
  it("starts with two guided lines and unlocks exactly one next picture at each step", () => {
    expect(curriculum.slice(0, 4).map((p) => p.id)).toEqual(["r2", "r3", "r4", "r1"]);
    expect(new Set(curriculum)).toEqual(new Set(levels));
    expect([...new Set(curriculum.map((p) => p.world))]).toEqual(worlds.map((w) => w.id));
    for (const { id } of worlds.filter((w) => w.id !== "paths")) {
      const counts = curriculum.filter((p) => p.world === id).map((p) => p.strokes.length);
      expect(counts).toEqual([...counts].sort((a, b) => a - b));
    }
    expect(curriculum.at(-1)?.id).toBe("r178");
    const won: string[] = [];
    for (const [index, next] of curriculum.entries()) {
      expect(curriculum.slice(index).filter((p) => levelOpen(curriculum, p.id, won))).toEqual([next]);
      won.push(next.id);
    }
    expect(levelOpen(curriculum, "r1", ["r1"])).toBe(true);
  });
  it("keeps the stroke ranges and artwork bounds of later pictures", () => {
    // Stroke counts per world for the new pictures, all inside the 12–188 box.
    // v20: new «Большие картины» and «Вещи и вкусности» have up to 12 lines.
    const lim: Record<string, [number, number]> = { animals: [2, 3], harder: [4, 5], master: [6, 7], big: [6, 12], things: [6, 12], newpics: [6, 12] };
    for (const l of levels.slice(30)) {
      const [lo, hi] = lim[l.world!]!;
      expect(l.strokes.length, l.title).toBeGreaterThanOrEqual(lo);
      expect(l.strokes.length, l.title).toBeLessThanOrEqual(hi);
      expect(l.done, l.title).toMatch(/!$/);
      expect(l.done, l.title).not.toMatch(/(^|[^а-яё])ты([^а-яё]|$)|нарисовал|молод|умниц/i);
      for (const d of l.strokes) {
        expect(d, l.title).not.toMatch(/[a-zZ]/);
        // Points only (an arc's radii and flags are not points); 12–188, «Большие картины» 10–190.
        const [lo2, hi2] = l.world === "big" || l.world === "things" || l.world === "newpics" ? [10, 190] : [12, 188];
        const pts = d.replace(/A\s*[\d.]+\s+[\d.]+\s+[\d.]+\s+[01]\s+[01]/g, " ");
        for (const n of pts.match(/-?\d+(\.\d+)?/g)!.map(Number)) {
          expect(n, `${l.title}: ${d}`).toBeGreaterThanOrEqual(lo2);
          expect(n, `${l.title}: ${d}`).toBeLessThanOrEqual(hi2);
        }
      }
    }
  });

  it("keeps «Назад» on screen when the next card is centred", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });
});
