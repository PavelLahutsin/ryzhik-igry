import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { voiceIdFor } from "../../shared/voice-lines";
import { addToTool, allFinds, cook, dishName, GUESTS, INGREDIENT_IDS, INGREDIENTS, mixColor, REACTIONS, SAY, stepHint, taste, type Dish } from "./logic";

const raw = (id: Dish["parts"][number]): Dish => ({ parts: [id], ops: [] });

describe("kuhnya", () => {
  it("guests love their favourites", () => {
    expect(taste("mishka", { parts: ["berries", "honey"], ops: ["blend"] })).toBe("love");
    expect(taste("ezhik", { parts: ["mushroom"], ops: ["cut"] })).toBe("love");
    expect(taste("ryzhik", raw("apple"))).toBe("yum");
  });
  it("some things must be cooked", () => {
    expect(taste("mama", raw("potato"))).toBe("raw");
    expect(taste("mama", { parts: ["potato"], ops: ["boil"] })).toBe("love");
  });
  it("frying twice burns", () => {
    const once = cook([raw("egg")], "fry")!;
    const twice = cook([once], "fry")!;
    expect(taste("mishka", once)).not.toBe("burnt");
    expect(taste("mishka", twice)).toBe("burnt");
  });
  it("funny reactions: sour, spicy, fish smoothie", () => {
    expect(taste("ryzhik", raw("lemon"))).toBe("sour");
    expect(taste("ryzhik", { parts: ["lemon", "banana"], ops: ["blend"] })).not.toBe("sour");
    expect(taste("mama", raw("pepper"))).toBe("spicy");
    expect(taste("ryzhik", { parts: ["fish", "banana"], ops: ["boil", "blend"] })).toBe("yuck");
  });
  it("tools take a limited number of things", () => {
    expect(addToTool([raw("apple")], raw("pear"), "cut")).toBeNull();
    expect(addToTool([raw("apple")], raw("pear"), "blend")).toHaveLength(2);
    const soup = cook([raw("carrot"), raw("potato")], "boil")!;
    expect(dishName(soup)).toBe("Суп");
    expect(soup.parts).toEqual(["carrot", "potato"]);
  });
  it("mixes colours and has words for everything", () => {
    expect(mixColor(["apple"])).toBe("#f2c14e");
    expect(mixColor(["apple", "berries"])).toMatch(/^#[0-9a-f]{6}$/);
    for (const r of REACTIONS) expect(SAY[r].length).toBeGreaterThan(0);
    expect(allFinds()).toHaveLength(Object.keys(GUESTS).length * REACTIONS.length);
    expect(INGREDIENT_IDS).toHaveLength(14);
  });
  it("keeps a large scrolling pantry for every product", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain("clamp(88px, 28vw, 112px)");
    expect(css).toContain("overflow-x: auto");
    expect(css).not.toContain("repeat(7, minmax(0, 1fr))");
  });
  it("keeps guest faces off the fox on short phones", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain("grid-template-columns: repeat(3, 56px)");
    expect(css).toMatch(/\.kt-picker__btn \{ width: 56px; height: 56px; \}/);
  });
  it("keeps the first hint off the food and the plate", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.game--kuhnya > \.hint,[\s\S]*?bottom: 36\.5%/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.game--kuhnya > \.hint,[\s\S]*?max-width: 176px/);
  });
  it("keeps the kitchen title readable on a narrow phone", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.game--kuhnya \.toolbar__title \{[\s\S]*?overflow: visible/);
  });
  it("keeps the plate inside the guest pane on short screens", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-plate \{ left: 72%; width: min\(68px, 24%\); top: -6%; \}/);
    expect(css).toMatch(/@media \(max-width: 600px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 70%; max-width: 52%; \}/);
    expect(css).toMatch(/@media \(max-width: 600px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ top: -26%; left: 70%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 80%; max-width: 40%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-plate \{ left: 78%; width: min\(64px, 22%\); top: -18%; \}/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ top: -32%; left: 78%;/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-guest__fig \{ left: 72%; max-width: 48%; \}/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-bubble \{ left: 72%; top: -42%; \}/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(max-width: 740px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?grid-template-columns: repeat\(2, 56px\)/);
    expect(css).toMatch(/\.game--kuhnya \.toolbar__title \{\n  background: var\(--surface\);/);
    expect(css).toMatch(/@media \(min-aspect-ratio: 5\/4\) and \(min-width: 800px\) \{[\s\S]*?\.kt-bubble \{ left: 58%; top: -34%; \}/);
  });
  it("every guest can reach every reaction", () => {
    for (const g of Object.keys(GUESTS) as Array<keyof typeof GUESTS>) {
      const seen = new Set<string>();
      const ops: Dish["ops"][] = [[], ["cut"], ["boil"], ["fry"], ["fry", "fry"], ["blend"], ["boil", "blend"]];
      for (const a of INGREDIENT_IDS)
        for (const b of [null, ...INGREDIENT_IDS])
          for (const o of ops) seen.add(taste(g, { parts: b ? [a, b] : [a], ops: o }));
      expect([...seen].sort(), g).toEqual([...REACTIONS].sort());
    }
  });
});

