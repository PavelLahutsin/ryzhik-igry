import { audio } from "../../shared/audio";
import { centre, showDrag } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { draggable, dropSelectedAt, pickedNode, selectPiece, unpick } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import { type PlayApi } from "../../shared/levelgame";
import { shuffle } from "../../shared/rng";
import { hint, svgNode } from "../../shared/ui";
import { ANCHORS, ITEMS, LAYER, iconUrl, wearUrl } from "./items";
import { WEATHER, hintItem, type OdezhdaLevel } from "./levels";
import { dressed, starsFor, tryWear } from "./logic";
import { WEATHER_ART, WEATHER_BG, landSvg, treeSvg } from "./weather";

/** One walk: dress Ryzhik for the weather. Loads apart from the level list. */
export function play(stage: HTMLElement, level: OdezhdaLevel, _index: number, api: PlayApi): () => void {
  const worn: string[] = [];
  let misses = 0;
  let hints = 0;
  let finished = false;

  const banner = el("div", { class: "od-banner" }, [
    svgNode(WEATHER_ART[level.weather], "od-banner__art"),
    el("p", { class: "od-banner__text", text: WEATHER[level.weather].ask }),
  ]);
  banner.style.background = WEATHER_BG[level.weather];

  const figure = el("div", {
    class: "od-figure",
    attrs: { tabindex: "0", role: "button", "aria-label": "Рыжик", "data-drop": "" },
  }, [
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
  const decor = el("div", { class: "od-decor", attrs: { "aria-hidden": "true" } }, [
    svgNode(landSvg(level.weather), "od-decor__land"),
    svgNode(treeSvg(level.weather), "od-decor__tree"),
    svgNode(treeSvg(level.weather), "od-decor__tree od-decor__tree--small"),
  ]);
  const scene = el("div", { class: `od-scene od-scene--${level.weather}` }, [decor, figure]);
  scene.style.background = WEATHER_BG[level.weather];

  const count = level.wear.length + level.extra.length;
  // Even rows: five or six things lie three in a row, more lie four in a row.
  const tray = el("div", { class: "od-tray", style: { "--n": String(count), "--per": String(count === 3 || count === 5 || count === 6 ? 3 : 4) } });
  const scope = createScope();
  for (const id of shuffle([...level.wear, ...level.extra])) {
    const item = ITEMS[id]!;
    const good = level.wear.includes(id);
    const node = el(
      "div",
      {
        class: "od-item",
        attrs: { "data-id": id, "data-slot": item.slot, "data-good": good ? "1" : "0", role: "button", tabindex: "0", "aria-label": item.name },
      },
      [el("img", { class: "od-item__art", attrs: { src: iconUrl(id), alt: "", draggable: "false" } }), el("span", { class: "od-item__name", text: item.name })],
    );
    tray.append(node);
    // Keyboard: Enter/Space picks the thing up (or puts it down again).
    scope.listen(node, "keydown", (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      audio.unlock();
      if (pickedNode() === node) unpick();
      else if (selectPiece(node)) audio.play("pick");
    });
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

  // Keyboard: Enter/Space on the fox puts the picked thing on him.
  scope.listen(figure, "keydown", (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat) return;
    if (pickedNode()?.classList.contains("od-item")) dropSelectedAt(centre(figure));
  });
  // Escape puts the picked thing back on the tray.
  scope.listen(stage, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && pickedNode()?.classList.contains("od-item")) unpick();
  });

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
    // A second finger lifting off the same thing must not forget the first one.
    if (node && held.get(node) === (e as PointerEvent).pointerId) held.delete(node);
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
