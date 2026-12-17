import { describe, expect, it } from "vitest";
import { pictureCrop } from "../game/render";
import { currentLevel, gameConfig, isUnlocked, levelPressure, levels, nextLevel, portraitSize, validateLevels, worlds } from "./levels";
import levelsJson from "./levels.json";

describe("levels.json", () => {
  it("has no problems", () => {
    expect(validateLevels()).toEqual([]);
  });

  it("has seven worlds of five levels", () => {
    expect(worlds.map((w) => w.id)).toEqual(["ryzhik", "semya", "druzya", "chudesa", "puteshestviya", "progulki", "pyostrye_dali"]);
    for (const world of worlds) expect(world.levels.length).toBe(5);
    expect(levels.length).toBe(35);
    expect(levels.map((l) => l.number)).toEqual(levels.map((_, i) => i + 1));
  });

  it("keeps the ids of the first release so old progress still counts", () => {
    const ids = levels.map((l) => l.id);
    for (const id of ["ryzhik-stoit", "ryzhik-mashet", "ryzhik-zaryadka"]) expect(ids).toContain(id);
  });

  it("introduces each new mechanic once, with an intro card, one at a time", () => {
    const seen = new Set<string>();
    for (const level of levels) {
      const things = new Set<string>(level.items ?? []);
      if (level.puddles) things.add("puddle");
      if (level.fastBees) things.add("fast");
      if (level.ladybugs) things.add("ladybug");
      if (level.spiders) things.add("spider");
      const fresh = [...things].filter((t) => !seen.has(t));
      expect(fresh.length, level.id).toBeLessThanOrEqual(1);
      if (fresh.length === 1) expect(level.intro, level.id).toBe(fresh[0]);
      fresh.forEach((t) => seen.add(t));
    }
    expect(levels[0]!.intro).toBe("howto");
  });

  it("keeps the same pictures, names and count", () => {
    expect(levels.map((level) => `${level.id}|${level.title}|${level.file}`)).toEqual([
      "ryzhik-stoit|Рыжик|ryzhik-stoit.webp",
      "ryzhik-mashet|Привет!|ryzhik-mashet.webp",
      "ryzhik-zaryadka|Зарядка|ryzhik-zaryadka.webp",
      "ryzhik-myachik|Мячик|ryzhik-myachik.webp",
      "ryzhik-zmey|Воздушный змей|ryzhik-zmey.webp",
      "mama|Мама|mama.webp",
      "papa|Папа|papa.webp",
      "bratik|Братик|bratik.webp",
      "sad|В саду|sad.webp",
      "piknik|Пикник|piknik.webp",
      "belka|Белка|belka.webp",
      "zayka|Зайка|zayka.webp",
      "mishka|Мишка|mishka.webp",
      "ezhik|Ёжик|ezhik.webp",
      "vse-vmeste|Все вместе|vse-vmeste.webp",
      "podvodny|Под водой|podvodny.svg",
      "kosmos|Космос|kosmos.svg",
      "zima|Зимний лес|zima.svg",
      "raduga|Радуга|raduga.svg",
      "zamok|Замок|zamok.svg",
      "ferma|Ферма|ferma.svg",
      "gorod|Город|gorod.svg",
      "more|У моря|more.svg",
      "park|Утиный пруд|park.svg",
      "prazdnik|Праздник|prazdnik.svg",
      "osen|Осенние тропинки|osen.svg",
      "vokzal|На вокзале|vokzal.svg",
      "kuhnya|Уютная кухня|kuhnya.svg",
      "tsirk|Полосатый цирк|tsirk.svg",
      "pustynya|Золотые дюны|pustynya.svg",
      "izba_u_beryoz|Избушка у берёз|izba_u_beryoz.svg",
      "mostik_nad_ruchyom|Мостик над ручьём|mostik_nad_ruchyom.svg",
      "zelyony_vinograd|Зелёный виноград|zelyony_vinograd.svg",
      "dvor_s_fonaryom|Двор с фонарём|dvor_s_fonaryom.svg",
      "polyot_planyora|Полёт планёра|polyot_planyora.svg",
    ]);
  });

  it("uses fewer, bigger cells once the first pictures are learned", () => {
    const opening = worlds[0]!.cols * worlds[0]!.rows;
    expect(opening).toBe(16 * 9);
    expect(worlds[1]!.cols * worlds[1]!.rows).toBe(opening);
    for (const world of worlds.slice(2)) {
      expect(world.cols * world.rows, world.id).toBeLessThan(opening);
    }
    const tail = worlds.slice(-2);
    const beforeTail = worlds[worlds.length - 3]!.cols * worlds[worlds.length - 3]!.rows;
    for (const world of tail) expect(world.cols * world.rows, world.id).toBeLessThan(beforeTail);
  });

  it("stays inside a toddler curve: small steps, no late spike", () => {
    const scores = levels.map(levelPressure);
    const early = scores.slice(0, 5).reduce((sum, n) => sum + n, 0) / 5;
    const late = scores.slice(-10).reduce((sum, n) => sum + n, 0) / 10;
    expect(late).toBeLessThanOrEqual(early + 1.25);
    for (let i = 0; i < scores.length; i++) {
      expect(scores[i], levels[i]!.id).toBeLessThanOrEqual(6.2);
      if (i === 0) continue;
      const jump = scores[i]! - scores[i - 1]!;
      expect(jump, levels[i]!.id).toBeLessThanOrEqual(1.15);
      expect(jump, levels[i]!.id).toBeGreaterThanOrEqual(-1.7);
    }
  });

  it("uses a different picture file for every level", () => {
    const raw = levelsJson as { worlds: { levels: { file: string }[] }[] };
    const files = raw.worlds.flatMap((w) => w.levels.map((l) => l.file));
    expect(new Set(files).size).toBe(files.length);
  });

  it("builds an engine config from the level and its world", () => {
    const level = levels[5]!;
    const config = gameConfig(level);
    expect(config.cols).toBe(worlds[1]!.cols);
    expect(config.rows).toBe(worlds[1]!.rows);
    expect(config.puddles).toBe(level.puddles);
    expect(config.items).toEqual(level.items);
  });
});

