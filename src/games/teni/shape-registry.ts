import type { Shape } from "./shapes-lib";

/**
 * The picture art «Тени» has loaded so far. `thing()` (levels.ts) reads it
 * synchronously; the lazy pack loader and the full `shapes.ts` both fill it.
 * Keeping the art out of levels.ts lets the level list open without the whole
 * 37 KB picture set — only the packs a level needs arrive.
 */
const ART: Record<string, Shape> = {};

export function registerShapes(shapes: Record<string, Shape>): void {
  for (const id of Object.keys(shapes)) ART[id] = shapes[id]!;
}

export function getShape(id: string): Shape | undefined {
  return ART[id];
}
