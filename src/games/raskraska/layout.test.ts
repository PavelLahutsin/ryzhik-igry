import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SIDE_PALETTE_MIN_WIDTH, SIDE_PALETTE_QUERY, paletteBesidePicture } from "./layout";

describe("palette beside the picture", () => {
  it("keeps portrait phones and portrait tablets as they are", () => {
    expect(paletteBesidePicture({ width: 390, height: 844 })).toBe(false);
    expect(paletteBesidePicture({ width: 768, height: 1024 })).toBe(false);
    expect(paletteBesidePicture({ width: 1024, height: 1366 })).toBe(false);
    expect(paletteBesidePicture({ width: 800, height: 800 })).toBe(false);
  });

  it("puts the palette beside the picture on a landscape phone and on a desktop", () => {
    expect(paletteBesidePicture({ width: 844, height: 390 })).toBe(true);
    expect(paletteBesidePicture({ width: 800, height: 360 })).toBe(true);
    expect(paletteBesidePicture({ width: 1366, height: 1024 })).toBe(true);
    expect(paletteBesidePicture({ width: 1280, height: 800 })).toBe(true);
    expect(paletteBesidePicture({ width: SIDE_PALETTE_MIN_WIDTH, height: 1600 })).toBe(true);
    expect(paletteBesidePicture({ width: SIDE_PALETTE_MIN_WIDTH - 1, height: 1600 })).toBe(false);
  });

  it("uses one media query for landscape and desktop", () => {
    expect(SIDE_PALETTE_QUERY).toBe(`(orientation: landscape), (min-width: ${SIDE_PALETTE_MIN_WIDTH}px)`);
  });

  it("styles the side palette as a column of tap-sized swatches", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const side = css.slice(css.indexOf(".paint--side .palette"));
    expect(side.length).toBeGreaterThan(0);
    expect(side).toMatch(/grid-template-columns:\s*var\(--tap\)/);
    expect(side).toMatch(/overflow-y:\s*auto/);
    expect(css).toMatch(/min-width:\s*1200px\)\s*and\s*\(min-height:\s*700px\)/);
    expect(css).toContain("grid-template-columns: repeat(2, var(--tap))");
  });

  it("compacts a short landscape phone without dropping below 48px targets", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const short = css.slice(css.indexOf("(orientation: landscape) and (max-height: 560px) {\n  .paint--side .tool"));
    expect(short.startsWith("(orientation: landscape) and (max-height: 560px)")).toBe(true);
    expect(short).toMatch(/\.paint--side \.tool,\s*\n\s*\.paint--side \.sizes__btn \{\s*\n\s*min-height: 56px;\s*\n\s*height: 56px;/);
    expect(short).toMatch(/grid-template-columns: repeat\(2, var\(--tap\)\)/);
    // Tools and sizes share one row from 640px, so 667×375 keeps the second row's height.
    expect(short).toMatch(/min-width: 640px\)/);
    expect(short).toMatch(/\.paint--side \.sizes \{[^}]*grid-template-columns: repeat\(4, 48px\);/);
    expect(short).toMatch(/\.paint--side \.sizes__btn,\s*\n\s*\.paint--side \.sizes__clear \{\s*\n\s*min-width: 48px;/);
    // The «В линиях» chip reserves only its own 48px width, not a 148px margin.
    expect(short).toMatch(/\.paint--side \.paint__canvas \{[^}]*padding-right: 56px;/);
    expect(short).toMatch(/\.paint--side \.magnet \{\s*\n\s*width: 48px;/);
  });

  it("gates the one-row dock on all three short-landscape conditions", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const query = "@media (orientation: landscape) and (max-height: 560px) and (min-width: 640px)";
    expect(css).toContain(query);
    const block = css.slice(css.indexOf(query));
    expect(block).toMatch(/\.paint--side \.dock \{[^}]*flex-direction: row;/);
    expect(block).toMatch(/\.paint--side \.tools \{[^}]*flex: 1 1 auto;/);
    expect(block).toMatch(/\.paint--side \.sizes \{[^}]*grid-template-columns: repeat\(4, 48px\);/);
  });

  it("keeps portrait, tablet and desktop rules at their full sizes", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    // Base targets stay at --tap: 64px outside the short-landscape block.
    expect(css).toContain("--tap: 64px");
    expect(css).toMatch(/\.topbar \{[^}]*min-height: var\(--tap\)/);
    expect(css).toMatch(/\.tool \{[^}]*min-height: var\(--tap\)/);
    expect(css).toMatch(/\.sizes \{[^}]*grid-template-columns: repeat\(4, minmax\(64px, 1fr\)\)/);
    expect(css).toMatch(/\.magnet \{[^}]*height: var\(--tap\);\s*\n\s*min-width: var\(--tap\)/);
    // Portrait phones keep their own compact padding with the safe area.
    const portraitPhone = css.slice(css.indexOf("(orientation: portrait) and (max-width: 700px)"));
    expect(portraitPhone).toMatch(/padding-bottom: calc\(4px \+ env\(safe-area-inset-bottom\)\)/);
    // Portrait keeps the headroom for the «В линиях» chip above the sheet.
    const portrait = css.slice(css.indexOf("@media (orientation: portrait) {"));
    expect(portrait).toMatch(/\.paint__canvas \{\s*\n\s*padding-top: 68px;/);
    // Tablet tools stay at 88px; the desktop palette keeps its two columns.
    const tablet = css.slice(css.indexOf("@media (min-width: 720px)"));
    expect(tablet).toMatch(/\.tool \{\s*\n\s*min-height: 88px;/);
    expect(css).toMatch(/@media \(min-width: 1200px\) and \(min-height: 700px\) \{\s*\n\s*\.paint--side \.palette \{\s*\n\s*grid-template-columns: repeat\(2, var\(--tap\)\)/);
    // The base screen keeps its safe-area padding too.
    expect(css).toMatch(/\.screen \{[^}]*padding-bottom: calc\(var\(--pad\) \+ env\(safe-area-inset-bottom\)\)/);
  });

  it("keeps the short-landscape topbar compact and safe-area aware", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const block = css.slice(css.indexOf("(orientation: landscape) and (max-height: 560px) {\n  .paint {"));
    expect(block.startsWith("(orientation: landscape) and (max-height: 560px)")).toBe(true);
    expect(block).toMatch(/padding-bottom: calc\(6px \+ env\(safe-area-inset-bottom, 0px\)\)/);
    expect(block).toMatch(/\.paint > \.topbar \{\s*\n\s*min-height: 48px;/);
    expect(block).toMatch(/\.paint \.topbar__btn \{\s*\n\s*width: 48px;\s*\n\s*height: 48px;/);
    expect(block).toMatch(/\.paint \.btn--done \{\s*\n\s*min-height: 48px;/);
    expect(block).toMatch(/\.tool \{\s*\n\s*min-height: 56px;/);
    expect(block).toMatch(/\.sizes__btn \{\s*\n\s*min-height: 56px;/);
  });

  it("gives phones wide enough on their side 56px targets", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const query = "@media (orientation: landscape) and (max-height: 560px) and (min-width: 740px)";
    expect(css).toContain(query);
    const block = css.slice(css.indexOf(query));
    expect(block).toMatch(/\.paint--side \.topbar__btn,\s*\.paint--side \.magnet \{\s*width: 56px;\s*min-width: 56px;\s*height: 56px;/);
    expect(block).toMatch(/\.paint--side \.sizes \{\s*grid-template-columns: repeat\(4, 56px\);/);
    // It has to come after the 48px block it widens.
    expect(css.indexOf(query)).toBeGreaterThan(css.indexOf("(max-height: 560px) and (min-width: 640px)"));
  });
});
