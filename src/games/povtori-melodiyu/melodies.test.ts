import { describe, expect, it } from "vitest";
import { BEAT_MS, KEYS, LEVELS, LEVEL_ID_LIST, WORLDS, playNote, type Melody } from "./melodies";
import { LEVEL_IDS } from "../level-ids";

const IDS = [
  "pm1", "pm2", "pm3", "pm4", "pm5", "pm6", "pm7", "pm8", "pm9", "pm10", "pm11", "pm12",
  "pm13", "pm14", "pm15", "pm16", "pm17", "pm18", "pm19", "pm20",
  "pm21", "pm22", "pm23", "pm24", "pm25",
];

/** The verified folk / public-domain table: notes, beats and titles must match exactly. */
const TABLE: Record<string, Melody[]> = {
  pm1: [
    { notes: [2, 0], beats: [2, 2] },
    { notes: [0, 2], beats: [1, 2] },
  ],
  pm2: [
    { notes: [3, 1], beats: [2, 2] },
    { notes: [0, 2, 0], beats: [1, 1, 2] },
  ],
  pm3: [
    { notes: [2, 1, 0], beats: [1, 1, 2] },
    { notes: [0, 1, 2], beats: [1, 1, 2] },
    { notes: [1, 2, 3, 2], beats: [1, 1, 1, 2] },
  ],
  pm4: [
    { notes: [0, 1, 2, 0], beats: [1, 1, 1, 1], title: "Братец Яков" },
    { notes: [2, 0, 2, 0], beats: [1, 1, 1, 2], title: "Чижик-пыжик" },
    { notes: [2, 3, 2, 0], beats: [1, 1, 1, 2] },
  ],
  pm5: [
    { notes: [2, 0, 2, 0], beats: [1, 1, 1, 2], title: "Чижик-пыжик" },
    { notes: [4, 4, 2], beats: [1, 1, 2], title: "Андрей-воробей" },
    { notes: [0, 2, 4, 2], beats: [1, 1, 1, 2] },
  ],
  pm6: [
    { notes: [4, 4, 2, 4, 4, 2], beats: [1, 1, 2, 1, 1, 2], title: "Андрей-воробей" },
    { notes: [2, 2, 3, 4], beats: [1, 1, 1, 1], title: "Ода к радости" },
    { notes: [2, 2, 2], beats: [1, 1, 2], title: "Бубенцы" },
  ],
  pm7: [
    { notes: [3, 2, 1, 0, 4, 4], beats: [0.5, 0.5, 0.5, 0.5, 1, 1], title: "Два весёлых гуся" },
    { notes: [2, 0, 2, 0, 3, 2, 1], beats: [1, 1, 1, 1, 1, 1, 2], title: "Чижик-пыжик" },
  ],
  pm8: [
    { notes: [2, 4, 0, 1, 2], beats: [1, 1, 1.5, 0.5, 2], title: "Бубенцы" },
    { notes: [4, 3, 2, 1, 0], beats: [1, 1, 1, 1, 2] },
    { notes: [3, 2, 1, 0, 4, 4], beats: [0.5, 0.5, 0.5, 0.5, 1, 2], title: "Два весёлых гуся" },
  ],
  pm9: [
    { notes: [0, 0, 4, 4, 5, 5, 4], beats: [1, 1, 1, 1, 1, 1, 2], title: "Звёздочка" },
    { notes: [0, 1, 2, 0, 0, 1, 2, 0], beats: [1, 1, 1, 1, 1, 1, 1, 1], title: "Братец Яков" },
  ],
  pm10: [
    { notes: [3, 3, 2, 2, 1, 1, 0], beats: [1, 1, 1, 1, 1, 1, 2], title: "Звёздочка" },
    { notes: [5, 5, 5, 5, 4, 3, 3, 2, 1], beats: [1, 1, 1, 1, 1, 0.5, 0.5, 1, 2], title: "Во поле берёзка стояла" },
  ],
  pm11: [
    { notes: [2, 2, 3, 4, 4, 3, 2, 1], beats: [1, 1, 1, 1, 1, 1, 1, 1], title: "Ода к радости" },
    { notes: [0, 0, 1, 2, 2, 1, 1], beats: [1, 1, 1, 1, 1.5, 0.5, 2], title: "Ода к радости (продолжение)" },
  ],
  pm12: [
    { notes: [3, 5, 5, 3, 2, 4, 4, 2], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "Два весёлых гуся" },
    { notes: [0, 0, 1, 2, 1, 0, 0], beats: [1, 1, 1, 1, 1.5, 0.5, 2], title: "Ода к радости (финал)" },
    { notes: [0, 0, 4, 4, 5, 5, 4], beats: [1, 1, 1, 1, 1, 1, 2], title: "Звёздочка" },
  ],
  pm13: [
    { notes: [2, 2, 1, 0], beats: [1, 1, 1, 2], title: "Ладушки" },
    { notes: [2, 2, 1, 0, 2, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "Ладушки (у бабушки)" },
    { notes: [2, 2, 2, 2, 2, 2, 3, 3, 4], beats: [1, 1, 1, 1, 1, 1, 1, 1, 2], title: "Петушок" },
  ],
  pm14: [
    { notes: [0, 0, 3, 3, 5, 5, 4], beats: [1, 1, 1, 1, 1, 1, 2], title: "Каравай" },
    { notes: [4, 4, 1, 4, 4, 2], beats: [1, 1, 1, 1, 1, 2], title: "Каравай (вот такой вышины)" },
    { notes: [2, 2, 1, 0, 1, 2, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 1, 1, 2], title: "Заинька" },
  ],
  pm15: [
    { notes: [2, 2, 1, 2, 3, 4], beats: [1, 1, 1, 1, 1, 2], title: "Во саду ли, в огороде" },
    { notes: [4, 4, 4, 3, 2, 1, 1], beats: [1, 1, 1, 1, 1, 1, 2], title: "Во саду ли (девица гуляла)" },
    { notes: [2, 2, 2, 1, 0], beats: [1, 1, 1, 1, 2], title: "Ах вы, сени" },
  ],
  pm16: [
    { notes: [2, 1, 0, 1, 2, 2, 2], beats: [1, 1, 1, 1, 1, 1, 2], title: "У Мэри был барашек" },
    { notes: [0, 0, 0, 1, 2], beats: [1, 1, 0.5, 0.5, 2], title: "Плыви, плыви, кораблик" },
    { notes: [2, 1, 2, 3, 4], beats: [1, 1, 1, 1, 2], title: "Плыви, плыви, кораблик (дальше)" },
  ],
  pm17: [
    { notes: [4, 5, 4, 3, 2, 3, 4], beats: [1, 1, 1, 1, 1, 1, 2], title: "Лондонский мост" },
    { notes: [2, 1, 0, 2, 1, 0], beats: [1, 1, 2, 1, 1, 2], title: "Горячие булочки" },
    { notes: [1, 1, 1, 2, 4, 4], beats: [1, 1, 2, 1, 1, 2], title: "У Мэри был барашек (дальше)" },
  ],
  pm18: [
    { notes: [4, 0, 0, 1, 2, 0, 2, 2, 1], beats: [1, 1, 1, 1, 1, 1, 1, 1, 2], title: "Янки Дудл" },
    { notes: [2, 2, 2, 2, 2, 2, 2, 4, 0], beats: [1, 1, 2, 1, 1, 2, 1, 1, 2], title: "Бубенцы звенят" },
    { notes: [4, 0, 0, 0, 1, 2, 2], beats: [1, 1, 1, 1, 1, 1, 2], title: "Паучок" },
  ],
  pm19: [
    { notes: [2, 2, 3, 4], beats: [1, 1, 1, 2], title: "Ах вы, сени (новые)" },
    { notes: [4, 4, 3, 2, 1, 0], beats: [1, 1, 1, 1, 1, 2], title: "Ах вы, сени (решетчатые)" },
    { notes: [4, 3, 2, 1, 0], beats: [1, 1, 1, 1, 2], title: "Во саду ли (румяное личко)" },
  ],
  pm20: [
    { notes: [4, 4, 2, 3, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 2], title: "Каравай (вот такой ширины)" },
    { notes: [4, 4, 4, 1, 2, 2, 1], beats: [1, 1, 1, 1, 1, 1, 2], title: "На ферме" },
    { notes: [0, 1, 2, 4, 4, 5, 4, 2, 0], beats: [1, 1, 1, 1, 1, 1, 1, 1, 2], title: "О, Сюзанна" },
  ],
  pm21: [
    { notes: [4, 2, 2, 1, 2, 0, 4], beats: [1, 1, 1, 1, 1, 1, 2], title: "В лесу родилась ёлочка" },
    { notes: [4, 2, 2, 3, 1, 4], beats: [1, 1, 1, 1, 1, 2], title: "В лесу родилась ёлочка (она росла)" },
    { notes: [4, 5, 5, 3, 3, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "В лесу родилась ёлочка (зимой и летом)" },
  ],
  pm22: [
    { notes: [3, 2, 3, 1], beats: [1, 0.5, 0.5, 1], title: "Щедрик" },
    { notes: [3, 2, 3, 1, 3, 2, 3, 1], beats: [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 2], title: "Щедрик (ещё раз)" },
    { notes: [5, 4, 5, 3], beats: [1, 0.5, 0.5, 2], title: "Щедрик (выше)" },
  ],
  pm23: [
    { notes: [4, 5, 4, 2], beats: [1.5, 0.5, 1, 2], title: "Тихая ночь" },
    { notes: [4, 5, 4, 2, 4, 5, 4, 2], beats: [1.5, 0.5, 1, 1, 1.5, 0.5, 1, 2], title: "Тихая ночь (святая ночь)" },
    { notes: [4, 2, 4, 3, 1, 0], beats: [1, 1, 1, 1, 1, 2], title: "Тихая ночь (спи)" },
  ],
  pm24: [
    { notes: [4, 0, 0, 0, 1, 2, 2, 2], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "O Tannenbaum" },
    { notes: [4, 4, 2, 5, 4, 4, 3, 3], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "O Tannenbaum (летом)" },
    { notes: [3, 3, 1, 4, 3, 3, 2, 2], beats: [1, 1, 1, 1, 1, 1, 1, 2], title: "O Tannenbaum (зимой)" },
  ],
  pm25: [
    { notes: [4, 3, 2, 1, 0, 1, 2, 0], beats: [1.5, 0.5, 1, 1, 1, 1, 1, 2], title: "Deck the Halls" },
    { notes: [1, 2, 3, 1, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 2], title: "Deck the Halls (фалла)" },
    { notes: [5, 5, 5, 5, 4, 3, 2, 1, 0], beats: [1, 1, 1, 1, 1, 1, 1, 1, 2], title: "Deck the Halls (колядка)" },
  ],
};

describe("«Повтори мелодию»: уровни и пластины", () => {
  it("ровно 25 уровней pm1…pm25 по порядку, как в общем списке id", () => {
    expect(LEVELS.map((l) => l.id)).toEqual(IDS);
    expect(LEVEL_ID_LIST).toEqual(IDS);
    expect(LEVEL_IDS["povtori-melodiyu"]).toEqual(IDS);
    expect(new Set(IDS).size).toBe(IDS.length);
  });

  it("ранние уровни pm1…pm12 стоят на прежних местах", () => {
    expect(LEVELS.slice(0, 12).map((l) => l.id)).toEqual(IDS.slice(0, 12));
  });

  it("5 миров: первые три по 4 уровня, «Песенки» — 8, «Новогодние песенки» — 5 в конце", () => {
    expect(WORLDS.map((w) => w.id)).toEqual(["utro", "raduga", "koncert", "pesenki", "novogodnie"]);
    const worldIds = new Set(WORLDS.map((w) => w.id));
    for (const level of LEVELS) expect(worldIds.has(level.world)).toBe(true);
    expect(LEVELS.filter((l) => l.world === "utro").map((l) => l.id)).toEqual(["pm1", "pm2", "pm3", "pm4"]);
    expect(LEVELS.filter((l) => l.world === "raduga").map((l) => l.id)).toEqual(["pm5", "pm6", "pm7", "pm8"]);
    expect(LEVELS.filter((l) => l.world === "koncert").map((l) => l.id)).toEqual(["pm9", "pm10", "pm11", "pm12"]);
    expect(LEVELS.filter((l) => l.world === "pesenki").map((l) => l.id)).toEqual(["pm13", "pm14", "pm15", "pm16", "pm17", "pm18", "pm19", "pm20"]);
    expect(LEVELS.filter((l) => l.world === "novogodnie").map((l) => l.id)).toEqual(["pm21", "pm22", "pm23", "pm24", "pm25"]);
  });

  it("число пластин: 4 в «Утре», 5 в «Радуге», 7 дальше, включая новогодние", () => {
    expect(LEVELS.map((l) => l.keys)).toEqual([4, 4, 4, 4, 5, 5, 5, 5, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7]);
  });

  it("у каждой новой мелодии pm13…pm25 есть название песенки", () => {
    for (const level of LEVELS.filter((l) => l.world === "pesenki" || l.world === "novogodnie")) {
      for (const melody of level.melodies) {
        expect(melody.title, level.id).toBeTruthy();
        expect(melody.title!.length).toBeGreaterThan(2);
      }
    }
  });

  it("в каждом уровне 2–3 мелодии, и они различны", () => {
    for (const level of LEVELS) {
      expect(level.melodies.length).toBeGreaterThanOrEqual(2);
      expect(level.melodies.length).toBeLessThanOrEqual(3);
      expect(new Set(level.melodies.map((m) => m.notes.join(","))).size).toBe(level.melodies.length);
    }
  });

  it("все ноты — целые индексы от 0 до keys-1 своего уровня", () => {
    for (const level of LEVELS) {
      for (const melody of level.melodies) {
        for (const note of melody.notes) {
          expect(Number.isInteger(note)).toBe(true);
          expect(note).toBeGreaterThanOrEqual(0);
          expect(note).toBeLessThan(level.keys);
        }
      }
    }
  });

  it("beats той же длины, что notes, и все длительности положительны", () => {
    for (const level of LEVELS) {
      for (const melody of level.melodies) {
        expect(melody.beats).toHaveLength(melody.notes.length);
        for (const beat of melody.beats) expect(beat).toBeGreaterThan(0);
      }
    }
  });

  it("ритм живой: во многих мелодиях длительности неравномерны, есть восьмые и половинные", () => {
    const all = LEVELS.flatMap((l) => l.melodies);
    const uneven = all.filter((m) => new Set(m.beats).size > 1);
    expect(uneven.length).toBeGreaterThanOrEqual(6);
    expect(all.some((m) => m.beats.includes(0.5))).toBe(true);
    expect(all.some((m) => m.beats.includes(2))).toBe(true);
  });

  it("первые уровни короткие для малышей, дальше мелодии растут, но остаются посильными", () => {
    for (const id of ["pm1", "pm2"]) {
      for (const melody of LEVELS.find((l) => l.id === id)!.melodies) {
        expect(melody.notes.length).toBeGreaterThanOrEqual(2);
        expect(melody.notes.length).toBeLessThanOrEqual(3);
      }
    }
    for (const id of ["pm3", "pm4"]) {
      for (const melody of LEVELS.find((l) => l.id === id)!.melodies) {
        expect(melody.notes.length).toBeLessThanOrEqual(4);
      }
    }
    for (const level of LEVELS) {
      for (const melody of level.melodies) {
        expect(melody.notes.length).toBeLessThanOrEqual(9);
        for (let i = 1; i < melody.notes.length; i++) {
          expect(Math.abs(melody.notes[i]! - melody.notes[i - 1]!)).toBeLessThanOrEqual(4);
        }
      }
    }
  });

  it("темп тёплый: четверть длится 540–580 мс (~104–112 BPM)", () => {
    expect(BEAT_MS).toBeGreaterThanOrEqual(540);
    expect(BEAT_MS).toBeLessThanOrEqual(580);
  });

  it("notes, beats и title в точности совпадают с проверенной таблицей мелодий", () => {
    for (const level of LEVELS) {
      const expected = TABLE[level.id]!;
      expect(level.melodies).toHaveLength(expected.length);
      level.melodies.forEach((melody, i) => {
        expect(melody.notes).toEqual(expected[i]!.notes);
        expect(melody.beats).toEqual(expected[i]!.beats);
        expect(melody.title).toBe(expected[i]!.title);
      });
    }
  });

  it("KEYS: 7 пластин До–Си, частоты растут, цвета и подписи уникальны", () => {
    expect(KEYS.map((k) => k.name)).toEqual(["До", "Ре", "Ми", "Фа", "Соль", "Ля", "Си"]);
    expect(KEYS.map((k) => k.freq)).toEqual([523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77]);
    for (let i = 1; i < KEYS.length; i++) expect(KEYS[i]!.freq).toBeGreaterThan(KEYS[i - 1]!.freq);
    expect(new Set(KEYS.map((k) => k.color)).size).toBe(7);
    expect(new Set(KEYS.map((k) => k.name)).size).toBe(7);
  });

  it("playNote безопасен без AudioContext и игнорирует индексы вне пластин", () => {
    expect(() => {
      playNote(-1);
      playNote(99);
      playNote(0);
      playNote(2, 0.25);
    }).not.toThrow();
  });
});
