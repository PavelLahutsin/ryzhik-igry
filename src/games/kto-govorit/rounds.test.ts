import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createRng } from "../../shared/rng";
import { SOUND_KINDS } from "../../shared/sounds";
import { LEVEL_IDS } from "../level-ids";
import { ITEMS, LEVELS, LEVEL_ID_LIST, WORLDS, buildRound, itemsOf } from "./rounds";

const SFX_DIR = fileURLToPath(new URL("../../../public/audio/sfx/", import.meta.url));

describe("«Кто так говорит?» — уровни", () => {
  it("25 уровней kg1…kg25: старые миры по 4 уровня, «Ферма» — 5 в конце", () => {
    expect(LEVELS.map((l) => l.id)).toEqual([
      "kg1", "kg2", "kg3", "kg4", "kg5", "kg6", "kg7", "kg8", "kg9", "kg10", "kg11", "kg12",
      "kg13", "kg14", "kg15", "kg16", "kg17", "kg18", "kg19", "kg20",
      "kg21", "kg22", "kg23", "kg24", "kg25",
    ]);
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(25);
    expect(WORLDS.map((w) => w.id)).toEqual(["zveri", "transport", "dom", "les", "more", "ferma"]);
    expect(LEVELS.slice(0, 12).map((l) => l.id)).toEqual([
      "kg1", "kg2", "kg3", "kg4", "kg5", "kg6", "kg7", "kg8", "kg9", "kg10", "kg11", "kg12",
    ]);
    for (const world of WORLDS.filter((w) => w.id !== "ferma")) {
      const levels = LEVELS.filter((l) => l.world === world.id);
      expect(levels.map((l) => l.id), world.id).toHaveLength(4);
      expect(levels.map((l) => l.choices), world.id).toEqual([2, 2, 3, 4]);
      for (const level of levels) expect(level.rounds, level.id).toBe(3);
    }
    const farm = LEVELS.filter((l) => l.world === "ferma");
    expect(farm.map((l) => l.id)).toEqual(["kg21", "kg22", "kg23", "kg24", "kg25"]);
    expect(farm.map((l) => l.choices)).toEqual([2, 2, 3, 4, 4]);
    for (const level of farm) expect(level.rounds, level.id).toBe(3);
  });

  it("LEVEL_ID_LIST совпадает с LEVELS и с LEVEL_IDS «kto-govorit»", () => {
    expect(LEVEL_ID_LIST).toEqual(LEVELS.map((l) => l.id));
    expect(LEVEL_ID_LIST).toEqual(LEVEL_IDS["kto-govorit"]);
  });
});

describe("«Кто так говорит?» — предметы", () => {
  it("у каждого предмета есть картинка, название, словечко и известный звук; id не повторяются между мирами", () => {
    expect(itemsOf("zveri")).toHaveLength(8);
    expect(itemsOf("transport")).toHaveLength(6);
    expect(itemsOf("dom")).toHaveLength(6);
    expect(itemsOf("les")).toHaveLength(5);
    expect(itemsOf("more")).toHaveLength(6);
    expect(itemsOf("ferma")).toHaveLength(6);
    const all = WORLDS.flatMap((w) => itemsOf(w.id));
    expect(all).toHaveLength(37);
    expect(new Set(all.map((i) => i.id)).size).toBe(all.length);
    expect(Object.keys(ITEMS).sort()).toEqual(all.map((i) => i.id).sort());
    for (const item of all) {
      expect(item.svg, item.id).toMatch(/^<(svg|img)/);
      expect(item.name.length, item.id).toBeGreaterThan(1);
      expect(item.word.length, item.id).toBeGreaterThan(0);
      expect(SOUND_KINDS, item.id).toContain(item.sound);
    }
    expect(ITEMS.squirrel!.name).toBe("Белочка");
    expect(ITEMS.rabbit!.name).toBe("Зайка");
    expect(ITEMS.bear!.name).toBe("Мишка");
    expect(ITEMS.clock!.name).toBe("Часики");
    expect(ITEMS.clock!.word).toBe("Тик-так!");
    expect(itemsOf("les").every((item) => item.svg.startsWith("<img") || item.svg.startsWith("<svg"))).toBe(true);
  });

  it("внутри мира «Лес» и «Море» у каждой картинки свой звук — иначе нельзя понять, кто говорит", () => {
    for (const world of ["les", "more", "ferma"] as const) {
      const sounds = itemsOf(world).map((item) => item.sound);
      expect(new Set(sounds).size, world).toBe(sounds.length);
    }
  });

  it("у каждого предмета есть настоящая запись public/audio/sfx/<id>.mp3", () => {
    for (const item of Object.values(ITEMS)) {
      expect(existsSync(join(SFX_DIR, `${item.id}.mp3`)), `нет записи для ${item.id}`).toBe(true);
    }
  });
});

describe("«Кто так говорит?» — buildRound", () => {
  it("для seed 1…50, всех уровней и раундов: ровно level.choices карточек, без повторов, цель среди них, все из мира уровня", () => {
    for (const level of LEVELS) {
      const worldIds = new Set(itemsOf(level.world).map((i) => i.id));
      for (let seed = 1; seed <= 50; seed++) {
        for (let round = 0; round < level.rounds; round++) {
          const label = `${level.id} раунд ${round} seed ${seed}`;
          const { target, choices } = buildRound(level, round, createRng(seed));
          expect(choices.length, label).toBe(level.choices);
          const ids = choices.map((c) => c.id);
          expect(new Set(ids).size, label).toBe(ids.length);
          expect(ids, label).toContain(target.id);
          for (const id of ids) expect(worldIds.has(id), `${label}: ${id} не из мира ${level.world}`).toBe(true);
        }
      }
    }
  });

  it("три раунда одного уровня имеют разные цели при любом seed", () => {
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 50; seed++) {
        const targets = [0, 1, 2].map((r) => buildRound(level, r, createRng(seed)).target.id);
        expect(new Set(targets).size, `${level.id} seed ${seed}: ${targets.join(", ")}`).toBe(3);
      }
    }
  });

  it("цель не зависит от seed карточек, а один seed повторяет раунд целиком", () => {
    for (const level of LEVELS) {
      const a = buildRound(level, 0, createRng(1));
      const b = buildRound(level, 0, createRng(999));
      expect(a.target.id, level.id).toBe(b.target.id);
      const again = buildRound(level, 0, createRng(1));
      expect(again.choices.map((c) => c.id), level.id).toEqual(a.choices.map((c) => c.id));
    }
  });
});
