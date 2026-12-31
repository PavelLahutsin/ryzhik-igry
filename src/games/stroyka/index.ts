import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import thumbCss from "./thumb.css?inline";
import { LEVEL_META, worlds, type LevelMeta, type Plan } from "./meta";

/**
 * The plans of each world and the building gameplay live in their own chunks
 * and load only when a card or a level needs them; the entry carries just the
 * lightweight meta. Once a world arrived it stays in memory for the session.
 */
const WORLD_LOADERS: Record<string, () => Promise<Plan[]>> = {
  plan: () => import("./levels-plan").then((m) => m.PLANS_PLAN),
  half: () => import("./levels-half").then((m) => m.PLANS_HALF),
  copy: () => import("./levels-copy").then((m) => m.PLANS_COPY),
  big: () => Promise.all([import("./levels-big"), import("./levels-extra")]).then(([a, b]) => [...a.PLANS_BIG, ...b.PLANS_EXTRA]),
};
const worldCache = new Map<string, Plan[]>();
const worldPending = new Map<string, Promise<Plan[]>>();

function loadWorld(world: string): Promise<Plan[]> {
  const hit = worldCache.get(world);
  if (hit) return Promise.resolve(hit);
  let pending = worldPending.get(world);
  if (!pending) {
    const loader = WORLD_LOADERS[world];
    pending = (loader ? loader() : Promise.reject(new Error(`Нет мира ${world}`)))
      .then((plans) => {
        worldCache.set(world, plans);
        worldPending.delete(world);
        return plans;
      })
      .catch((err: unknown) => {
        // A failed chunk must not poison the cache: «Ещё раз» tries again.
        worldPending.delete(world);
        throw err;
      });
    worldPending.set(world, pending);
  }
  return pending;
}

/** «Стройка»: snap big blocks into the plan — and the model comes alive. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, thumbCss);
  return mountLevelGame(
    {
      id: "stroyka",
      title: "Стройка",
      subtitle: "Ставь большие кубики по плану — и постройка оживёт",
      levels: LEVEL_META,
      worlds,
      thumb: (level) => thumb(level),
      caption: (level) => `${level.title} · ${level.n}`,
      play,
    },
    root,
  );
}

/** A neutral little tower shown until the world's plan arrives. */
const PLACEHOLDER = `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="20" y="92" width="160" height="42" rx="10" fill="#ffc94a" stroke="#3b2e25" stroke-width="5"/><rect x="45" y="50" width="110" height="42" rx="10" fill="#3a8fd4" stroke="#3b2e25" stroke-width="5"/><rect x="70" y="8" width="60" height="42" rx="10" fill="#e8463a" stroke="#3b2e25" stroke-width="5"/></svg>`;

/** Card picture: a placeholder at once, the real plan when its world arrives. */
function thumb(meta: LevelMeta): HTMLElement {
  const box = el("div", { class: "sk-thumb" });
  const inner = el("div", { class: "sk-thumb__in", style: { aspectRatio: `${meta.cols} / ${meta.rows}`, "--r": String(meta.cols / meta.rows) } as Record<string, string> });
  inner.append(svgNode(PLACEHOLDER, "sk-thumb__ph"));
  box.append(inner);
  void Promise.all([loadWorld(meta.world ?? "plan"), import("./thumb-art")]).then(
    ([plans, m]) => {
      const plan = plans.find((p) => p.id === meta.id);
      // The card may be gone (left the list) while the chunk was on its way.
      if (!plan || !box.isConnected) return;
      inner.replaceChildren(...m.thumbPieces(plan));
    },
    () => {},
  );
  return box;
}

/**
 * Loads the level's world and the gameplay, then plays it. A quick switch or
 * unmount while a chunk is on its way drops the result (`disposed`/`gen`); a
 * failed load offers «Ещё раз» instead of an empty screen.
 */
function play(stage: HTMLElement, meta: LevelMeta, index: number, api: PlayApi): () => void {
  let disposed = false;
  let gen = 0;
  let inner: (() => void) | null = null;
  const waiting = (): HTMLElement =>
    el("div", { class: "sk-wait", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]);
  const failed = (): void => {
    stage.replaceChildren(
      el("div", { class: "sk-wait", attrs: { role: "alert" } }, [
        el("div", { class: "sk-load" }, [
          el("p", { class: "boot__text", text: "Стройка не загрузилась. Попробуй ещё раз." }),
          el("button", {
            class: "btn btn--play",
            attrs: { type: "button" },
            text: "Ещё раз",
            on: {
              click: () => {
                audio.unlock();
                audio.play("tap");
                attempt();
              },
            },
          }),
        ]),
      ]),
    );
  };
  const attempt = (): void => {
    const mine = ++gen;
    stage.replaceChildren(waiting());
    void Promise.all([loadWorld(meta.world ?? "plan"), import("./play")]).then(
      ([plans, mod]) => {
        if (disposed || mine !== gen) return;
        const plan = plans.find((p) => p.id === meta.id);
        if (!plan) {
          failed();
          return;
        }
        stage.replaceChildren();
        inner = mod.play(stage, plan, index, api);
      },
      () => {
        if (!disposed && mine === gen) failed();
      },
    );
  };
  attempt();
  return () => {
    disposed = true;
    gen++;
    inner?.();
    inner = null;
  };
}
