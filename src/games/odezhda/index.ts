import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { preloadImages } from "../../shared/preload";
import { useStyles } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { allClothingUrls, clothingUrls } from "./items";
import { levels, worlds, type OdezhdaLevel } from "./levels";
import { WEATHER_ART, WEATHER_BG } from "./weather";

// The dressing screen loads apart from the level list. A failed chunk is
// forgotten (the promise cache is cleared), so «Ещё раз» downloads it again.
let playJob: Promise<typeof import("./play")> | null = null;
function loadPlay(): Promise<typeof import("./play")> {
  if (!playJob) {
    playJob = import("./play").catch((err: unknown) => {
      playJob = null;
      throw err;
    });
  }
  return playJob;
}

/** «Одень Рыжика»: dress him for the weather. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  // Layers are not on screen until they are worn. Start them while a level is chosen.
  void preloadImages(allClothingUrls());
  return mountLevelGame(
    {
      id: "odezhda",
      title: "Одень Рыжика",
      subtitle: "Что надеть по погоде?",
      levels,
      worlds,
      pictures: (level) => clothingUrls([...level.wear, ...level.extra]),
      thumb: (level) => {
        const box = svgNode(WEATHER_ART[level.weather], "od-thumb");
        box.style.background = WEATHER_BG[level.weather];
        return box;
      },
      caption: (level) => level.title,
      play: playLoaded,
    },
    root,
  );
}

/** Load the dressing chunk, then open the walk. A late chunk mounts nothing. */
function playLoaded(stage: HTMLElement, level: OdezhdaLevel, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  let settled = false;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const retry = el("button", {
    class: "btn btn--play od-boot-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: { click: () => { audio.unlock(); audio.play("tap"); begin(); } },
  });
  stage.append(retry);
  function begin(): void {
    const mine = ++gen;
    settled = false;
    retry.hidden = true;
    wait.remove();
    // The chunk is usually here in a blink; the waiting line shows only if not.
    scope.later(() => {
      if (!settled && retry.hidden && mine === gen) stage.append(wait);
    }, 180);
    void loadPlay().then(
      ({ play }) => {
        if (scope.disposed || mine !== gen) return;
        settled = true;
        wait.remove();
        retry.remove();
        stop = play(stage, level, index, api);
      },
      () => {
        // The chunk could not load: offer «Ещё раз», never a stuck screen.
        if (scope.disposed || mine !== gen) return;
        wait.remove();
        retry.hidden = false;
      },
    );
  }
  begin();
  return () => {
    scope.dispose();
    wait.remove();
    retry.remove();
    stop?.();
  };
}