describe("kuhnya step line (v22)", () => {
  it("leads a toddler from an empty table to a fed guest", () => {
    expect(stepHint(null, 0, false, false)).toBe("Выбери доску, сковородку, кастрюлю или блендер — или нажми на еду!");
    expect(stepHint("cut", 0, false, false)).toBe("Нажми на овощи или фрукты — они появятся на доске!");
    expect(stepHint("fry", 0, false, false)).toBe("Нажми на овощи или фрукты — они появятся в сковородке!");
    expect(stepHint("boil", 0, false, false)).toBe("Нажми на овощи или фрукты — они появятся в кастрюле!");
    expect(stepHint("blend", 0, false, false)).toBe("Нажми на овощи или фрукты — они появятся в блендере!");
    expect(stepHint("cut", 1, false, false)).toBe("Нажимай на доску — режем!");
    expect(stepHint("blend", 1, false, false)).toBe("Добавь ещё или нажми на блендер!");
    expect(stepHint("blend", 2, false, true)).toBe("Взбиваем! Подожди немножко…");
    expect(stepHint("fry", 1, false, true)).toBe("Жарим! Подожди немножко…");
    expect(stepHint("boil", 3, false, true)).toBe("Варим! Подожди немножко…");
    for (const op of ["cut", "fry", "boil", "blend"] as const) {
      expect(stepHint(op, 1, true, false), op).toBe("Готово! Нажми на гостя, чтобы угостить!");
    }
  });

  it("keeps the step line and the station compact on both phone orientations", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/\.kt-step \{[\s\S]*?min-height: 30px;[\s\S]*?font: 800 13px\/1\.2/);
    expect(css).toMatch(/\.kt-station \{[\s\S]*?width: 172px;/);
    expect(css).toMatch(/\.kt-station\[hidden\] \{\n  display: none;\n\}/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-step \{ font-size: 12px; min-height: 26px;/);
    expect(css).toMatch(/@media \(max-height: 500px\) and \(min-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-station \{ width: 140px;/);
    expect(css).toMatch(/@media \(max-width: 380px\) and \(max-aspect-ratio: 5\/4\) \{[\s\S]*?\.kt-station \{ width: 148px;/);
    // The station lives inside the guest card (overflow hidden), left of the fox.
    expect(css).toMatch(/\.kt-station \{[\s\S]*?left: 8px;[\s\S]*?bottom: 8px;/);
  });

  it("every kitchen phrase still finds its recorded voice", () => {
    expect(voiceIdFor("Давай готовить! Что положим?")).toBe("v25");
    expect(voiceIdFor("Жарим!")).toBe("v168");
    expect(voiceIdFor("Варим!")).toBe("v169");
    expect(voiceIdFor("Стучи по доске!")).toBe("v170");
    expect(voiceIdFor("Нажми на блендер!")).toBe("v171");
    expect(voiceIdFor("Сюда тащи, что не нужно.")).toBe("v173");
    expect(voiceIdFor("Нажми на гостя — снова обычный вид.")).toBe("v174");
    expect(voiceIdFor("Сначала забери готовое!")).toBe("v175");
    expect(voiceIdFor("Спасибо, пока хватит!")).toBe("v220");
    expect(voiceIdFor("Ой, опять хочется есть!")).toBe("v221");
    for (const id of INGREDIENT_IDS) expect(voiceIdFor(`${INGREDIENTS[id].name}!`), id).toBeTruthy();
    for (const list of Object.values(SAY)) for (const line of list) expect(voiceIdFor(line), line).toBeTruthy();
    for (const hello of ["Я хочу есть!", "Что у нас на обед?", "Р-р-р, хочу кушать!", "Что попробуем?", "Чем угостишь?", "Фыр! Угостишь?"]) {
      expect(voiceIdFor(hello), hello).toBeTruthy();
    }
  });
});
