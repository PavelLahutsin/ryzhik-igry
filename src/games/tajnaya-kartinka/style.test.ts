import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** The entry sheet plus the lazy screen sheets, in the order they are applied. */
const sheets = ["./style.css", "./levels.css", "./collection.css", "./game.css", "./win.css"];
const css = sheets.map((f) => readFileSync(fileURLToPath(new URL(f, import.meta.url)), "utf8")).join("\n");

/** Every rule block: selector list + body (the sheet has no nested braces outside @media). */
function blocks(): Array<{ selectors: string; body: string }> {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1]!.trim(), body: m[2]! }));
}

describe("спокойное движение гасит анимацию потерянного сердечка", () => {
  it("сердечко в обычном режиме анимируется (есть что гасить)", () => {
    const base = blocks().find((b) => b.selectors === ".heart.is-lost");
    expect(base?.body).toMatch(/animation:\s*heart-lost/);
  });

  it("каждый список animation:none с .game__stage.is-won гасит и .heart.is-lost", () => {
    const still = blocks().filter((b) => /animation:\s*none/.test(b.body) && b.selectors.includes(".game__stage.is-won"));
    // Два блока @media (prefers-reduced-motion) и два блока [data-motion="reduced"].
    expect(still.length).toBeGreaterThanOrEqual(4);
    for (const block of still) expect(block.selectors).toContain(".heart.is-lost");
  });

  it("переключатель data-motion=reduced гасит .heart.is-lost явно", () => {
    const explicit = blocks().filter((b) => b.selectors.includes('[data-motion="reduced"] .heart.is-lost'));
    expect(explicit.length).toBeGreaterThanOrEqual(2);
    for (const block of explicit) expect(block.body).toMatch(/animation:\s*none/);
  });

  it("медиазапрос prefers-reduced-motion присутствует в обоих местах", () => {
    expect(css.match(/@media \(prefers-reduced-motion: reduce\)/g)?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("удобные касания", () => {
  it("поле не скроллит страницу пальцем (touch-action: none)", () => {
    const field = blocks().find((b) => b.selectors === ".field");
    expect(field?.body).toMatch(/touch-action:\s*none/);
  });

  it("кнопки карточки победы не ниже 44px (в том числе на боку)", () => {
    const btns = blocks().filter((b) => b.selectors.includes(".win__card .btn") && /min-height:/.test(b.body));
    expect(btns.length).toBeGreaterThanOrEqual(1);
    for (const b of btns) {
      const m = b.body.match(/min-height:\s*(\d+)px/);
      expect(m).not.toBeNull();
      expect(Number(m![1])).toBeGreaterThanOrEqual(44);
    }
  });

  it("на боку кнопка «Играть» на карточке «Новое» остаётся на экране", () => {
    expect(css).toMatch(/@media \(orientation: landscape\) and \(max-height: 500px\) \{[\s\S]*?\.intro \.btn--play \{[\s\S]*?min-height: 56px/);
    expect(css).toMatch(/@media \(orientation: landscape\) and \(max-height: 500px\) \{[\s\S]*?\.intro__icon \{[\s\S]*?height: 52px/);
    expect(css).toMatch(/@media \(orientation: landscape\) and \(max-height: 500px\) \{[\s\S]*?\.intro__hero \{[\s\S]*?height: 44px/);
  });

  it("сердечки в HUD — крупная мишень (≥44px)", () => {
    const heart = blocks().find((b) => b.selectors === ".heart");
    const w = heart?.body.match(/width:\s*(\d+)px/);
    const h = heart?.body.match(/height:\s*(\d+)px/);
    expect(Number(w![1])).toBeGreaterThanOrEqual(44);
    expect(Number(h![1])).toBeGreaterThanOrEqual(44);
  });
});
