import { el } from "../../shared/dom";
import { OBJECTS } from "../../shared/objects";
import { svgNode } from "../../shared/ui";
import { blockSvg, bookSvg, cornersSvg, figHoleSvg, figSvg, firSvg, pencilSvg, RING_COLORS, shapeIcon } from "./art";
import type { Dim, Shape } from "./logic";
import type { FormLevel, PickLevel } from "./levels";

/** The level card picture (loaded lazily; the menu opens without the art). */
export function thumb(level: FormLevel): HTMLElement {
  const box = el("span", { class: "fm-thumb" });
  if (level.mode === "family") for (const s of level.sizes) box.append(svgNode(OBJECTS[level.objects[0]!].svg, `fm-thumb__i fm-size--${s}`));
  else if (level.mode === "pyramid") box.append(svgNode(pyramidThumb(level.rings), "fm-thumb__pyr"));
  else if (level.mode === "sorter") for (const s of level.shapes.slice(0, 4)) box.append(svgNode(blockSvg(s), "fm-thumb__i"));
  else if (level.mode === "things") for (const s of level.baskets) box.append(svgNode(shapeIcon(s), "fm-thumb__i"));
  else if (level.mode === "order") for (let v = 1; v <= 3; v++) box.append(measureNode(level.dim, v, 3, "fm-thumb__m", level.object));
  else if (level.mode === "sort2") for (const b of level.bins.slice(0, 4)) box.append(svgNode(figSvg({ ...b, size: 3 }), "fm-thumb__i"));
  else box.append(...pickThumb(level));
  return box;
}

function pyramidThumb(n: number): string {
  let rings = "";
  for (let r = n; r >= 1; r--) {
    const w = 30 + (r / n) * 60;
    const y = 86 - (n - r) * (70 / n);
    rings += `<rect x="${50 - w / 2}" y="${y - 70 / n}" width="${w}" height="${70 / n - 1}" rx="${35 / n}" fill="${RING_COLORS[(r - 1) % RING_COLORS.length]}" stroke="#3b2e25" stroke-width="2.5"/>`;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="47" y="8" width="6" height="80" rx="3" fill="#c48a4a"/>${rings}</svg>`;
}

/** Thumb of a pick level: a tiny picture of its question. */
function pickThumb(level: PickLevel): HTMLElement[] {
  const sp = level.spec;
  const fig = (shape: Shape, tint: "red" | "blue" | "yellow" | "green" | "purple", size: 1 | 2 | 3 = 3, turn = 0): HTMLElement =>
    svgNode(figSvg({ shape, tint, size, turn }), "fm-thumb__i");
  switch (sp.kind) {
    case "compare":
      return sp.dims[0] === "size" ? [measureNode("size", 1, 2, "fm-thumb__m", "apple"), measureNode("size", 2, 2, "fm-thumb__m", "apple")] : [1, 2, 3].slice(0, sp.count).map((v) => measureNode(sp.dims[0]!, v, sp.count, "fm-thumb__m"));
    case "same":
      return sp.variant === "turn" ? [fig("triangle", "blue"), fig("triangle", "red", 3, 90)] : [fig("star", "yellow"), fig("star", sp.variant === "tint" ? "yellow" : "yellow")];
    case "odd":
      return sp.by === "size" ? [fig("circle", "red"), fig("square", "blue"), fig("heart", "green", 1)] : sp.by === "tint" ? [fig("circle", "blue"), fig("square", "blue"), fig("star", "red")] : [fig("circle", "red"), fig("circle", "blue"), fig("square", "green")];
    case "pattern":
      return [fig("circle", "red"), fig("square", "blue"), fig("circle", "red"), svgNode(numberSvgQ(), "fm-thumb__i")];
    case "fit":
      return [svgNode(figHoleSvg({ shape: "star", tint: "purple", size: 3 }), "fm-thumb__i"), fig("star", "yellow")];
    case "corners":
      return [svgNode(cornersSvg(sp.options > 3 ? "pentagon" : "triangle", "green", true), "fm-thumb__i fm-thumb__big")];
  }
}

const numberSvgQ = (): string =>
  `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="10" width="80" height="80" rx="18" fill="#fff" stroke="#c9b8a6" stroke-width="5" stroke-dasharray="8 8"/><text x="50" y="70" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="54" fill="#c9b8a6" text-anchor="middle">?</text></svg>`;

/** A thing measured on `dim`: value `v` of `n` (1 = least). */
export function measureNode(dim: Dim, v: number, n: number, className: string, object: string = "apple"): HTMLElement {
  if (dim === "length") return svgNode(pencilSvg(v, n, ["#3a8fd4", "#e8463a", "#5fbf4e", "#9b6cd8", "#ff8a3d"][v % 5]), `${className} fm-m--length`);
  if (dim === "height") return svgNode(firSvg(v, n), `${className} fm-m--height`);
  if (dim === "thick") return svgNode(bookSvg(v, n, ["#e8463a", "#3a8fd4", "#5fbf4e", "#9b6cd8", "#ff8a3d"][v % 5]), `${className} fm-m--thick`);
  const node = svgNode(OBJECTS[object as keyof typeof OBJECTS].svg, `${className} fm-m--size`);
  node.style.setProperty("--k", String(n <= 1 ? 1 : 0.42 + ((v - 1) / (n - 1)) * 0.58));
  return node;
}
