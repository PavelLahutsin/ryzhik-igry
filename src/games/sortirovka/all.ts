import { AFTER, levels as oldLevels, worlds as oldWorlds, type SortLevel } from "./levels";
import { EXTRA_LEVELS } from "./levels-extra";
import { FEED_LEVELS, FEED_WORLDS, type FeedLevel } from "../zveri/feed-data";
import { FEED_EXTRA } from "../zveri/feed-extra";

/** v23: every level of the game, with the new mode. */
export type AnyLevel = SortLevel | FeedLevel;
export const isFeed = (l: AnyLevel): l is FeedLevel => "animals" in l;

const inWorld = (w: string): SortLevel[] => oldLevels.filter((l) => l.world === w);
const SORT_EXTRA = new Set(EXTRA_LEVELS.map((l) => l.id));
const FEED_NEW = new Set(FEED_EXTRA.map((l) => l.id));
/** Old basket and feed routes keep their indices: new boards come after every old level. */
export const levels: AnyLevel[] = [
  ...oldLevels.filter((l) => !SORT_EXTRA.has(l.id)),
  ...FEED_LEVELS.filter((l) => !FEED_NEW.has(l.id)),
  ...oldLevels.filter((l) => SORT_EXTRA.has(l.id)),
  ...FEED_LEVELS.filter((l) => FEED_NEW.has(l.id)),
];
export const worlds = [...oldWorlds, ...FEED_WORLDS];
/** «Кто что ест?» is listed after «По цвету» and opens with «Ещё порядок»; the old worlds open as before. */
export const WORLD_ORDER = [...new Set(["colors", ...FEED_WORLDS.map((w) => w.id), ...oldLevels.map((l) => l.world!)])];
export const ALL_AFTER: Record<string, string> = {
  ...AFTER,
  [FEED_LEVELS[0]!.id]: inWorld("colors").at(-1)!.id,
  [inWorld("more")[0]!.id]: inWorld("colors").at(-1)!.id,
};
