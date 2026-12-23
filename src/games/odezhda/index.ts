import { audio } from "../../shared/audio";
import { centre, showDrag } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { draggable } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { preloadImages } from "../../shared/preload";
import { shuffle } from "../../shared/rng";
import { useStyles } from "../../shared/style";
import { hint, svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { ANCHORS, ITEMS, LAYER, allClothingUrls, clothingUrls, iconUrl, wearUrl } from "./items";
import { WEATHER, hintItem, levels, worlds, type OdezhdaLevel } from "./levels";
import { dressed, starsFor, tryWear } from "./logic";
import { WEATHER_ART, WEATHER_BG } from "./weather";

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
      play,
    },
    root,
  );
}

function play(stage: HTMLElement, level: OdezhdaLevel, _index: number, api: PlayApi): () => void {
  const worn: string[] = [];
  let misses = 0;
  let hints = 0;
  let finished = false;

  const banner = el("div", { class: "od-banner" }, [
    svgNode(WEATHER_ART[level.weather], "od-banner__art"),
    el("p", { class: "od-banner__text", text: WEATHER[level.weather].ask }),
  ]);
  banner.style.background = WEATHER_BG[level.weather];

  const figure = el("div", { class: "od-figure" }, [
    el("img", {
      class: "od-figure__fox",
      attrs: { src: wearUrl("base"), alt: "Лисёнок Рыжик", draggable: "false" },
    }),
  ]);
  // Invisible targets at each slot (also used by the headless check).
  for (const [slot, at] of Object.entries(ANCHORS)) {
    figure.append(
      el("span", {
        class: "od-anchor",
        attrs: { "data-slot": slot, "aria-hidden": "true" },
        style: { left: `${at.x}%`, top: `${at.y}%` },
      }),
    );
  }
  const scene = el("div", { class: `od-scene od-scene--${level.weather}` }, [figure]);
  scene.style.background = WEATHER_BG[level.weather];

  const tray = el("div", { class: "od-tray" });
  const scope = createScope();
  for (const id of shuffle([...level.wear, ...level.extra])) {
    const item = ITEMS[id]!;
    const good = level.wear.includes(id);
    const node = el(
      "div",
      {
        class: "od-item",
        attrs: { "data-id": id, "data-slot": item.slot, "data-good": good ? "1" : "0", role: "img", "aria-label": item.name },
      },
      [el("img", { class: "od-item__art", attrs: { src: iconUrl(id), alt: "", draggable: "false" } }), el("span", { class: "od-item__name", text: item.name })],
    );
    tray.append(node);
    scope.add(
      draggable(node, {
        onStart: () => {
          audio.unlock();
          audio.play("pick");
        },
        onDrop: (center) => {
          const r = figure.getBoundingClientRect();
          const pad = 30;
          const onFox = center.x > r.left - pad && center.x < r.right + pad && center.y > r.top - pad && center.y < r.bottom + pad;
          if (!onFox) return "none";
          // Dressed already: playing on must not cost stars before «Продолжить».
          if (finished) return "none";
          const result = tryWear(id, level.weather, worn);
          if (result === "wear") {
            worn.push(id);
            if (id === "mittens") audio.say("v21");
            const layer = el("img", {
              class: "od-wear",
              attrs: { src: wearUrl(id), alt: "", draggable: "false" },
            });
            layer.style.zIndex = String(LAYER[item.slot]);
            layer.dataset.id = id;
            figure.append(layer);
            node.classList.add("is-placed");
            audio.play("snap");
            if (!finished && dressed(level.wear, worn)) {
              finished = true;
              figure.classList.add("is-done");
              api.setHint(null);
              api.setDemo(null);
              audio.play("magic");
              // The dressed fox stays until «Продолжить», the same as a finished picture.
              scope.later(() => showContinue(), 350);
            }
            return true;
          }
          if (result === "wrong") {
            misses++;
            audio.play("miss");
            replayClass(node, "is-wrong");
            hint(stage, `${item.why} Сегодня ${WEATHER[level.weather].name.toLowerCase()}!`, 2400);
            return false;
          }
          return "none";
        },
      }),
    );
  }

  stage.append(banner, scene, tray);

  function showContinue(): void {
    if (!stage.isConnected || stage.querySelector(".od-continue")) return;
    stage.classList.add("is-ready");
    const btn = el("button", {
      class: "btn btn--play od-continue",
      attrs: { type: "button" },
      text: "Продолжить",
      on: {
        click: () => {
          if (btn.disabled) return;
          btn.disabled = true;
          audio.play("pop");
          api.win(starsFor(misses, hints), "Рыжик готов к прогулке!");
        },
      },
    });
    stage.append(el("div", { class: "od-done" }, [
      el("p", { class: "od-done__title", text: "Рыжик готов к прогулке!" }),
      btn,
    ]));
  }

  // Hint: one thing Ryzhik still needs glows in the tray.
  // The hand puts a fitting thing on Ryzhik.
  api.setDemo(() => {
    const id = hintItem(level, worn);
    const node = id ? tray.querySelector<HTMLElement>(`.od-item[data-id="${id}"]`) : null;
    const anchor = id ? figure.querySelector(`.od-anchor[data-slot="${ITEMS[id]!.slot}"]`) : null;
    if (node) showDrag(centre(node), centre(anchor ?? figure));
  });
  api.setHint(() => {
    const id = hintItem(level, worn);
    const node = id ? tray.querySelector<HTMLElement>(`.od-item[data-id="${id}"]`) : null;
    if (!node) return;
    hints++;
    replayClass(node, "is-hinted");
  });

  // Alt-tab or an incoming call takes the finger away without a pointerup:
  // cancel whatever is still held, so no thing stays stuck to the cursor.
  const held = new Map<Element, number>();
  const heldNode = (e: Event): Element | null => (e.target as Element).closest?.("[data-drag]") ?? null;
  scope.listen<PointerEvent>(stage, "pointerdown", (e) => {
    const node = heldNode(e);
    if (node && !held.has(node)) held.set(node, e.pointerId);
  }, true);
  const forget = (e: Event): void => {
    const node = heldNode(e);
    if (node) held.delete(node);
  };
  scope.listen(stage, "pointerup", forget, true);
  scope.listen(stage, "pointercancel", forget, true);
  const dropHeld = (): void => {
    for (const [node, pointerId] of held) {
      if (node.isConnected) node.dispatchEvent(Object.assign(new Event("pointercancel", { bubbles: true }), { pointerId }));
    }
    held.clear();
  };
  scope.listen(window, "blur", dropHeld);
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden) dropHeld();
  });

  return scope.dispose;
}
