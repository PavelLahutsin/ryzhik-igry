/**
 * All «По точкам» pictures, assembled from the per-world payload modules.
 * Tests and the level list read this file; the game itself loads only the
 * world it needs (see meta.ts and index.ts), so the entry chunk stays small.
 */
import { inWorldOrder } from "../../shared/order";
import { WORLD_ORDER, type DotPicture } from "./meta";
import { TEN } from "./levels-ten";
import { MORE } from "./levels-more";
import { FUN } from "./levels-fun";
import { DOWN } from "./levels-down";
import { SKIP } from "./levels-skip";
import { ABC } from "./levels-abc";
import { BIG } from "./levels-big";
import { EXTRA } from "./levels-extra";

export { worlds, WORLD_ORDER, type Alive, type Count, type DotPicture, type LevelMeta } from "./meta";

const ALL: DotPicture[] = [...TEN, ...MORE, ...FUN, ...DOWN, ...SKIP, ...ABC, ...BIG, ...EXTRA];

/** Worlds go from easy to hard (tests check the mean difficulty rises world by world). */
export const levels: DotPicture[] = inWorldOrder(ALL, WORLD_ORDER);
