import { el } from "../../shared/dom";
import { svgNode } from "../../shared/ui";
import { SMALL, specOf, thing, type Hide, type TeniLevel, type Thing } from "./levels";

/** A picture (flat SVG or a painted webp), scaled down for a small copy. */
export function art(t: Thing, className: string): HTMLElement {
  const node =
    t.kind === "svg"
      ? svgNode(t.svg, className)
      : el("span", { class: `svg-art ${className}`, attrs: { "aria-hidden": "true" } }, [
          el("img", { attrs: { src: t.src, alt: "", draggable: "false" } }),
        ]);
  if (t.small) node.style.transform = `scale(${SMALL})`;
  return node;
}

export function shapeTransform(t: Thing, turn: number, flip: boolean): string {
  const parts: string[] = [];
  if (turn) parts.push(`rotate(${turn}deg)`);
  if (flip) parts.push("scaleX(-1)");
  if (t.small) parts.push(`scale(${SMALL})`);
  return parts.join(" ");
}

/** What a hidden shadow is behind: drawn in colour on top of the shadow. */
export const COVERS: Record<Hide, string> = {
  fir: '<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M68 3 46 26h10L33 52h65L78 26h10Z" fill="#468254" stroke="#344c35" stroke-width="3" stroke-linejoin="round"/></svg>',
  bush:
    '<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M4 58 C-2 40 12 30 22 34 C22 16 42 10 50 24 C58 8 82 12 80 30 C94 28 104 46 96 58 Z" fill="#6fbf4a" stroke="#3b2e25" stroke-width="3" stroke-linejoin="round"/><circle cx="30" cy="40" r="3" fill="#e8463a"/><circle cx="62" cy="34" r="3" fill="#e8463a"/><circle cx="78" cy="46" r="3" fill="#e8463a"/></svg>',
  cloud:
    '<svg viewBox="0 0 100 60" xmlns="http://www.w3.org/2000/svg"><path d="M16 56 C2 56 2 36 16 34 C16 14 40 8 48 22 C58 4 88 10 84 32 C100 32 100 56 84 56 Z" fill="#f4f8fc" stroke="#3b2e25" stroke-width="3" stroke-linejoin="round"/></svg>',
  box:
    '<svg viewBox="0 0 60 100" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="54" height="94" rx="4" fill="#d9a066" stroke="#3b2e25" stroke-width="3"/><path d="M3 30 L57 30 M30 3 L30 30" stroke="#3b2e25" stroke-width="3"/><rect x="18" y="52" width="24" height="10" rx="2" fill="#f5dfb8"/></svg>',
};

/** The level card picture: the first thing and its shadow. Art must be loaded. */
export function thumb(level: TeniLevel): HTMLElement {
  const s = specOf(level.items[0]!);
  const t = thing(s.id);
  const shadow = art(t, "tn-thumb__shadow");
  shadow.style.transform = shapeTransform(t, s.turn, s.flip);
  return el("span", { class: "tn-thumb" }, [shadow, art(t, "tn-thumb__item")]);
}
