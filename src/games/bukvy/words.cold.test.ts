import { describe, expect, it } from "vitest";
import { getShape } from "../teni/shape-registry";
import { WORDS } from "./words";

/**
 * Cold start: «Цифры и буквы» shows a picture for every letter's word from the
 * bundled painted art, before any «Тени» pack loads. This file never imports
 * the shapes barrel, so the registry stays empty while we check.
 */
const LETTERS = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split("");

describe("bukvy words resolve cold (no SHAPES loaded)", () => {
  it("the shape registry is empty before any pack loads", () => {
    expect(getShape("watermelon")).toBeUndefined();
    expect(getShape("duck")).toBeUndefined();
  });

  it("has all 33 letters, each with a word and a non-empty painted <img>", () => {
    expect(Object.keys(WORDS)).toHaveLength(33);
    for (const letter of LETTERS) {
      const w = WORDS[letter];
      expect(w, letter).toBeDefined();
      expect(w!.word.length, letter).toBeGreaterThan(0);
      expect(w!.svg, letter).toMatch(/^<img /);
      expect(w!.svg, letter).toContain('src="');
    }
  });

  it("keeps the letter inside the word for Ъ, Ы and Ь", () => {
    expect(WORDS["Ъ"]!.word).toContain("Ъ");
    expect(WORDS["Ы"]!.word).toContain("Ы");
    expect(WORDS["Ь"]!.word).toContain("Ь");
  });
});
