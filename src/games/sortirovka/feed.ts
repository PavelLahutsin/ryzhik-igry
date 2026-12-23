import { el } from "../../shared/dom";
import type { PlayApi } from "../../shared/levelgame";
import { createScope } from "../../shared/lifecycle";
import { useStyles } from "../../shared/style";
import type { FeedLevel } from "../zveri/feed-data";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { loadPack } from "./load";

/**
 * «Кто что ест?» is played by «Звери» code: its animal art, play code and
 * styles load only when a feed level (or an unlocked feed card) is on screen,
 * not with the level list. The level data itself stays in all.ts.
 */
type FeedPack = { pack: typeof import("../zveri/feed-play"); zv: string };

const loadFeed = (): Promise<FeedPack> =>
  Promise.all([import("../zveri/feed-play"), import("../zveri/style.css?inline")]).then(([pack, zv]) => ({ pack, zv: zv.default }));

/** Level list picture: a placeholder until the animal art arrives. */
export function feedThumb(level: FeedLevel): HTMLElement {
  const box = el("span", { class: "zv-thumb" });
  void loadFeed()
    .then(({ pack, zv }) => {
      // A fast back must not repaint the styles of whatever screen is now on.
      if (!box.isConnected) return;
      // useStyles replaces the whole sheet: keep the sorting styles alongside.
      useStyles(baseCss, css, zv);
      box.replaceChildren(...pack.feedThumb(level).childNodes);
    })
    .catch(() => {});
  return box;
}

export function playFeed(stage: HTMLElement, level: FeedLevel, index: number, api: PlayApi): () => void {
  const scope = createScope();
  let stop: (() => void) | null = null;
  loadPack(
    stage,
    loadFeed,
    ({ pack, zv }) => {
      useStyles(baseCss, css, zv);
      stop = pack.playFeed(stage, level, index, api);
    },
    () => scope.disposed,
  );
  return () => {
    scope.dispose();
    stop?.();
  };
}
