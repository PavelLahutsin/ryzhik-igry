/**
 * Release safety net: every play route points at a level, ids stay unique
 * inside a game, and every picture or sound named by level data is a real file.
 */
import { existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { games } from "./registry";
import { LEVEL_IDS } from "./level-ids";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

const MEDIA = /\.(webp|png|svg|jpe?g|gif|mp3|ogg|wav|m4a)(?:\?|$)/i;

/** Vite asset URLs and public paths that the built site can serve. */
const assetUrls = import.meta.glob<string>(
  [
    "../**/*.{webp,png,svg,jpg,jpeg,gif,mp3,ogg,wav}",
    "../../public/**/*.{webp,png,svg,jpg,jpeg,gif,mp3,ogg,wav}",
  ],
  { eager: true, query: "?url", import: "default" },
);

const globUrls = new Set(Object.values(assetUrls));
const globNames = new Set(
  Object.keys(assetUrls).map((path) => path.split("/").pop()!.replace(/\?.*$/, "")),
);

function fileOnDisk(url: string): boolean {
  const clean = url.split("?")[0]!.split("#")[0]!;
  if (clean.startsWith("data:") || clean.startsWith("blob:")) return true;
  const name = clean.split("/").pop() ?? "";
  if (globUrls.has(url) || globUrls.has(clean) || (name && globNames.has(name))) return true;
  const candidates = [
    join(root, clean.replace(/^\//, "")),
    join(root, "public", clean.replace(/^\//, "")),
    join(root, "src", clean.replace(/^\//, "")),
  ];
  return candidates.some((path) => existsSync(path));
}

function collectUrls(value: unknown, out: Set<string>, seen = new Set<unknown>()): void {
  if (typeof value === "string") {
    if (MEDIA.test(value) && !value.trimStart().startsWith("<")) out.add(value);
    return;
  }
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) collectUrls(item, out, seen);
    return;
  }
  for (const item of Object.values(value as Record<string, unknown>)) collectUrls(item, out, seen);
}

type LevelRow = { id: string };

async function levelsOf(id: string): Promise<LevelRow[] | null> {
  switch (id) {
    case "risovalka":
      return (await import("./risovalka/pictures")).levels;
    case "tochki":
      return (await import("./tochki/levels")).levels;
    case "professii":
      return (await import("./professii/meta")).levels;
    case "stroyka":
      return (await import("./stroyka/meta")).LEVEL_META;
    case "formy":
      return (await import("./formy/levels")).levels;
    case "mozaika":
      return (await import("./mozaika/levels")).levels;
    case "sliyanie":
      return (await import("./sliyanie/levels")).levels;
    case "najdi-paru":
      return (await import("./najdi-paru/all")).levels;
    case "teni":
      return (await import("./teni/levels")).levels;
    case "odezhda":
      return (await import("./odezhda/levels")).levels;
    case "sortirovka":
      return (await import("./sortirovka/all")).levels;
    case "labirint":
      return (await import("./labirint/all")).levels;
    case "bukvy":
      return (await import("./bukvy/all")).allLevels;
    case "kto-govorit":
      return (await import("./kto-govorit/rounds")).LEVELS;
    case "povtori-melodiyu":
      return (await import("./povtori-melodiyu/melodies")).LEVELS;
    case "lopni-puzyriki":
      return (await import("./lopni-puzyriki/bubbles")).LEVELS;
    case "tajnaya-kartinka":
      return (await import("./tajnaya-kartinka/data/levels")).levels;
    default:
      return null;
  }
}

/** Games whose child opens level n at #/<game>/play/<n>. */
const PLAY_ROUTE = new Set([
  "risovalka",
  "tochki",
  "professii",
  "stroyka",
  "formy",
  "mozaika",
  "sliyanie",
  "najdi-paru",
  "teni",
  "odezhda",
  "sortirovka",
  "labirint",
  "bukvy",
  "kto-govorit",
  "povtori-melodiyu",
  "lopni-puzyriki",
]);

describe("registry routes and level files", () => {
  it("lists every game once", () => {
    const ids = games.map((game) => game.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("sliyanie");
  });

  it("keeps level ids unique inside each game", async () => {
    for (const game of games) {
      const levels = await levelsOf(game.id);
      let ids = levels ? levels.map((level) => level.id) : [...(LEVEL_IDS[game.id] ?? [])];
      if (game.id === "zima") ids = (await import("./zima/modes")).modes.map((mode) => mode.id);
      if (game.id === "raskraska") {
        const { catalog } = await import("./raskraska/data/albums");
        ids = catalog.albums.flatMap((album) => album.pictures.map((picture) => picture.id));
      }
      if (game.id === "stikery") ids = ["picture"];
      expect(ids.length, game.id).toBeGreaterThan(0);
      expect(new Set(ids).size, game.id).toBe(ids.length);
    }
  });

  it("resolves every #/<game>/play/<n> to a level", async () => {
    for (const id of PLAY_ROUTE) {
      const levels = await levelsOf(id);
      expect(levels, id).not.toBeNull();
      for (let n = 1; n <= levels!.length; n++) {
        const level = levels![n - 1];
        expect(level, `#/${id}/play/${n}`).toBeTruthy();
        expect(level!.id, `#/${id}/play/${n}`).toBeTruthy();
      }
      expect(levels![levels!.length], `#/${id}/play/${levels!.length + 1}`).toBeUndefined();
    }
  });

  it("resolves «Тайная картинка» levels by id", async () => {
    const { levels } = await import("./tajnaya-kartinka/data/levels");
    for (const level of levels) {
      expect(level.image, level.id).toBeTruthy();
      expect(fileOnDisk(level.image), `${level.id} ${level.file}`).toBe(true);
    }
  });

  it("finds every picture and sound named by level data", async () => {
    const missing: string[] = [];
    const check = (game: string, urls: Iterable<string>): void => {
      for (const url of urls) {
        if (!fileOnDisk(url)) missing.push(`${game}: ${url}`);
      }
    };

    const mozaika = await import("./mozaika/levels");
    for (const level of mozaika.levels) {
      check("mozaika", [mozaika.pictureUrl(level)]);
      if (level.extra) {
        const url = level.drawn
          ? (await import("../shared/assets")).scene(level.extra.from)
          : (await import("../shared/assets")).picture(level.extra.from);
        check("mozaika", [url]);
      }
    }

    const raskraska = await import("./raskraska/data/albums");
    for (const album of raskraska.catalog.albums.filter((item) => item.available)) {
      for (const picture of album.pictures) {
        const art = raskraska.artFor(picture.id);
        expect(art, picture.id).not.toBeNull();
        check("raskraska", [art!.svg, art!.png].filter((url): url is string => Boolean(url)));
      }
    }

    const lullabies = await import("./raskraska/data/lullabies");
    const listed = (await import("./raskraska/data/lullabies.json")).default as Array<{ id: string; file: string }>;
    for (const row of listed) {
      const found = lullabies.lullabies.find((item) => item.id === row.id);
      expect(found, `колыбельная ${row.id}`).toBeTruthy();
      check("lullabies", [found!.url]);
    }

    for (const game of games) {
      const levels = await levelsOf(game.id);
      if (!levels) continue;
      const urls = new Set<string>();
      collectUrls(levels, urls);
      check(game.id, urls);
    }

    expect(missing).toEqual([]);
  });

  it("imports «Вырасти сад» and «Колыбельные»", async () => {
    const garden = await import("./sliyanie");
    const songs = await import("./raskraska/data/lullabies");
    expect(typeof garden.mount).toBe("function");
    expect(Array.isArray(songs.lullabies)).toBe(true);
  });
});

/** Keep the disk walk honest if a glob misses a public audio folder. */
describe("public audio folder", () => {
  it("is readable", () => {
    expect(readdirSync(join(root, "public/audio")).length).toBeGreaterThan(0);
  });
});
