import { describe, expect, it } from "vitest";
import { LEVEL_IDS } from "./level-ids";

/** The home menu counts stars from this list, so it has to stay the game's own ids. */
describe("level ids for the home tiles", () => {
  const same = (key: string, ids: readonly string[]) => expect(LEVEL_IDS[key], key).toEqual(ids);

  it("matches every level game", async () => {
    const [risovalka, tochki, professii, stroyka, formy, mozaika, sliyanie, najdi, teni, odezhda, sortirovka, labirint, bukvy, tajnaya] =
      await Promise.all([
        import("./risovalka/pictures"),
        import("./tochki/levels"),
        import("./professii/data"),
        import("./stroyka/levels"),
        import("./formy/levels"),
        import("./mozaika/levels"),
        import("./sliyanie/levels"),
        import("./najdi-paru/all"),
        import("./teni/levels"),
        import("./odezhda/levels"),
        import("./sortirovka/all"),
        import("./labirint/all"),
        import("./bukvy/all"),
        import("./tajnaya-kartinka/data/levels"),
      ]);
    same("risovalka", risovalka.levels.map((l) => l.id));
    same("tochki", tochki.levels.map((l) => l.id));
    same("professii", professii.levels.map((l) => l.id));
    same("stroyka", stroyka.levels.map((l) => l.id));
    same("formy", formy.levels.map((l) => l.id));
    same("mozaika", mozaika.levels.map((l) => l.id));
    same("sliyanie", sliyanie.levels.map((l) => l.id));
    same("najdi-paru", najdi.levels.map((l) => l.id));
    same("teni", teni.levels.map((l) => l.id));
    same("odezhda", odezhda.levels.map((l) => l.id));
    same("sortirovka", sortirovka.levels.map((l) => l.id));
    same("labirint", labirint.levels.map((l) => l.id));
    same("bukvy", bukvy.levels.map((l) => l.id));
    same("tajnaya-kartinka", tajnaya.levels.map((l) => l.id));
  });

  it("keeps the main-branch index and id of the first 12 levels in the three newest games", async () => {
    // Ids and order from main at 9cfb3a3. New levels are appended, so saved progress still points at the same level.
    const fromMain = {
      "kto-govorit": ["kg1", "kg2", "kg3", "kg4", "kg5", "kg6", "kg7", "kg8", "kg9", "kg10", "kg11", "kg12"],
      "povtori-melodiyu": ["pm1", "pm2", "pm3", "pm4", "pm5", "pm6", "pm7", "pm8", "pm9", "pm10", "pm11", "pm12"],
      "lopni-puzyriki": ["bp1", "bp2", "bp3", "bp4", "bp5", "bp6", "bp7", "bp8", "bp9", "bp10", "bp11", "bp12"],
    } as const;
    const [kto, melody, bubbles] = await Promise.all([
      import("./kto-govorit/rounds"),
      import("./povtori-melodiyu/melodies"),
      import("./lopni-puzyriki/bubbles"),
    ]);
    const games = {
      "kto-govorit": kto.LEVELS,
      "povtori-melodiyu": melody.LEVELS,
      "lopni-puzyriki": bubbles.LEVELS,
    };
    for (const [game, ids] of Object.entries(fromMain)) {
      const levels = games[game as keyof typeof games];
      ids.forEach((id, index) => {
        expect(levels[index]?.id, `${game}[${index}]`).toBe(id);
        expect(LEVEL_IDS[game]![index], `${game} id list [${index}]`).toBe(id);
      });
    }
    // Levels added earlier on this branch stay where they were when later levels are appended.
    expect(melody.LEVELS.slice(12, 20).map((l) => l.id)).toEqual(["pm13", "pm14", "pm15", "pm16", "pm17", "pm18", "pm19", "pm20"]);
    expect(bubbles.LEVELS.slice(12, 20).map((l) => l.id)).toEqual(["bp13", "bp14", "bp15", "bp16", "bp17", "bp18", "bp19", "bp20"]);
    expect(kto.LEVELS.slice(12, 20).map((l) => l.id)).toEqual(["kg13", "kg14", "kg15", "kg16", "kg17", "kg18", "kg19", "kg20"]);
  });

  it("matches the find lists", async () => {
    const [domik, kuhnya, tapni] = await Promise.all([import("./domik/scenes"), import("./kuhnya/logic"), import("./tapni/scenes")]);
    same("domik", domik.allFinds());
    same("kuhnya", kuhnya.allFinds());
    same("tapni", tapni.allFinds());
  });
});