describe("unlocking", () => {
  it("opens the first level, then each after the previous one", () => {
    expect(isUnlocked(levels[0]!.id, [])).toBe(true);
    expect(isUnlocked(levels[1]!.id, [])).toBe(false);
    expect(isUnlocked(levels[1]!.id, [levels[0]!.id])).toBe(true);
    expect(isUnlocked("nope", [])).toBe(false);
  });

  it("opens the next world after the last level of the previous one", () => {
    const lastOfFirst = worlds[0]!.levels[4]!;
    const firstOfSecond = worlds[1]!.levels[0]!;
    expect(isUnlocked(firstOfSecond.id, [])).toBe(false);
    expect(isUnlocked(firstOfSecond.id, [lastOfFirst.id])).toBe(true);
    expect(nextLevel(lastOfFirst.id)?.id).toBe(firstOfSecond.id);
    expect(nextLevel(levels[levels.length - 1]!.id)).toBeUndefined();
  });

  it("points the child at the first unfinished level", () => {
    expect(currentLevel([])?.id).toBe(levels[0]!.id);
    expect(currentLevel([levels[0]!.id, levels[1]!.id])?.id).toBe(levels[2]!.id);
    expect(currentLevel(levels.map((l) => l.id))?.id).toBe(levels[levels.length - 1]!.id);
  });
});

describe("portrait field", () => {
  it("keeps about the same number of cells but is nearly square", () => {
    for (const [c, r] of [
      [16, 9],
      [14, 8],
      [12, 8],
    ] as const) {
      const p = portraitSize(c, r);
      expect(Math.abs(p.cols * p.rows - c * r) / (c * r)).toBeLessThan(0.06);
      expect(p.cols / p.rows).toBeGreaterThanOrEqual(0.9);
      expect(p.cols / p.rows).toBeLessThan(1.15);
    }
  });
  it("crops the middle of the picture", () => {
    expect(pictureCrop(1280, 720, 16, 9)).toEqual({ x: 0, y: 0, w: 1280, h: 720 });
    const c = pictureCrop(1280, 720, 13, 11);
    expect(c.h).toBe(720);
    expect(c.x).toBeCloseTo((1280 - c.w) / 2);
  });
});
