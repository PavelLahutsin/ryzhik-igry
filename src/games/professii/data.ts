import { doctor } from "./data/doctor";
import { fire } from "./data/fire";
import { shop } from "./data/shop";
import { shopExtra } from "./data/shop-extra";
import { safety } from "./data/safety";
import type { Scenario } from "./types";

export type { GuidedLevel, SafetyLevel, Scenario, SceneId, ShopLevel } from "./types";
export { worlds } from "./meta";

/** Every level in play order. The entry uses meta.ts; this full set is for the
 * tests and for anything that needs the whole curriculum at once. */
/** New shop rounds sit after the old list so play/<n> links keep their levels. */
export const levels: Scenario[] = [...doctor, ...fire, ...shop, ...safety, ...shopExtra];

// The play tests mount a level synchronously through `mount`, so the play
// modules (and their art) must already be in that test graph. Pulling them in
// here warms them; the app entry instead loads them per job via dynamic import.
import "./play/steps";
import "./play/shop";
import "./play/safety";
