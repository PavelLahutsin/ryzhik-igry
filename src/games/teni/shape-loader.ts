import { withArt } from "../../shared/art";
import { SHAPE_GROUP } from "./shape-meta";
import { registerShapes } from "./shape-registry";
import type { Shape, ShapeGroup } from "./shapes-lib";

/**
 * Each group of pictures is its own chunk. «Тени» loads only the groups a
 * level actually shows; once a group arrived it stays for the session. A
 * failed load is not cached, so «Ещё раз» can try again.
 */
const PACKS: Record<ShapeGroup, () => Promise<Record<string, Shape>>> = {
  animals: () => import("./shapes-animals").then((m) => m.ANIMALS),
  toys: () => import("./shapes-toys").then((m) => m.TOYS),
  food: () => import("./shapes-food").then((m) => m.FOOD),
  transport: () => import("./shapes-transport").then((m) => m.TRANSPORT),
  home: () => import("./shapes-home").then((m) => m.HOME),
  nature: () => import("./shapes-nature").then((m) => m.NATURE),
};

const pending = new Map<ShapeGroup, Promise<void>>();

function loadPack(group: ShapeGroup): Promise<void> {
  let p = pending.get(group);
  if (!p) {
    p = PACKS[group]()
      .then((rec) => {
        withArt(rec);
        registerShapes(rec);
      })
      .catch((err: unknown) => {
        pending.delete(group);
        throw err;
      });
    pending.set(group, p);
  }
  return p;
}

/** The base id of a picture key ("ball@s" → "ball"). */
const base = (key: string): string => (key.endsWith("@s") ? key.slice(0, -2) : key);

/**
 * Load just the packs the given picture ids need. Objects and characters
 * (char:…) are not in the packs and need no load. Resolves when every needed
 * picture is registered; rejects if a chunk could not load.
 */
export function loadShapesFor(ids: readonly string[]): Promise<void> {
  const groups = new Set<ShapeGroup>();
  for (const key of ids) {
    const group = SHAPE_GROUP[base(key)];
    if (group) groups.add(group);
  }
  return Promise.all([...groups].map(loadPack)).then(() => undefined);
}
