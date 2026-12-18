/**
 * Clothes for «Одень Рыжика».
 * The fox and every piece share one 864×1152 canvas (3:4), painted for the
 * same pose. A layer is drawn where it was painted, so the clothes sit on
 * the body. Tray icons are the same pictures, cropped so each thing is easy to see.
 */

export type Weather = "sun" | "rain" | "snow" | "wind";

export type Slot = "head" | "eyes" | "neck" | "body" | "hands" | "feet" | "holds";

export type Item = {
  id: string;
  name: string;
  slot: Slot;
  weathers: Weather[];
  /** Gentle explanation when it doesn't fit the weather. */
  why: string;
};

/** Centres of the slots on the figure, in percent of the shared canvas. */
export const ANCHORS: Record<Slot, { x: number; y: number }> = {
  head: { x: 50.7, y: 20.4 },
  eyes: { x: 50.6, y: 35.8 },
  neck: { x: 50.9, y: 59.8 },
  body: { x: 51.1, y: 63.2 },
  hands: { x: 50.9, y: 72.6 },
  feet: { x: 50.4, y: 87.3 },
  holds: { x: 81.5, y: 84.1 },
};

/**
 * Draw order on the shared canvas: boots under the coat, mittens over the
 * sleeves, the scarf over the collar, glasses over the hat, the bucket last.
 */
export const LAYER: Record<Slot, number> = {
  feet: 1,
  body: 2,
  hands: 3,
  neck: 4,
  head: 5,
  eyes: 6,
  holds: 7,
};

const wearFiles = import.meta.glob<string>("./assets/wear/*.webp", { eager: true, import: "default" });
const iconFiles = import.meta.glob<string>("./assets/icons/*.webp", { eager: true, import: "default" });

function byName(files: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [path, url] of Object.entries(files)) out[path.split("/").pop()!.replace(/\.webp$/, "")] = url;
  return out;
}

const WEAR = byName(wearFiles);
const ICONS = byName(iconFiles);

export function wearUrl(id: string): string {
  const url = WEAR[id];
  if (!url) throw new Error(`Нет слоя ${id}`);
  return url;
}

export function iconUrl(id: string): string {
  const url = ICONS[id];
  if (!url) throw new Error(`Нет значка ${id}`);
  return url;
}

/** The fox plus every worn layer and tray icon for these things. */
export function clothingUrls(ids: readonly string[]): string[] {
  const urls = [wearUrl("base")];
  for (const id of ids) urls.push(wearUrl(id), iconUrl(id));
  return urls;
}

export const ITEMS: Record<string, Item> = {
  panama: {
    id: "panama",
    name: "Панамка",
    slot: "head",
    weathers: ["sun"],
    why: "Панамка — от солнышка.",
  },
  hat: {
    id: "hat",
    name: "Шапка",
    slot: "head",
    weathers: ["snow", "wind"],
    why: "Шапка — когда холодно.",
  },
  sunglasses: {
    id: "sunglasses",
    name: "Очки от солнца",
    slot: "eyes",
    weathers: ["sun"],
    why: "Тёмные очки — от яркого солнышка.",
  },
  scarf: {
    id: "scarf",
    name: "Шарф",
    slot: "neck",
    weathers: ["snow", "wind"],
    why: "Шарф — когда холодно и дует ветер.",
  },
  raincoat: {
    id: "raincoat",
    name: "Дождевик",
    slot: "body",
    weathers: ["rain"],
    why: "Дождевик — для дождя.",
  },
  jacket: {
    id: "jacket",
    name: "Тёплая куртка",
    slot: "body",
    weathers: ["snow", "wind"],
    why: "Тёплая куртка — когда холодно.",
  },
  mittens: {
    id: "mittens",
    name: "Варежки",
    slot: "hands",
    weathers: ["snow"],
    why: "Варежки — для мороза.",
  },
  rainboots: {
    id: "rainboots",
    name: "Резиновые сапоги",
    slot: "feet",
    weathers: ["rain"],
    why: "Резиновые сапоги — чтобы бегать по лужам.",
  },
  winterboots: {
    id: "winterboots",
    name: "Зимние сапожки",
    slot: "feet",
    weathers: ["snow"],
    why: "Зимние сапожки — для снега.",
  },
  sandals: {
    id: "sandals",
    name: "Сандалики",
    slot: "feet",
    weathers: ["sun"],
    why: "Сандалики — для жаркого дня.",
  },
  cap: {
    id: "cap",
    name: "Кепка",
    slot: "head",
    weathers: ["sun"],
    why: "Кепка — от солнышка.",
  },
  tshirt: {
    id: "tshirt",
    name: "Футболка",
    slot: "body",
    weathers: ["sun"],
    why: "Футболка — когда тепло.",
  },
  bucket: {
    id: "bucket",
    name: "Ведёрко",
    slot: "holds",
    weathers: ["sun"],
    why: "Ведёрко — играть в песочнице в тёплый день.",
  },
};

/** Every clothing picture in the game, so a level can open with them already decoded. */
export function allClothingUrls(): string[] {
  return clothingUrls(Object.keys(ITEMS));
}
