import { character } from "./assets";
import { el } from "./dom";
import { svgNode } from "./ui";
import { OBJECTS, type ObjectId } from "./objects";
import { platform } from "./platform";

/**
 * Sticker album: stars from all games open stickers one by one. The first
 * comes with the very first won level, then every few stars one more.
 */
export type Sticker = { id: string; name: string } & ({ obj: ObjectId } | { char: string });

const CHARS: Array<[string, string]> = [
  ["ryzhik", "Рыжик"],
  ["mama", "Мама"],
  ["papa", "Папа"],
  ["belka", "Белочка"],
  ["ezhik", "Ёжик"],
  ["mishka", "Мишка"],
];
const OBJ_ORDER: ObjectId[] = [
  "apple", "ball", "sun", "balloon", "flower", "fish", "car", "star", "mushroom", "boat",
  "kite", "umbrella", "house", "carrot", "cherry", "pear", "banana", "leaf", "drop", "cube", "cup",
];

/** Characters are spread among the things so a new friend comes now and then. */
export const STICKERS: Sticker[] = (() => {
  const out: Sticker[] = [];
  const chars = [...CHARS];
  OBJ_ORDER.forEach((o, i) => {
    if (i % 4 === 1 && chars.length) {
      const [id, name] = chars.shift()!;
      out.push({ id: `char-${id}`, name, char: id });
    }
    out.push({ id: o, name: OBJECTS[o].name, obj: o });
  });
  for (const [id, name] of chars) out.push({ id: `char-${id}`, name, char: id });
  return out;
})();

/** Stars needed for sticker k (0-based): 3, 8, 13, … */
export const starsFor = (k: number): number => 3 + 5 * k;

export function earned(stars: number): number {
  if (stars < 3) return 0;
  return Math.min(STICKERS.length, Math.floor((stars - 3) / 5) + 1);
}

export function stickerArt(s: Sticker, cls = "sticker__art"): Element {
  return "obj" in s
    ? svgNode(OBJECTS[s.obj].svg, cls)
    : el("img", { class: cls, attrs: { src: character(s.char), alt: "", draggable: "false" } });
}

export async function totalStars(): Promise<number> {
  const { games } = await import("../games/registry");
  const all = await Promise.all(games.map((g) => g.summary().catch(() => null)));
  return all.reduce((sum, s) => sum + (s && s.unit === "stars" ? s.got : 0), 0);
}

const KEY = "stickers";

// A temporary summary failure or resetting one game must not revoke an award.
// Old installations only have `shown`, which is also proof of ownership.
type Album = { shown: number; have: number };
let pending = Promise.resolve();
function updateAlbum(stars: number, shown = 0): Promise<Album> {
  const result = pending.then(async () => {
    const old = await platform.storage.get<Partial<Album>>(KEY);
    const seen = Math.max(old?.shown ?? 0, shown);
    const have = Math.min(STICKERS.length, Math.max(seen, old?.have ?? 0, earned(stars)));
    const state = { have, shown: seen };
    if (have !== old?.have || seen !== old?.shown) await platform.storage.set(KEY, state);
    return state;
  });
  pending = result.then(() => undefined, () => undefined);
  return result;
}

export async function albumProgress(): Promise<Album & { stars: number }> {
  const stars = await totalStars().catch(() => 0);
  return { stars, ...await updateAlbum(stars).catch(() => ({ have: earned(stars), shown: 0 })) };
}

export async function newStickers(): Promise<Sticker[]> {
  const { shown, have } = await albumProgress();
  return STICKERS.slice(shown, have);
}

/** Acknowledge only after the praise card is in the document. */
export async function markStickerShown(sticker: Sticker): Promise<void> {
  await updateAlbum(0, STICKERS.findIndex((s) => s.id === sticker.id) + 1);
}
