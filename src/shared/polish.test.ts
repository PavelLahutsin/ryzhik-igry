import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Look-and-feel rules of the shared shell that are cheap to check without a browser. */
const read = (path: string): string => readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const base = read("src/shared/base.css");
const home = read("src/home/home.css");
const overlays = read("src/shared/overlays.css");
const drawing: Array<[string, string]> = [
  ["td", read("src/games/tochki/style.css")],
  ["rv", read("src/games/risovalka/style.css")],
];

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const mix = (a: Rgb, b: Rgb, share: number): Rgb => a.map((x, i) => x * share + b[i]! * (1 - share)) as Rgb;
const lum = (c: Rgb): number => {
  const [r, g, b] = c.map((v) => v / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Rgb, b: Rgb): number => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
};
const token = (name: string): Rgb => rgb(base.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i"))![1]!);
/** Bodies of every rule whose selector list has exactly this selector. */
const bodies = (css: string, selector: string): string[] =>
  [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1]!.split(",").some((s) => s.trim() === selector))
    .map((m) => m[2]!);
/** Everything inside the `@media` blocks whose condition matches. */
const media = (css: string, condition: RegExp): string => {
  let out = "";
  for (const m of css.matchAll(/@media([^{]+)\{/g)) {
    if (!condition.test(m[1]!)) continue;
    let depth = 1;
    let i = m.index + m[0].length;
    const from = i;
    for (; depth && i < css.length; i++) depth += css[i] === "{" ? 1 : css[i] === "}" ? -1 : 0;
    out += css.slice(from, i - 1);
  }
  return out;
};

describe("keyboard focus", () => {
  it("the ring is visible on the page and on white cards (≥ 3:1)", () => {
    for (const selector of [".btn:focus-visible", ".level-card:focus-visible", ".world-chip:focus-visible", ".praise__sticker:focus-visible"]) {
      const ring = bodies(base, selector).join("").match(/outline:\s*4px solid var\(--([\w-]+)\)/);
      expect(ring, selector).not.toBeNull();
      for (const bg of ["bg", "surface"]) expect(contrast(token(ring![1]!), token(bg)), `${selector} on ${bg}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("world chips", () => {
  it("the lit chip keeps readable text for every world colour in the games", () => {
    const lit = bodies(base, ".world-chip.is-on").join("");
    const share = Number(lit.match(/background:\s*color-mix\(in srgb, var\(--world\) (\d+)%, #fff\)/)![1]) / 100;
    expect(lit).toMatch(/color:\s*var\(--ink/);
    const colors = new Set<string>();
    for (const file of ["src/games/risovalka/pictures.ts", "src/games/tochki/meta.ts"])
      for (const m of readFileSync(file, "utf8").matchAll(/title: "[^"]+", color: "(#[0-9a-f]{6})"/gi)) colors.add(m[1]!);
    expect(colors.size).toBeGreaterThan(5);
    for (const color of colors) expect(contrast(token("ink"), mix(rgb(color), [255, 255, 255], share)), color).toBeGreaterThanOrEqual(4.5);
  });
});

describe("calm motion", () => {
  it("the light of the hint bulb stays still when less motion is asked for", () => {
    expect(bodies(base, ".btn--hint.is-used::after").join("")).toMatch(/animation:\s*hint-ring/);
    expect(bodies(media(base, /prefers-reduced-motion:\s*reduce/), ".btn--hint.is-used::after").join("")).toMatch(/animation:\s*none/);
    expect(bodies(base, '[data-motion="reduced"] .btn--hint.is-used::after').join("")).toMatch(/animation:\s*none/);
  });

  it("the golden frame of a finished drawing appears at once", () => {
    for (const [prefix, css] of drawing)
      expect(bodies(media(css, /prefers-reduced-motion:\s*reduce/), `.${prefix}-board`).join(""), prefix).toMatch(/transition:\s*none/);
  });
});

describe("a phone held sideways", () => {
  it("«Продолжить» stands beside the drawing, so the picture is not squeezed", () => {
    for (const [prefix, css] of drawing) {
      const side = media(css, /orientation:\s*landscape\).*max-height:\s*560px/);
      expect(bodies(side, `.${prefix}-wrap`).join(""), prefix).toMatch(/display:\s*grid/);
      expect(bodies(side, `.${prefix}-sayrow`).join(""), prefix).toMatch(/grid-column:\s*3/);
      // The same size before and after the last line: the board does not jump.
      expect(bodies(side, `.${prefix}-wrap:has(.${prefix}-continue) .${prefix}-board`)).toEqual(bodies(side, `.${prefix}-board`));
    }
  });
});

describe("tap targets for small fingers", () => {
  const minHeight = (css: string, selector: string): number =>
    Math.min(...[...bodies(css, selector).join(";").matchAll(/min-height:\s*(\d+)px/g)].map((m) => Number(m[1])));

  it("settings, news and win-card buttons are at least 56px high", () => {
    expect(minHeight(home, ".screen--parent .setting .btn")).toBeGreaterThanOrEqual(56);
    expect(minHeight(home, ".screen--parent .rules summary")).toBeGreaterThanOrEqual(56);
    expect(minHeight(home, ".whats-new header .btn")).toBeGreaterThanOrEqual(56);
    expect(minHeight(home, ".whats-new .btn--play")).toBeGreaterThanOrEqual(56);
    expect(minHeight(base, ".praise__actions .btn")).toBeGreaterThanOrEqual(56);
    expect(minHeight(base, ".praise__sticker")).toBeGreaterThanOrEqual(56);
  });
});

describe("phone titles, press and hints", () => {
  it("a long level name is not cut to a few lines", () => {
    const phone = media(base, /max-width:\s*520px/);
    const title = bodies(phone, ".toolbar .toolbar__title").join("");
    expect(title).not.toMatch(/line-clamp/);
    expect(title).not.toMatch(/overflow:\s*hidden/);
  });

  it("pressing a button does not scale a transform offset", () => {
    const press = bodies(overlays, 'button:not(:disabled):not(.is-dragging):not(.btn--play):active').join("");
    expect(press).not.toMatch(/scale:/);
    expect(press).toMatch(/filter:\s*brightness/);
  });

  it("the hint toast sits at the bottom of the stage", () => {
    const hint = bodies(base, ".hint").join("");
    expect(hint).toMatch(/bottom:\s*10px/);
    expect(hint).toMatch(/top:\s*auto/);
  });
});

describe("no outside resources", () => {
  it("shared, home and drawing styles load nothing from the network", () => {
    for (const css of [base, home, overlays, ...drawing.map(([, s]) => s)]) {
      expect(css).not.toMatch(/@import/);
      for (const m of css.matchAll(/url\(\s*["']?([^"')]{0,12})/g)) expect(m[1]).toMatch(/^(data:|#)/);
    }
  });
});
