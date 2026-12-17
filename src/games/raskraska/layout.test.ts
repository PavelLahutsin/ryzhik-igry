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

  it("keeps a short landscape phone from squeezing the sheet under 88px tools", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const short = css.slice(css.indexOf("(orientation: landscape) and (max-height: 560px) {\n  .paint--side .tool"));
    expect(short.startsWith("(orientation: landscape) and (max-height: 560px)")).toBe(true);
    expect(short).toMatch(/\.paint--side \.tool,\s*\n\s*\.paint--side \.sizes__btn \{\s*\n\s*min-height: 64px;\s*\n\s*height: 64px;/);
    expect(short).toMatch(/grid-template-columns: repeat\(2, var\(--tap\)\)/);
    expect(short).toMatch(/min-width: 800px\)/);
  });
});
