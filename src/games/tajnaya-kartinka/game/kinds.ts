/** Helpers (улучшатели) that appear on the field. Kept apart from the engine
 * so the start screen and level data can name them without loading the engine. */
export type ItemKind = "heart" | "snail" | "honey" | "shield" | "star";
export const ITEM_KINDS: readonly ItemKind[] = ["heart", "snail", "honey", "shield", "star"];

/** How long each helper works, in seconds. */
export const EFFECT_TIME = {
  snail: 7,
  honey: 5,
  shield: 8,
} as const;

/** Seconds an uncollected helper stays on the field. */
export const ITEM_TTL = 14;
/** Default pause between helpers. */
export const ITEM_EVERY = 7;
/** Seconds after a ladybug bump when she cannot bump again. */
export const LADYBUG_COOLDOWN = 1.6;
