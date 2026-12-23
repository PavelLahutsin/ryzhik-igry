import { artImg, hasArt } from "../../shared/art";
import { OBJECTS, type ObjectId } from "../../shared/objects";
import type { LevelMeta } from "./meta";

const WARN = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M50 12 L90 84 H10 Z" fill="#ffc94a" stroke="#3b2e25" stroke-width="5" stroke-linejoin="round"/><path d="M50 38 V60" stroke="#3b2e25" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="72" r="5" fill="#3b2e25"/></svg>`;

// The same painted-picture fallbacks the tool art uses, for the level icons.
const TOOL_PIC: Record<string, string> = { light: "flashlight", scarf: "scarf", bucket: "bucket" };

/** Small card art for the picker and the level list — no heavy scene needed. */
export function thumbArt(level: LevelMeta): string {
  if (level.kind === "shop") return OBJECTS[level.icon as ObjectId]?.svg ?? WARN;
  if (level.kind === "safety") return WARN;
  const pic = hasArt(`pt-${level.icon}`) ? `pt-${level.icon}` : TOOL_PIC[level.icon];
  return pic && hasArt(pic) ? artImg(pic) : WARN;
}
