import { describe, expect, it } from "vitest";
import { SOUND_KINDS } from "../../shared/sounds";
import { allFinds, SCENES, TOYS } from "./scenes";

describe("«Мир звуков»", () => {
  it("has one theme per tab (pets, insects, birds, vehicles, kitchen, garden, nature, sea, party), 7–8 things each, all drawn and with a sound", () => {
    expect(SCENES.map((s) => s.title)).toEqual(["Домашние", "Насекомые", "Птицы", "Транспорт", "Кухня", "Огород", "Природа", "Море", "Праздник", "Лес", "Ферма", "Зима", "Цирк", "Забавы"]);
    expect(new Set(SCENES.map((s) => s.title)).size).toBe(SCENES.length);
    expect(SCENES.map((s) => s.title), "the toys tab is «Игрушки»").not.toContain("Игрушки");
    for (const s of SCENES) {
      expect(s.spots.length, s.id).toBeGreaterThanOrEqual(7);
      expect(s.spots.length, s.id).toBeLessThanOrEqual(8);
      expect(new Set(s.spots.map((p) => p.id)).size).toBe(s.spots.length);
    }
    for (const p of [...SCENES.flatMap((s) => s.spots), ...TOYS]) {
      expect(p.svg, p.id).toMatch(/^<(svg|img)/);
      expect(SOUND_KINDS, p.id).toContain(p.sound);
      expect(p.word.length, p.id).toBeLessThan(16);
      expect(p.name.length, p.id).toBeGreaterThan(2);
    }
  });
  it("spots do not overlap and stay inside the scene", () => {
    for (const s of SCENES) {
      for (const p of s.spots) {
        expect(p.x).toBeGreaterThanOrEqual(15);
        expect(p.x).toBeLessThanOrEqual(85);
        expect(p.y).toBeGreaterThanOrEqual(15);
        expect(p.y).toBeLessThanOrEqual(85);
      }
      for (const a of s.spots) for (const b of s.spots) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), `${s.id} ${a.id}/${b.id}`).toBeGreaterThan(20);
    }
  });
  it("keeps each theme to its kind: pets, insects, birds, vehicles, garden food, farm tools", () => {
    const byId = Object.fromEntries(SCENES.map((s) => [s.id, s.spots.map((p) => p.id)]));
    for (const pet of ["cat", "dog", "rabbit", "hen", "pig", "sheep", "horse", "mouse"]) expect(byId.zhivotnye, pet).toContain(pet);
    for (const bug of ["butterfly", "bee", "bumblebee", "beetle", "ladybug", "cricket", "snail"]) expect(byId.nasekomye, bug).toContain(bug);
    for (const bird of ["bird", "owl", "titmouse", "parrot", "duck", "bird2", "rooster", "penguin"]) expect(byId.pticy, bird).toContain(bird);
    for (const vehicle of ["car", "bus", "train", "tractor", "bicycle", "plane", "boat"]) expect(byId.transport, vehicle).toContain(vehicle);
    for (const crop of ["farmCarrot", "farmGrain", "corn", "pumpkin", "potato", "tomato", "cucumber", "radish"]) expect(byId.ogorod, crop).toContain(crop);
    for (const tool of ["farmBell", "farmBucket", "farmWateringCan", "farmBroom", "farmGate", "fence", "barn", "wickerBasket"]) expect(byId.ferma, tool).toContain(tool);
    expect(byId.kuhnya).toContain("cheese");
    expect(byId.ferma).not.toContain("farmCheese");
    expect(byId.ferma).not.toContain("farmCarrot");
    expect(byId.ferma).not.toContain("farmGrain");
    const petSounds = ["meow", "woof", "cluck", "oink", "baa", "neigh"];
    for (const s of SCENES) if (s.id !== "zhivotnye") for (const p of s.spots) {
      if (s.id === "pticy" && p.sound === "cluck") continue; // rooster
      expect(petSounds, `${s.id}:${p.id}`).not.toContain(p.sound);
    }
    const bugSounds = ["bee", "cricket"];
    for (const s of SCENES) if (s.id !== "nasekomye") for (const p of s.spots) expect(bugSounds, `${s.id}:${p.id}`).not.toContain(p.sound);
    // Winter finch stays in «Зима»; other birds are in «Птицы».
    for (const s of SCENES) if (!["pticy", "zima"].includes(s.id)) for (const p of s.spots) expect(p.sound, `${s.id}:${p.id}`).not.toBe("tweet");
    const pets = new Set(byId.zhivotnye);
    for (const s of SCENES) if (s.id !== "zhivotnye") for (const p of s.spots) expect(pets.has(p.id), `${s.id}:${p.id}`).toBe(false);
  });
  it("counts every thing once for the home tile", () => {
    const all = allFinds();
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(SCENES.reduce((n, s) => n + s.spots.length, 0) + TOYS.length);
  });
});
