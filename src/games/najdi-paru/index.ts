import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { ALL_AFTER, WORLD_ORDER, isGuests, levels as allLevels, worlds as allWorlds, type AnyLevel } from "./all";
import { faceNode, thumbFace } from "./card-face";
import { plural } from "../../shared/words";

// The memory board and the guests meadow (with the animals and their styles)
// load apart from the level list. A failed chunk is forgotten (the promise
// cache is cleared), so «Ещё раз» really downloads it again.
let boardJob: Promise<typeof import("./play")> | null = null;
function loadBoard(): Promise<typeof import("./play")> {
  if (!boardJob) {
    boardJob = import("./play").catch((err: unknown) => {
      boardJob = null;
      throw err;
    });
  }
  return boardJob;
}
type GuestsChunk = { mod: typeof import("../zveri/guests-play"); css: string };
let guestsJob: Promise<GuestsChunk> | null = null;
function loadGuests(): Promise<GuestsChunk> {
  if (!guestsJob) {
    guestsJob = Promise.all([import("../zveri/guests-play"), import("../zveri/style.css?inline")])
      .then(([mod, sheet]) => ({ mod, css: sheet.default }))
      .catch((err: unknown) => {
        guestsJob = null;
        throw err;
      });
  }
  return guestsJob;
}
/** The meadow styles arrive with the guests chunk and stay for the next visit. */
let zvCssText: string | null = null;

/**
 * «Найди пару»: memory cards with Ryzhik, family and friends. No clock.
 * Later worlds: a number and that many things, a thing and its shadow, three alike.
 */
export function mount(root: HTMLElement): () => void {
  // False once the game is unmounted: a chunk that arrives late paints nothing.
  let alive = true;
  const applyStyles = (): void => {
    useStyles(baseCss, css, ...(zvCssText ? [zvCssText] : []));
  };
  applyStyles();
  const guestsReady = (chunk: GuestsChunk): void => {
    zvCssText = chunk.css;
    if (alive && root.isConnected) applyStyles();
  };
  const stop = mountLevelGame(
    {
      id: "najdi-paru",
      title: "Найди пару",
      subtitle: "Открой две карточки, которые подходят друг к другу",
      levels: allLevels,
      worlds: allWorlds,
      worldOrder: WORLD_ORDER,
      after: ALL_AFTER,
      // The guests card art is a neutral empty holder until the meadow chunk
      // is here; the holder belongs to its own card, so a late fill never
      // touches another screen.
      thumb: (level) => {
        if (!isGuests(level)) return faceNode(thumbFace(level), "np-thumb");
        const holder = el("span", { class: "zv-thumb", attrs: { "aria-hidden": "true" } });
        void loadGuests().then(
          (chunk) => {
            guestsReady(chunk);
            if (alive) holder.append(...chunk.mod.guestsThumb(level).childNodes);
          },
          () => {},
        );
        return holder;
      },
      caption: (level) =>
        isGuests(level)
          ? plural(level.start + level.steps, ["зверёк", "зверька", "зверят"])
          : (level.cols * level.rows === 4 ? "4 карточки" : `${level.cols * level.rows} карточек`) + (level.mode === "three" ? " · по три" : ""),
      play: (stage, level, index, api) => playLoaded(stage, level, index, api, guestsReady),
    },
    root,
  );
  return () => {
    alive = false;
    stop();
  };
}

/** Load the board or the meadow chunk, then open the level. A late chunk mounts nothing. */
function playLoaded(
  stage: HTMLElement,
  level: AnyLevel,
  index: number,
  api: PlayApi,
  guestsReady: (chunk: GuestsChunk) => void,
): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  let gen = 0;
  let settled = false;
  const wait = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const retry = el("button", {
    class: "btn btn--play np-boot-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: { click: () => { audio.unlock(); audio.play("tap"); begin(); } },
  });
  stage.append(retry);
  function mountPlay<L extends AnyLevel>(fn: (s: HTMLElement, l: L, i: number, a: PlayApi) => () => void, lvl: L, mine: number): void {
    if (scope.disposed || mine !== gen) return;
    settled = true;
    wait.remove();
    retry.remove();
    stop = fn(stage, lvl, index, api);
  }
  function failed(mine: number): void {
    // The chunk could not load: offer «Ещё раз», never a stuck screen.
    if (scope.disposed || mine !== gen) return;
    wait.remove();
    retry.hidden = false;
  }
  function begin(): void {
    const mine = ++gen;
    settled = false;
    retry.hidden = true;
    wait.remove();
    // The chunk is usually here in a blink; the waiting line shows only if not.
    scope.later(() => {
      if (!settled && retry.hidden && mine === gen) stage.append(wait);
    }, 180);
    if (isGuests(level)) {
      void loadGuests().then(
        (chunk) => {
          guestsReady(chunk);
          mountPlay(chunk.mod.playGuests, level, mine);
        },
        () => failed(mine),
      );
    } else {
      void loadBoard().then(
        ({ play }) => mountPlay(play, level, mine),
        () => failed(mine),
      );
    }
  }
  begin();
  return () => {
    scope.dispose();
    wait.remove();
    retry.remove();
    stop?.();
  };
}
