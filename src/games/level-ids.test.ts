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

  it("matches the find lists", async () => {
    const [domik, kuhnya, tapni] = await Promise.all([import("./domik/scenes"), import("./kuhnya/logic"), import("./tapni/scenes")]);
    same("domik", domik.allFinds());
    same("kuhnya", kuhnya.allFinds());
    same("tapni", tapni.allFinds());
  });
});
