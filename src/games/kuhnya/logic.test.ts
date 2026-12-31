import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addToTool, allFinds, cook, dishName, GUESTS, INGREDIENT_IDS, mixColor, REACTIONS, SAY, taste, type Dish } from "./logic";

const raw = (id: Dish["parts"][number]): Dish => ({ parts: [id], ops: [] });

describe("kuhnya", () => {
  it("guests love their favourites", () => {
    expect(taste("mishka", { parts: ["berries", "honey"], ops: ["blend"] })).toBe("love");
    expect(taste("ezhik", { parts: ["mushroom"], ops: ["cut"] })).toBe("love");
    expect(taste("ryzhik", raw("apple"))).toBe("yum");
  });
  it("some things must be cooked", () => {
    expect(taste("mama", raw("potato"))).toBe("raw");
    expect(taste("mama", { parts: ["potato"], ops: ["boil"] })).toBe("love");
  });
  it("frying twice burns", () => {
    const once = cook([raw("egg")], "fry")!;
    const twice = cook([once], "fry")!;
    expect(taste("mishka", once)).not.toBe("burnt");
    expect(taste("mishka", twice)).toBe("burnt");
  });
  it("funny reactions: sour, spicy, fish smoothie", () => {
    expect(taste("ryzhik", raw("lemon"))).toBe("sour");
    expect(taste("ryzhik", { parts: ["lemon", "banana"], ops: ["blend"] })).not.toBe("sour");
    expect(taste("mama", raw("pepper"))).toBe("spicy");
    expect(taste("ryzhik", { parts: ["fish", "banana"], ops: ["boil", "blend"] })).toBe("yuck");
  });
  it("tools take a limited number of things", () => {
    expect(addToTool([raw("apple")], raw("pear"), "cut")).toBeNull();
    expect(addToTool([raw("apple")], raw("pear"), "blend")).toHaveLength(2);
    const soup = cook([raw("carrot"), raw("potato")], "boil")!;
    expect(dishName(soup)).toBe("Суп");
    expect(soup.parts).toEqual(["carrot", "potato"]);
  });
  it("mixes colours and has words for everything", () => {
    expect(mixColor(["apple"])).toBe("#f2c14e");
    expect(mixColor(["apple", "berries"])).toMatch(/^#[0-9a-f]{6}$/);
    for (const r of REACTIONS) expect(SAY[r].length).toBeGreaterThan(0);
    expect(allFinds()).toHaveLength(Object.keys(GUESTS).length * REACTIONS.length);
    expect(INGREDIENT_IDS).toHaveLength(14);
  });
  it("keeps a large scrolling pantry for every product", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain("clamp(88px, 28vw, 112px)");
    expect(css).toContain("overflow-x: auto");
    expect(css).not.toContain("repeat(7, minmax(0, 1fr))");
  });
  it("keeps guest faces off the fox on short phones", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain("grid-template-columns: repeat(3, 56px)");
    expect(css).toMatch(/\.kt-picker__btn \{ width: 56px; height: 56px; \}/);
  });
  it("keeps the first hint off the food and the plate", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.game--kuhnya > \.hint,[\s\S]*?bottom: 36\.5%/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.game--kuhnya > \.hint,[\s\S]*?max-width: 176px/);
  });
  it("keeps the kitchen title readable on a narrow phone", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.game--kuhnya \.toolbar__title \{[\s\S]*?overflow: visible/);
  });
  it("keeps the plate inside the guest pane on short screens", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-plate \{ left: 72%; width: min\(68px, 24%\); top: -6%; \}/);
    expect(css).toMatch(/@media \(max-width: 600px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 70%; max-width: 52%; \}/);
    expect(css).toMatch(/@media \(max-width: 600px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ top: -26%; left: 70%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 80%; max-width: 40%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-plate \{ left: 78%; width: min\(64px, 22%\); top: -18%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ top: -32%; left: 78%;/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 72%; max-width: 48%; \}/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ left: 72%; top: -42%; \}/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(max-width: 740px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?grid-template-columns: repeat\(2, 56px\)/);
    expect(css).toMatch(/\.game--kuhnya \.toolbar__title \{\n  background: var\(--surface\);/);
    expect(css).toMatch(/@media \(min-aspect-ratio: 5\/4\) and \(min-width: 800px\) \{[\s\S]*?\.kt-bubble \{ left: 58%; top: -34%; \}/);
  });
  it("every guest can reach every reaction", () => {
    for (const g of Object.keys(GUESTS) as Array<keyof typeof GUESTS>) {
      const seen = new Set<string>();
      const ops: Dish["ops"][] = [[], ["cut"], ["boil"], ["fry"], ["fry", "fry"], ["blend"], ["boil", "blend"]];
      for (const a of INGREDIENT_IDS)
        for (const b of [null, ...INGREDIENT_IDS])
          for (const o of ops) seen.add(taste(g, { parts: b ? [a, b] : [a], ops: o }));
      expect([...seen].sort(), g).toEqual([...REACTIONS].sort());
    }
  });
});
