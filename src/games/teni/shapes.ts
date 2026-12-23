/**
 * Extra flat pictures for «Тени» (viewBox 0 0 100 100). The full set is composed
 * from the lazy group packs; games that need every picture (zveri, tapni,
 * sortirovka, stikery, bukvy) import SHAPES here, while «Тени» itself loads only
 * the packs a level needs (see shape-loader.ts).
 */
import { withArt } from "../../shared/art";
import { registerShapes } from "./shape-registry";
import { ANIMALS } from "./shapes-animals";
import { TOYS } from "./shapes-toys";
import { FOOD } from "./shapes-food";
import { TRANSPORT } from "./shapes-transport";
import { HOME } from "./shapes-home";
import { NATURE } from "./shapes-nature";
import type { Shape, ShapeGroup } from "./shapes-lib";

export type { Shape, ShapeGroup };

export const SHAPES: Record<string, Shape> = {
  ...ANIMALS,
  ...TOYS,
  ...FOOD,
  ...TRANSPORT,
  ...HOME,
  ...NATURE,
};

// v29: every shape that has a soft painted picture shows it instead of the flat SVG.
withArt(SHAPES);
registerShapes(SHAPES);

export { TWINS } from "./twins";
