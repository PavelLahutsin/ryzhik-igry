import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { goHome, navigateGame } from "../../shared/router";
import { useStyles } from "../../shared/style";
import { svgNode, toolbar } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { levels, worlds, type LevelMeta } from "./meta";
import type { Ctx } from "./play/shared";
import { thumbArt } from "./thumbs";

function picker(root: HTMLElement): () => void {
  const bar = toolbar("Профессии", goHome);
  const exit = bar.querySelector("button")!;
  // Keep the arrow. «← Все игры» is wider than the phone toolbar column and covers the title.
  exit.setAttribute("aria-label", "Все игры");
  const cards = worlds.map(world => {
    const index = levels.findIndex(level => level.world === world.id);
    const first = levels[index]!;
    return el("button", { class: "pr-card", attrs: { type: "button", "data-world": world.id }, on: {
      click: () => { audio.unlock(); navigateGame("professii", `/play/${index + 1}`); },
    } }, [svgNode(thumbArt(first), "pr-thumb"), el("b", { text: world.title })]);
  });
  const view = el("div", { class: "screen screen--list game--professii" }, [bar,
    el("p", { class: "list__lead", text: "Кому поможем сегодня?" }), el("div", { class: "pr-cards" }, cards),
    el("button", { class: "btn", attrs: { type: "button" }, text: "Все задания", on: { click: () => navigateGame("professii", "/levels") } }),
  ]);
  root.append(view);
  return () => view.remove();
}

/** «Профессии»: doctor, firefighter, shop and a safe home — step by step, with Ryzhik's help. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "professii",
      title: "Профессии",
      subtitle: "Выбери задание",
      levels,
      worlds,
      home: picker,
      openWorlds: true,
      backToPicker: true,
      listTitle: "Все задания",
      thumb: (level) => svgNode(thumbArt(level), "pr-thumb"),
      caption: (level) => level.title,
      play,
    },
    root,
  );
}

/** Module promises by path; a failed load is forgotten so «Ещё раз» retries. */
const modCache = new Map<string, Promise<unknown>>();
function imp<T>(key: string, make: () => Promise<T>): Promise<T> {
  let pending = modCache.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = make().catch((error: unknown) => {
      modCache.delete(key);
      throw error;
    });
    modCache.set(key, pending);
  }
  return pending;
}

type PlayMount = (ctx: Ctx) => void;

/** Load the job's play module and its level payload, then mount it. */
function loadJob(meta: LevelMeta): Promise<PlayMount> {
  if (meta.kind === "shop") {
    return Promise.all([imp("shop", () => import("./play/shop")), imp("data/shop", () => import("./data/shop")), imp("data/shop-extra", () => import("./data/shop-extra"))]).then(
      ([m, d, extra]) => (ctx) => {
        const level = d.shop.find((l) => l.id === meta.id) ?? extra.shopExtra.find((l) => l.id === meta.id)!;
        audio.say(level.voice, { after: true });
        m.playShop(ctx, level);
      },
    );
  }
  if (meta.kind === "safety") {
    return Promise.all([imp("safety", () => import("./play/safety")), imp("data/safety", () => import("./data/safety"))]).then(
      ([m, d]) => (ctx) => {
        const level = d.safety.find((l) => l.id === meta.id)!;
        audio.say(level.voice, { after: true });
        m.playSafety(ctx, level);
      },
    );
  }
  if (meta.world === "doctor") {
    return Promise.all([imp("steps", () => import("./play/steps")), imp("data/doctor", () => import("./data/doctor"))]).then(
      ([m, d]) => (ctx) => {
        const level = d.doctor.find((l) => l.id === meta.id)!;
        audio.say(level.voice, { after: true });
        m.playSteps(ctx, level);
      },
    );
  }
  return Promise.all([imp("steps", () => import("./play/steps")), imp("data/fire", () => import("./data/fire"))]).then(
    ([m, d]) => (ctx) => {
      const level = d.fire.find((l) => l.id === meta.id)!;
      audio.say(level.voice, { after: true });
      m.playSteps(ctx, level);
    },
  );
}

function play(stage: HTMLElement, meta: LevelMeta, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  stage.classList.add("pr-stage");
  // The shell's bootWhenReady strips direct `.boot` children of the stage,
  // so the chunk indicator lives inside a wrapper it does not touch.
  const boot = el("div", { class: "pr-boot" }, [
    el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]),
  ]);

  const begin = (): void => {
    if (scope.disposed) return;
    stage.append(boot);
    loadJob(meta).then(
      (mountJob) => {
        // Left the level (or switched jobs) while the chunk was loading.
        if (scope.disposed) return;
        boot.remove();
        mountJob({ stage, api, later: scope.later, scope });
      },
      () => {
        if (scope.disposed) return;
        boot.remove();
        const err = el("div", { class: "boot", attrs: { role: "alert" } }, [
          el("p", { class: "boot__text", text: "Не получилось загрузить. Попробуй ещё раз." }),
          el("button", { class: "btn btn--play", attrs: { type: "button" }, on: { click: () => { err.remove(); begin(); } } }, [
            el("span", { text: "Ещё раз" }),
          ]),
        ]);
        stage.append(err);
      },
    );
  };
  begin();

  return () => {
    scope.dispose();
    stage.classList.remove("pr-stage");
  };
}
