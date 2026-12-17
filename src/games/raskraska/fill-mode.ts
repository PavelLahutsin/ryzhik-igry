/**
 * «Только заливка» for the youngest. A short tap fills the region under the
 * finger with the chosen colour. A drag does not leave a brush stroke.
 * The bucket tool already works this way; the parent switch forces it even
 * if a brush was selected.
 */

export type PointerAction = "fill" | "stroke" | "ignore";

export function pointerAction(input: {
  fillOnly: boolean;
  tool: string;
  /** The finger moved farther than a tap. */
  dragged: boolean;
  /** A second finger is down: pinch and pan, never paint. */
  pinched: boolean;
}): PointerAction {
  if (input.pinched) return "ignore";
  if (input.fillOnly || input.tool === "fill") return input.dragged ? "ignore" : "fill";
  return "stroke";
}
