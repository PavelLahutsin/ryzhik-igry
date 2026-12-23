import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const css = readFileSync(fileURLToPath(new URL("./style.css", import.meta.url)), "utf8");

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
