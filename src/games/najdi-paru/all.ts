import { levels as oldLevels, worlds as oldWorlds, type ParaLevel } from "./levels";
import { EXTRA_LEVELS, MORE_LEVELS } from "./levels-extra";
import { NEW_LEVELS, NEW_WORLDS, type NewLevel } from "../zveri/guests-data";
import { GUESTS_EXTRA } from "../zveri/guests-extra";

/** v23: every level of the game, with the new mode. */
export type AnyLevel = ParaLevel | NewLevel;
export const isGuests = (l: AnyLevel): l is NewLevel => "pool" in l;

const inWorld = (w: string): ParaLevel[] => oldLevels.filter((l) => l.world === w);
const PAIR_EXTRA = new Set([...EXTRA_LEVELS, ...MORE_LEVELS].map((l) => l.id));
const GUEST_EXTRA = new Set(GUESTS_EXTRA.map((l) => l.id));
/** Old pair and guest routes keep their indices: new boards come after every old level. */
export const levels: AnyLevel[] = [
  ...oldLevels.filter((l) => !PAIR_EXTRA.has(l.id)),
  ...NEW_LEVELS.filter((l) => !GUEST_EXTRA.has(l.id)),
  ...EXTRA_LEVELS,
  ...NEW_LEVELS.filter((l) => GUEST_EXTRA.has(l.id)),
  ...MORE_LEVELS,
];
export const worlds = [...oldWorlds, ...NEW_WORLDS];
/** «Кто новенький?» is listed after «Семья и друзья» and opens with «Весёлые пары»; the old worlds open as before. */
export const WORLD_ORDER = [...new Set(["family", ...NEW_WORLDS.map((w) => w.id), ...oldLevels.map((l) => l.world!)])];
export const ALL_AFTER: Record<string, string> = {
  [NEW_LEVELS[0]!.id]: inWorld("family").at(-1)!.id,
  [inWorld("fun")[0]!.id]: inWorld("family").at(-1)!.id,
};
