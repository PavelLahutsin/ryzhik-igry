import { describe, expect, it } from "vitest";
import { KEYS, LEVELS, LEVEL_ID_LIST, WORLDS } from "./melodies";
import { LEVEL_IDS } from "../level-ids";

const IDS = ["pm1", "pm2", "pm3", "pm4", "pm5", "pm6", "pm7", "pm8", "pm9", "pm10", "pm11", "pm12"];

describe("«Повтори мелодию»: уровни и пластины", () => {
  it("ровно 12 уровней pm1…pm12 по порядку, как в общем списке id", () => {
    expect(LEVELS.map((l) => l.id)).toEqual(IDS);
    expect(LEVEL_ID_LIST).toEqual(IDS);
    expect(LEVEL_IDS["povtori-melodiyu"]).toEqual(IDS);
  });

  it("3 мира по 4 уровня, каждый уровень ссылается на существующий мир", () => {
    expect(WORLDS.map((w) => w.id)).toEqual(["utro", "raduga", "koncert"]);
    const worldIds = new Set(WORLDS.map((w) => w.id));
    for (const level of LEVELS) expect(worldIds.has(level.world)).toBe(true);
    expect(LEVELS.filter((l) => l.world === "utro").map((l) => l.id)).toEqual(["pm1", "pm2", "pm3", "pm4"]);
    expect(LEVELS.filter((l) => l.world === "raduga").map((l) => l.id)).toEqual(["pm5", "pm6", "pm7", "pm8"]);
    expect(LEVELS.filter((l) => l.world === "koncert").map((l) => l.id)).toEqual(["pm9", "pm10", "pm11", "pm12"]);
  });

  it("число пластин: 4 в «Утре», 5 в «Радуге», 7 в «Концерте»", () => {
    expect(LEVELS.map((l) => l.keys)).toEqual([4, 4, 4, 4, 5, 5, 5, 5, 7, 7, 7, 7]);
  });

  it("в каждом уровне 2–3 мелодии, и они различны", () => {
    for (const level of LEVELS) {
      expect(level.melodies.length).toBeGreaterThanOrEqual(2);
      expect(level.melodies.length).toBeLessThanOrEqual(3);
      expect(new Set(level.melodies.map((m) => m.join(","))).size).toBe(level.melodies.length);
    }
  });

  it("длины мелодий заданы по уровням и не убывают", () => {
    const expected = [2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5];
    LEVELS.forEach((level, i) => {
      for (const melody of level.melodies) expect(melody.length).toBe(expected[i]);
    });
    const lengths = LEVELS.map((l) => l.melodies[0]!.length);
    for (let i = 1; i < lengths.length; i++) expect(lengths[i]!).toBeGreaterThanOrEqual(lengths[i - 1]!);
  });

  it("все ноты — целые индексы от 0 до keys-1 своего уровня", () => {
    for (const level of LEVELS) {
      for (const melody of level.melodies) {
        for (const note of melody) {
          expect(Number.isInteger(note)).toBe(true);
          expect(note).toBeGreaterThanOrEqual(0);
          expect(note).toBeLessThan(level.keys);
        }
      }
    }
  });

  it("KEYS: 7 пластин До–Си, частоты растут, цвета и подписи уникальны", () => {
    expect(KEYS.map((k) => k.name)).toEqual(["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си"]);
    expect(KEYS.map((k) => k.freq)).toEqual([523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77]);
    for (let i = 1; i < KEYS.length; i++) expect(KEYS[i]!.freq).toBeGreaterThan(KEYS[i - 1]!.freq);
    expect(new Set(KEYS.map((k) => k.color)).size).toBe(7);
    expect(new Set(KEYS.map((k) => k.name)).size).toBe(7);
  });
});
