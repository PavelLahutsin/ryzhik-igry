import { el } from "./dom";

/** A drawn (SVG) picture in a span; kept apart from ui.ts so the home shell stays small. */
export function svgNode(markup: string, className = ""): HTMLElement {
  const wrap = el("span", { class: `svg-art ${className}`.trim(), attrs: { "aria-hidden": "true" } });
  wrap.innerHTML = markup;
  return wrap;
}
