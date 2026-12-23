import { el } from "./dom";

/** A drawn (SVG) picture in a span; kept apart from ui.ts so the home shell stays small. */
export function svgNode(markup: string, className = ""): HTMLElement {
  const wrap = el("span", { class: `svg-art ${className}`.trim(), attrs: { "aria-hidden": "true" } });
  wrap.innerHTML = markup;
  return wrap;
}

/** `<img>` markup for one bundled picture. The home shell uses it with a direct
 *  asset import so it never pulls the whole art table (and its pictures) in. */
export function imgArt(url: string): string {
  return `<img class="art-img" src="${url}" alt="" draggable="false" decoding="async">`;
}
