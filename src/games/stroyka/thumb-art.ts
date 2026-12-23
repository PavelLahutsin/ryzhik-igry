/** Card pictures, drawn from a plan. Loads lazily with the SVG art. */
import { svgNode } from "../../shared/ui";
import { pieceSvg, place } from "./art";
import type { Plan } from "./meta";

/** The placed piece nodes of a plan (for the card thumbnail). */
export function thumbPieces(plan: Plan): HTMLElement[] {
  return plan.pieces.map((s) => {
    const n = svgNode(pieceSvg(s), `sk-piece sk-piece--${s.kind}`);
    place(n, plan, s);
    return n;
  });
}
