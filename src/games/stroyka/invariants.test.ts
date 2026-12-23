import { describe, expect, it } from "vitest";
import { createRng, shuffle } from "../../shared/rng";
import { characters } from "../../shared/assets";
import { pieceSvg } from "./art";
import { levels } from "./levels";
import { colorThing, countWord, doneAll, findSlot, fits, toPlace, type ColorId, type Piece } from "./logic";

const keyOf = (p: Pick<Piece, "kind" | "color" | "w" | "h" | "n">): string => `${p.kind}-${p.color}-${p.w}x${p.h}-${p.n ?? 0}`;
const COLORS: ColorId[] = ["red", "blue", "yellow", "green", "orange", "purple", "white", "black"];

describe("stroyka art resolves for every piece of every plan", () => {
  it("each piece and spare draws a whole SVG with the right viewBox, no NaN", () => {
    for (const l of levels) {
      for (const p of [...l.pieces, ...l.extra.map((e) => ({ ...e, x: 0, y: 0 }) as Piece)]) {
        for (const mode of [false, true, "plain"] as const) {
          const svg = pieceSvg(p, mode);
          const tag = `${l.id} ${keyOf(p)} ${mode}`;
          expect(svg, tag).toContain(`viewBox="0 0 ${p.w * 100} ${p.h * 100}"`);
          expect(svg.startsWith("<svg"), tag).toBe(true);
          expect(svg.endsWith("</svg>"), tag).toBe(true);
          expect(svg, tag).not.toMatch(/NaN|undefined/);
        }
      }
    }
  });

  it("wheels are square; the 2×2 wheel scales with piece.w while 1×1 stays put", () => {
    for (const l of levels) for (const p of l.pieces) if (p.kind === "wheel") expect(p.w, `${l.id} wheel`).toBe(p.h);
    const big = pieceSvg({ kind: "wheel", color: "black", w: 2, h: 2 });
    expect(big).toContain('viewBox="0 0 200 200"');
    expect(big).toContain('cx="100" cy="100" r="88"');
    expect(big).toContain('cx="100" cy="100" r="32"');
    const small = pieceSvg({ kind: "wheel", color: "black", w: 1, h: 1 });
    expect(small).toContain('viewBox="0 0 100 100"');
    expect(small).toContain('cx="50" cy="50" r="44"');
    expect(small).toContain('cx="50" cy="50" r="16"');
    // The tractor really has a big rear wheel.
    const tractor = levels.find((l) => l.id === "b4")!;
    expect(tractor.pieces.some((p) => p.kind === "wheel" && p.w === 2)).toBe(true);
  });
});

describe("stroyka plans are solvable and the spares are a real choice", () => {
  it("the spares are truly spare: a full build leaves exactly the extra blocks", () => {
    for (const l of levels) {
      const tray = [...l.pieces.filter((s) => !s.fixed), ...l.extra.map((e) => ({ ...e, x: 0, y: 0 }) as Piece)];
      const filled = l.pieces.map(() => false);
      let used = 0;
      for (const b of tray) {
        const i = l.pieces.findIndex((s, k) => !filled[k] && !s.fixed && fits(b, s) === "ok");
        if (i >= 0) {
          filled[i] = true;
          used++;
        }
      }
      expect(doneAll(l.pieces, filled), l.id).toBe(true);
      expect(used, l.id).toBe(toPlace(l.pieces));
      expect(tray.length - used, l.id).toBe(l.extra.length);
    }
  });

  it("a seeded shuffled tray still finishes every plan (greedy fit)", () => {
    for (const l of levels) {
      for (let seed = 1; seed <= 8; seed++) {
        const tray = shuffle([...l.pieces.filter((s) => !s.fixed), ...l.extra.map((e) => ({ ...e, x: 0, y: 0 }) as Piece)], createRng(seed));
        const filled = l.pieces.map(() => false);
        for (const b of tray) {
          const i = l.pieces.findIndex((s, k) => !filled[k] && !s.fixed && fits(b, s) === "ok");
          if (i >= 0) filled[i] = true;
        }
        expect(doneAll(l.pieces, filled), `${l.id} seed ${seed}`).toBe(true);
      }
    }
  });

  it("dropping each needed block on its own centre snaps to that exact place", () => {
    for (const l of levels) {
      const filled = l.pieces.map(() => false);
      const tray = l.pieces.filter((s) => !s.fixed).map((s) => ({ ...s }));
      l.pieces.forEach((s, i) => {
        if (s.fixed) return;
        const bi = tray.findIndex((b) => fits(b, s) === "ok");
        expect(bi, `${l.id} slot ${i}`).toBeGreaterThanOrEqual(0);
        const block = tray.splice(bi, 1)[0]!;
        const found = findSlot(l.pieces, filled, block, { x: s.x + s.w / 2, y: s.y + s.h / 2 });
        expect(found, `${l.id} slot ${i}`).toEqual({ index: i, fit: "ok" });
        filled[i] = true;
      });
      expect(doneAll(l.pieces, filled), l.id).toBe(true);
      expect(tray.length, l.id).toBe(0);
    }
  });

  it("the tray holds exactly the needed blocks plus the spares", () => {
    for (const l of levels) {
      expect(toPlace(l.pieces), l.id).toBe(l.pieces.filter((s) => !s.fixed).length);
      expect(l.intro.length, l.id).toBeGreaterThan(0);
      expect(l.done.length, l.id).toBeGreaterThan(0);
      if (l.guest) expect(characters[l.guest.id], `${l.id} guest`).toBeTruthy();
    }
  });
});

describe("stroyka words", () => {
  it("countWord spells 0…15 and falls back to digits", () => {
    expect(countWord(0)).toBe("");
    expect(countWord(1)).toBe("Один");
    expect(countWord(15)).toBe("Пятнадцать");
    expect(countWord(16)).toBe("16");
  });

  it("colorThing agrees in gender for every colour", () => {
    for (const c of COLORS) {
      expect(colorThing(c, "brick")).toMatch(/блок$/);
      expect(colorThing(c, "wheel")).toMatch(/колесо$/);
      expect(colorThing(c, "window")).toMatch(/окошко$/);
    }
    expect(colorThing("black", "wheel")).toBe("чёрное колесо");
    expect(colorThing("yellow", "window")).toBe("жёлтое окошко");
    expect(colorThing("red", "brick")).toBe("красный блок");
  });
});
