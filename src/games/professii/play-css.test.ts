import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("./play.css", import.meta.url)), "utf8");

/** Every rule block: selector list + body (innermost blocks, as in tajnaya's style.test). */
function blocks(): Array<{ selectors: string; body: string }> {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1]!.trim(), body: m[2]! }));
}

describe("play.css — спокойное движение", () => {
  it("медиазапрос prefers-reduced-motion присутствует", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it("каждая декоративная анимация гасится и медиазапросом, и переключателем data-motion", () => {
    const decorative = [".pr-tool.is-wrong", ".pr-thing.is-wiggle", ".pr-badge", ".pr-guide__text.is-new", ".pr-zone.is-show"];
    for (const cls of decorative) {
      const still = blocks().filter((b) => /animation:\s*none/.test(b.body) && b.selectors.includes(cls));
      expect(still.length, cls).toBeGreaterThanOrEqual(2);
      expect(still.some((b) => b.selectors.includes('[data-motion="reduced"]')), cls).toBe(true);
    }
  });
});

describe("play.css — удобные касания и фокус", () => {
  it("монетка не меньше 44px в любом режиме (включая низкий экран)", () => {
    const coins = blocks().filter((b) => b.selectors === ".pr-coin" && /width:/.test(b.body));
    // Base size plus the short-screen override.
    expect(coins.length).toBeGreaterThanOrEqual(2);
    for (const coin of coins) {
      const w = coin.body.match(/width:\s*(\d+)px/);
      const h = coin.body.match(/height:\s*(\d+)px/);
      expect(w).not.toBeNull();
      expect(h).not.toBeNull();
      expect(Number(w![1])).toBeGreaterThanOrEqual(44);
      expect(Number(h![1])).toBeGreaterThanOrEqual(44);
    }
  });

  it("монетка не меньше 56px на обычном экране", () => {
    const base = blocks().find((b) => b.selectors === ".pr-coin" && /width:/.test(b.body));
    expect(base).toBeTruthy();
    expect(base!.body).toMatch(/width:\s*56px/);
    expect(base!.body).toMatch(/height:\s*56px/);
  });

  it("на низком экране монетка остаётся не меньше 56px", () => {
    const short = css.match(/@media \(max-height: 500px\) \{([\s\S]*?)\n\}/);
    expect(short).not.toBeNull();
    expect(short![1]).toMatch(/\.pr-coin\s*\{[^}]*width:\s*56px/);
    expect(short![1]).toMatch(/\.pr-coin\s*\{[^}]*height:\s*56px/);
  });

  it("вещь с клавиатуры показывает зону фокуса", () => {
    expect(css).toContain(".pr-thing:focus-visible .pr-thing__hit");
  });

  it("на узком телефоне название уровня не обрезается", () => {
    expect(css).toMatch(/\.game--professii \.toolbar__title \{[\s\S]*?overflow: visible/);
    expect(css).toMatch(/\.game--professii\.screen--play \.toolbar \{[\s\S]*?grid-template-rows: auto auto/);
    expect(css).toMatch(/\.game--professii\.screen--play \.toolbar \{[\s\S]*?flex: none/);
  });

  it("на низком экране лоток инструментов можно прокрутить", () => {
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.pr-layout > \.pr-tray \{[\s\S]*?overflow-y: auto/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?grid-template-columns: repeat\(3, minmax\(64px, 1fr\)\)/);
  });

  it("keeps «Назад» on screen when the next card is centred", () => {
    const shell = readFileSync(fileURLToPath(new URL("./style.css", import.meta.url)), "utf8");
    expect(shell).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
    expect(shell).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
  });

  it("на низком экране название «Профессии» не обрезается", () => {
    const shell = readFileSync(fileURLToPath(new URL("./style.css", import.meta.url)), "utf8");
    expect(shell).toMatch(/@media \(max-height: 500px\) \{[\s\S]*?\.game--professii \.toolbar__title \{[\s\S]*?overflow: visible/);
    expect(shell).toMatch(/\.game--professii \.toolbar__title \{[\s\S]*?background: var\(--surface\);/);
    expect(shell).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.game--professii \.toolbar__title \{[\s\S]*?padding: 4px 12px/);
    expect(shell).toMatch(/\.game--professii \.list__lead \{[\s\S]*?background: var\(--surface\);/);
  });
});
