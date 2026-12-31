/**
 * All «Стройка» plans, assembled from the per-world payload modules. Tests
 * and the level order read this file; the game itself loads only the world
 * it needs (see meta.ts and index.ts), so the entry chunk stays small.
 */
import type { Plan } from "./meta";
import { PLANS_PLAN } from "./levels-plan";
import { PLANS_HALF } from "./levels-half";
import { PLANS_COPY } from "./levels-copy";
import { PLANS_BIG } from "./levels-big";
import { PLANS_EXTRA } from "./levels-extra";

export { worlds, type Look, type Alive, type Plan, type LevelMeta } from "./meta";

/**
 * Play order: from fewer blocks to more (levels added later sit where they
 * fit). Ids stay, so stars and opened levels are kept.
 */
const ORDER = ["s1", "s2", "s3", "s10", "s8", "s11", "s5", "s6", "s4", "s7", "s9", "h1", "h5", "h2", "h6", "h10", "h3", "h7", "h8", "h4", "c5", "c9", "c10", "c7", "c1", "c2", "c6", "c8", "c3", "c4", "b8", "b5", "b2", "b9", "b7", "b4", "b1", "b3", "b10", "b11", "b12", "b13", "b14", "b15"];
const POOL: Plan[] = [...PLANS_PLAN, ...PLANS_HALF, ...PLANS_COPY, ...PLANS_BIG, ...PLANS_EXTRA];
export const levels: Plan[] = ORDER.map((id) => ({ world: "plan", ...POOL.find((l) => l.id === id)! }));

/** How hard a plan is: blocks to place, spare blocks, and grey places (colours from elsewhere). */
export function difficulty(l: Plan): number {
  const blocks = l.pieces.filter((s) => !s.fixed).length;
  return blocks + l.extra.length + (l.look === "half" ? 5 : l.look === "copy" ? 7 : 0);
}
