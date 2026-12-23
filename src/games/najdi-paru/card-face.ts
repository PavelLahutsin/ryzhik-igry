import { el } from "../../shared/dom";
import { svgNode } from "../../shared/ui";
import { FACE_COLORS, face, type ParaLevel } from "./levels";

/** The face a level card shows: the first picture, a number or a shadow. */
export function thumbFace(level: ParaLevel): string {
  if (level.mode === "count") return `many:${level.faces[0]!}:3`;
  if (level.mode === "shadow") return `shadow:${level.faces[0]!}`;
  return level.faces[0]!;
}

/** One card face (or level-card picture). Shared by the list and the board. */
export function faceNode(key: string, className = "np-face"): HTMLElement {
  const f = face(key);
  const box = el("span", { class: `${className} is-${f.kind}` });
  box.style.background = FACE_COLORS[key] ?? "#fffcf7";
  if (f.kind === "character") {
    box.append(el("img", { attrs: { src: f.src, alt: "", draggable: "false" } }));
  } else if (f.kind === "number") {
    box.append(el("b", { class: "np-num", text: String(f.n) }));
  } else if (f.kind === "many") {
    box.dataset.n = String(f.n);
    for (let i = 0; i < f.n; i++) box.append(svgNode(f.svg));
  } else {
    box.append(svgNode(f.svg));
  }
  return box;
}
