import { describe, expect, it } from "vitest";
import { getShape } from "../teni/shape-registry";
import { ANIMALS, animalArt } from "./animals";
import { EATS } from "./feed-data";

/**
 * Cold start: «Звери» opens before any «Тени» shape pack is loaded. Every
 * animal must already show its bundled painted picture and a Russian name,
 * without the synchronous shapes barrel. This file never imports that barrel,
 * so the registry really is empty here.
 */
describe("zveri animals resolve cold (no SHAPES loaded)", () => {
  it("the shape registry is empty before any pack loads", () => {
    expect(getShape("cat")).toBeUndefined();
    expect(getShape("rabbit")).toBeUndefined();
    expect(getShape("sheep")).toBeUndefined();
  });

  it("every animal shows a non-empty painted <img> and a Russian name", () => {
    for (const [id, a] of Object.entries(ANIMALS)) {
      expect(a.svg, id).toMatch(/^<img /);
      expect(a.svg, id).toContain('src="');
      expect(a.name.length, id).toBeGreaterThan(1);
      expect(a.name, id).toMatch(/[А-Яа-яЁё]/);
    }
  });

  it("animalArt resolves every animal that eats, with picture and name", () => {
    for (const id of Object.keys(EATS)) {
      const a = animalArt(id);
      expect(a, id).toBeDefined();
      expect(a!.svg, id).toMatch(/^<img /);
      expect(a!.name.length, id).toBeGreaterThan(1);
    }
  });

  it("keeps the friendly given names (the fox is Ryzhik, no cow/goat)", () => {
    expect(ANIMALS.hare.name).toBe("Зайка");
    expect(ANIMALS.chicken.name).toBe("Курочка");
    expect(ANIMALS.horse.name).toBe("Лошадка");
    expect(Object.keys(ANIMALS)).not.toContain("fox");
  });
});
