/** @vitest-environment jsdom */
import { describe, expect, it } from "vitest";
import { hasArt } from "../../shared/art";
import { SHAPES } from "../teni/shapes";
import { ANIMALS } from "../zveri/animals";
import { WORDS } from "../bukvy/words";
import { THING_NAMES } from "../sortirovka/things";
import { DECOR_NAMES } from "../stikery/index";
import { SCENES, SHAPE_NAMES, TOYS } from "./scenes";

/**
 * Warm parity: with the full «Тени» set loaded, the Russian names the five
 * games show for a «Тени» picture must equal SHAPES[id].name, and every such
 * id must have a bundled painted picture. This is the counterpart to the cold
 * tests — kept in its own file so importing the barrel here never warms them.
 */
function checkNames(map: Record<string, string>, label: string): void {
  for (const [id, name] of Object.entries(map)) {
    expect(SHAPES[id], `${label}:${id}`).toBeDefined();
    expect(hasArt(id), `${label}:${id}`).toBe(true);
    expect(SHAPES[id]!.name, `${label}:${id}`).toBe(name);
  }
}

describe("shape name/art parity with SHAPES", () => {
  it("tapni SHAPE_NAMES match SHAPES names and all have art", () => {
    checkNames(SHAPE_NAMES, "SHAPE_NAMES");
  });

  it("sortirovka THING_NAMES match SHAPES names and all have art", () => {
    checkNames(THING_NAMES, "THING_NAMES");
  });

  it("stikery DECOR_NAMES match SHAPES names and all have art", () => {
    checkNames(DECOR_NAMES, "DECOR_NAMES");
  });

  it("every zveri animal has a painted picture (aliases included)", () => {
    for (const [id, a] of Object.entries(ANIMALS)) {
      expect(hasArt(id), id).toBe(true);
      expect(a.svg, id).toMatch(/^<img /);
    }
  });

  it("the «Тени» shapes behind bukvy words exist and have art", () => {
    for (const id of ["watermelon", "fir", "cake3", "duck", "bread", "cheese", "mouse", "top"]) {
      expect(SHAPES[id], id).toBeDefined();
      expect(hasArt(id), id).toBe(true);
    }
    for (const [letter, w] of Object.entries(WORDS)) expect(w.svg, letter).toMatch(/^<img /);
  });

  it("warm scenes and toys still show painted pictures (parity with cold)", () => {
    for (const s of SCENES) for (const p of s.spots) expect(p.svg, `${s.id}:${p.id}`).toMatch(/^<img /);
    for (const t of TOYS) expect(t.svg, t.id).toMatch(/^<img /);
  });
});
