import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { levels, pictureUrl, pieceWord, worlds, type MozaikaLevel } from "./levels";

// The mosaic table (with its layout logic) loads apart from the level list.
// A failed chunk is forgotten (the promise cache is cleared), so «Ещё раз»
// really downloads it again.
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

/**
 * «Мозаика»: a picture cut into big rectangles; drag each one home. Later
 * worlds: some pieces lie upside down (tap to turn), and pieces of another
 * picture are mixed in (they fit nowhere).
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "mozaika",
      title: "Мозаика",
      subtitle: "Собери картинку",
      levels,
      worlds,
      thumb: (level) => el("img", { attrs: { src: pictureUrl(level), alt: "", draggable: "false", loading: "lazy" } }),
      caption: (level) => pieceWord(level.cols * level.rows) + (level.flip ? " · вверх ногами" : "") + (level.extra ? " · лишние" : ""),
      play: playLoaded,
    },
    root,
  );
}

/** Load the mosaic chunk, then open the picture. A late chunk mounts nothing. */
function playLoaded(stage: HTMLElement, level: MozaikaLevel, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  let settled = false;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const retry = el("button", {
    class: "btn btn--play mz-boot-retry",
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
