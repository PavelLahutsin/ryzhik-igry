import type { Picture } from "./pictures";

/**
 * The finished picture as card art. Lives apart from the tracing renderer
 * so the level list never pulls the play chunk into the entry.
 */
export function thumbArt(p: Picture): string {
  const lines = p.strokes.map((d) => `<path d="${d}" fill="none" stroke="${p.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${p.fill}${lines}</svg>`;
}
