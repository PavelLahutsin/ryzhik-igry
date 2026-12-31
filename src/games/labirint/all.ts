import { levels as oldLevels, worlds as oldWorlds, type LabLevel } from "./levels";
import { EXTRA_LEVELS } from "./levels-extra";
import { ARROW_LEVELS, ARROW_WORLDS, type ArrowLevel } from "./arrows-data";

/** v23: every level of the game, with the new mode. */
export type AnyLevel = LabLevel | ArrowLevel;
export const isArrows = (l: AnyLevel): l is ArrowLevel => "solution" in l;

const inWorld = (w: string): LabLevel[] => oldLevels.filter((l) => l.world === w);
const EXTRA_IDS = new Set(EXTRA_LEVELS.map((l) => l.id));
/** Old maze and arrow routes keep their indices: new mazes come after every old level. */
export const levels: AnyLevel[] = [
  ...oldLevels.filter((l) => !EXTRA_IDS.has(l.id)),
  ...ARROW_LEVELS,
  ...oldLevels.filter((l) => EXTRA_IDS.has(l.id)),
];
export const worlds = [...oldWorlds, ...ARROW_WORLDS];
/** «Дорожка стрелками» is listed after «Домой» and opens with «В гости»; the old worlds open as before. */
export const WORLD_ORDER = [...new Set(["home", ...ARROW_WORLDS.map((w) => w.id), ...oldLevels.map((l) => l.world!)])];
export const ALL_AFTER: Record<string, string> = {
  [ARROW_LEVELS[0]!.id]: inWorld("home").at(-1)!.id,
  [inWorld("guests")[0]!.id]: inWorld("home").at(-1)!.id,
};
