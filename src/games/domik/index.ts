import { audio, NOTES } from "../../shared/audio";
import { character } from "../../shared/assets";
import { el, replayClass } from "../../shared/dom";
import { freeDrag } from "../../shared/drag";
import { gameFinds } from "../../shared/finds";
import { OBJECTS } from "../../shared/objects";
import { platform } from "../../shared/platform";
import { goHome, listenGame, navigateGame } from "../../shared/router";
import { reducedMotion, useStyles } from "../../shared/style";
import { starRow, svgNode, toolbar } from "../../shared/ui";
import { voiceIdFor } from "../../shared/voice-lines";
import baseCss from "../../shared/base.css?inline";
import { createScope } from "../../shared/lifecycle";
import { bootWhenReady, urlsInMarkup } from "../../shared/preload";
import css from "./style.css?inline";
import { BERRIES, CONE, FISH_JUMP, FX } from "./art";
import {
  CHAR_ASPECT,
  CHAR_HEIGHT,
  clampFoot,
  cycle,
  fitWorld,
  isFood,
  nearestSeat,
  react,
  WORLD_H,
  WORLD_W,
  type CarryId,
  type CharId,
  type Seat,
} from "./logic";
import { allFinds, assembleScene, PHRASES, SCENE_META, type PropDef, type PropState, type RoomArt, type SceneDef } from "./meta";
import {
  activeQuest,
  doneIn,
  goalOf,
  nextRoomId,
  questFindId,
  questsOf,
  startRun,
  stepRun,
  targetOf,
  type CheerAnim,
  type Goal,
  type Quest,
  type QuestEvent,
  type QuestRun,
} from "./quests";

/**
 * Each room's SVG art lives in its own chunk and loads only when the child
 * opens that room; the entry carries just the lightweight meta. A room that
 * arrived stays in memory for the session.
 */
const ROOM_LOADERS: Record<string, () => Promise<RoomArt>> = {
  dom: () => import("./room-dom").then((m) => m.ROOM),
  sad: () => import("./room-sad").then((m) => m.ROOM),
  les: () => import("./room-les").then((m) => m.ROOM),
  rechka: () => import("./room-rechka").then((m) => m.ROOM),
  detskaya: () => import("./room-detskaya").then((m) => m.ROOM),
  plyazh: () => import("./room-plyazh").then((m) => m.ROOM),
  dvor: () => import("./room-dvor").then((m) => m.ROOM),
  cherdak: () => import("./room-cherdak").then((m) => m.ROOM),
  veranda: () => import("./room-veranda").then((m) => m.ROOM),
};
const roomCache = new Map<string, RoomArt>();
const roomPending = new Map<string, Promise<RoomArt>>();

function loadRoom(id: string): Promise<RoomArt> {
  const hit = roomCache.get(id);
  if (hit) return Promise.resolve(hit);
  let pending = roomPending.get(id);
  if (!pending) {
    const loader = ROOM_LOADERS[id];
    pending = (loader ? loader() : Promise.reject(new Error(`Нет комнаты ${id}`)))
      .then((room) => {
        roomCache.set(id, room);
        roomPending.delete(id);
        return room;
      })
      .catch((err: unknown) => {
        // A failed chunk must not poison the cache: «Ещё раз» tries again.
        roomPending.delete(id);
        throw err;
      });
    roomPending.set(id, pending);
  }
  return pending;
}

const CARRY_ART: Record<CarryId, string> = {
  apple: OBJECTS.apple.svg,
  carrot: OBJECTS.carrot.svg,
  mushroom: OBJECTS.mushroom.svg,
  cone: CONE,
  berries: BERRIES,
  ball: OBJECTS.ball.svg,
  cube: OBJECTS.cube.svg,
  car: OBJECTS.car.svg,
};
const CARRY_NAME: Record<CarryId, string> = {
  apple: "Яблоко",
  carrot: "Морковка",
  mushroom: "Грибок",
  cone: "Шишка",
  berries: "Черника",
  ball: "Мячик",
  cube: "Кубик",
  car: "Машинка",
};
const CARRY_SIZE = 110;
const MAX_CARRY = 8;

function speak(text: string): void {
  const id = voiceIdFor(text);
  if (id) audio.say(id);
}


type CharState = { id: CharId; x: number; y: number; seat: string | null };
type SceneMemory = { chars: CharState[]; props: Record<string, { n: number; on: boolean }> };

const pct = (v: number, of: number): string => `${(v / of) * 100}%`;

/** «Домик Рыжика»: a free-play house, garden and forest. No tasks, nothing to lose. */
/** Each friend has a voice of their own when tapped. */
const CHAR_SOUND: Partial<Record<string, Parameters<typeof audio.play>[0]>> = {
  belka: "squirrel",
  ezhik: "hedgehog",
  mishka: "bear",
};

export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  let finds = gameFinds("domik");
  const findTotal = allFinds().length;
  let found = 0;
  let night = false;
  let current = -1;
  let stopScene: (() => void) | null = null;
  /** Выполненные задания (номера находок «quest:…»): переживают уход из комнаты. */
  const doneQuests = new Set<string>();
  let findsReady = false;
  let repaintQuest: (() => void) | null = null;
  let sendQuestEvent: ((e: QuestEvent) => void) | null = null;
  // Bumped on every room switch, on leaving to the list and on unmount, so a
  // room chunk still on its way never paints into a screen that moved on.
  let sceneGen = 0;
  let disposed = false;
  const memory = new Map<string, SceneMemory>();

  const score = el("span", { class: "list__score dm-score", text: "" });
  const nightBtn = el("button", { class: "btn btn--back dm-night-btn", attrs: { type: "button", "aria-label": "День или ночь" } });
  const paintNightBtn = (): void => {
    nightBtn.replaceChildren(
      svgNode(
        night
          ? `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#ffd54a" stroke="#3b2e25" stroke-width="2.5"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${20 + Math.cos((i * Math.PI) / 4) * 13} ${20 + Math.sin((i * Math.PI) / 4) * 13} L${20 + Math.cos((i * Math.PI) / 4) * 17} ${20 + Math.sin((i * Math.PI) / 4) * 17}" stroke="#f5a623" stroke-width="3" stroke-linecap="round"/>`).join("")}</svg>`
          : `<svg viewBox="0 0 40 40"><path d="M26 6 A 15 15 0 1 0 34 28 A 12 12 0 1 1 26 6 Z" fill="#fff3b0" stroke="#3b2e25" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
        "dm-night-btn__art",
      ),
    );
    nightBtn.setAttribute("aria-label", night ? "Сделать день" : "Сделать ночь");
  };
  paintNightBtn();
  const tools = el("span", { class: "toolbar__tools" }, [score, nightBtn]);

  const scroller = el("div", { class: "dm-scroll" });
  const tabs = el("nav", { class: "dm-tabs", attrs: { "aria-label": "Где играть" } });
  const stage = el("div", { class: "stage dm-stage" }, [scroller]);
  const view = el("div", { class: "screen game--domik" });
  root.append(view);

  const paintScore = (): void => {
    score.textContent = `✦ ${found}/${findTotal}`;
    score.setAttribute("aria-label", `Найдено сюрпризов: ${found} из ${findTotal}`);
  };
  void finds.load().then((list) => {
    if (disposed) return;
    found = list.filter((id) => allFinds().includes(id)).length;
    for (const id of list) if (id.startsWith("quest:")) doneQuests.add(id);
    findsReady = true;
    paintScore();
    repaintQuest?.();
  });
  /** «Ещё раз»: убирает только задания этой комнаты, сюрпризы остаются. */
  async function forgetRoomQuests(roomId: string): Promise<void> {
    const ids = new Set(questsOf(roomId).map((q) => questFindId(q.id)));
    const list = await finds.load();
    if (disposed) return;
    const keep = list.filter((id) => !ids.has(id));
    if (keep.length === list.length) return;
    await platform.storage.set("domik:found", keep);
    if (disposed) return;
    // Новый список — новый читатель: прежний кэш помнил бы стёртые задания.
    finds = gameFinds("domik");
  }
  const discover = (id: string): void => {
    void finds.add(id).then((isNew) => {
      if (!isNew || disposed) return;
      found++;
      paintScore();
      replayClass(score, "is-bump");
    });
  };

  const tabButtons = SCENE_META.map((scene) =>
    el(
      "button",
      {
        class: "dm-tab",
        attrs: { type: "button", "aria-label": scene.title },
        on: {
          click: () => {
            audio.unlock();
            audio.play("tap");
            navigateGame("domik", scene.id);
          },
        },
      },
      [svgNode(scene.icon, "dm-tab__icon"), el("span", { class: "dm-tab__name", text: scene.title })],
    ),
  );
  tabs.append(...tabButtons);

  let repaintNight: (() => void) | null = null;
  nightBtn.addEventListener("click", () => {
    if (current < 0) return;
    audio.unlock();
    audio.play("magic");
    night = !night;
    audio.setTheme(`domik-${SCENE_META[current]!.season}${night ? "-night" : ""}`);
    paintNightBtn();
    view.classList.toggle("is-night", night);
    repaintNight?.();
    if (night) discover("night");
    sendQuestEvent?.({ kind: "night", on: night });
    const dayNight = night ? "Ночь!" : "День!";
    showHint(dayNight, 1600);
    speak(dayNight);
  });

  function show(i: number): void {
    current = i;
    stopScene?.();
    stopScene = null;
    repaintNight = null;
    repaintQuest = null;
    sendQuestEvent = null;
    scroller.replaceChildren();
    const meta = SCENE_META[i]!;
    view.className = `screen screen--play game--domik${night ? " is-night" : ""}`;
    view.replaceChildren(toolbar(meta.title, () => navigateGame("domik", "/"), tools), stage);
    audio.setTheme(`domik-${meta.season}${night ? "-night" : ""}`);
    const mem =
      memory.get(meta.id) ??
      ({
        chars: meta.cast.map((c) => ({ ...c, seat: null })),
        props: Object.fromEntries(meta.props.map((p) => [p.id, { n: p.n ?? 0, on: p.tap === "curtains" }])),
      } satisfies SceneMemory);
    memory.set(meta.id, mem);
    const gen = ++sceneGen;
    scroller.append(el("div", { class: "dm-load", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]));
    void loadRoom(meta.id).then(
      (room) => {
        // A quick switch or unmount while the chunk was loading drops it.
        if (gen !== sceneGen || disposed) return;
        const scene = assembleScene(meta, room);
        scroller.replaceChildren();
        const runtime = runScene(scene, mem);
        stopScene = runtime.stop;
        repaintNight = runtime.repaintNight;
        repaintQuest = runtime.repaintQuest;
        sendQuestEvent = runtime.emitQuest;
      },
      () => {
        if (gen !== sceneGen || disposed) return;
        scroller.replaceChildren(el("div", { class: "dm-load", attrs: { role: "alert" } }, [
          el("p", { class: "dm-load__text", text: "Комната не загрузилась. Попробуй ещё раз." }),
          el("button", {
            class: "btn btn--play",
            attrs: { type: "button" },
            text: "Ещё раз",
            on: {
              click: () => {
                audio.unlock();
                audio.play("tap");
                show(i);
              },
            },
          }),
        ]));
      },
    );
  }

  // ---------------------------------------------------------------- scene
  function runScene(scene: SceneDef, mem: SceneMemory): { stop: () => void; repaintNight: () => void; repaintQuest: () => void; emitQuest: (e: QuestEvent) => void } {
    const scope = createScope();
    const { later } = scope;
    // Frames scheduled by this scene; all cancelled when the scene stops.
    const frames = new Set<number>();
    const frame = (fn: () => void): void => {
      const id = requestAnimationFrame(() => {
        frames.delete(id);
        if (!scope.disposed) fn();
      });
      frames.add(id);
    };
    scope.add(() => {
      for (const id of frames) cancelAnimationFrame(id);
      frames.clear();
    });
    const world = el("div", { class: `dm-world dm-world--${scene.id}` });
    const back = el("div", { class: "dm-back" });
    const dark = el("div", { class: "dm-dark", attrs: { "aria-hidden": "true" } });
    const fxLayer = el("div", { class: "dm-fx-layer", attrs: { "aria-hidden": "true" } });
    world.append(back, dark, fxLayer);
    scroller.append(world);
    let unit = 1; // px per world unit

    const place = (node: HTMLElement, x: number, y: number, w: number, h: number): void => {
      node.style.left = pct(x, WORLD_W);
      node.style.top = pct(y, WORLD_H);
      node.style.width = pct(w, WORLD_W);
      node.style.height = pct(h, WORLD_H);
    };

    function fx(kind: keyof typeof FX, x: number, y: number, opts: { dx?: number; dy?: number; ms?: number; size?: number; delay?: number } = {}): void {
      if (reducedMotion() && kind !== "zzz") return;
      const size = opts.size ?? 44;
      const node = svgNode(FX[kind]!, "dm-fx");
      place(node, x - size / 2, y - size / 2, size, size);
      node.style.setProperty("--dx", `${(opts.dx ?? 0) * unit}px`);
      node.style.setProperty("--dy", `${(opts.dy ?? -120) * unit}px`);
      node.style.animationDuration = `${opts.ms ?? 1200}ms`;
      node.style.animationDelay = `${opts.delay ?? 0}ms`;
      fxLayer.append(node);
      later(() => node.remove(), (opts.ms ?? 1200) + (opts.delay ?? 0) + 50);
    }
    const burst = (kind: keyof typeof FX, x: number, y: number, count = 5, spread = 120): void => {
      for (let i = 0; i < count; i++) fx(kind, x + (Math.random() - 0.5) * spread * 0.5, y, { dx: (Math.random() - 0.5) * spread, dy: -80 - Math.random() * 120, delay: i * 70 });
    };
    const anim = (node: HTMLElement, cls: string, ms: number): void => {
      replayClass(node, cls);
      later(() => node.classList.remove(cls), ms);
    };

    /**
     * The browser can drop the pointer capture without pointerup/pointercancel
     * (the window loses focus, the app goes to the background). Then freeDrag would
     * keep the old pointer and ignore the next touch: treat it as pointercancel.
     * After a normal pointerup the drag has already forgotten the pointer, so this is a no-op.
     */
    const pe = (type: string, pointerId: number): PointerEvent =>
      typeof PointerEvent === "function"
        ? new PointerEvent(type, { pointerId })
        : (Object.assign(new Event(type), { pointerId }) as PointerEvent);
    const releaseOnLostCapture = (node: HTMLElement): void => {
      scope.listen(node, "lostpointercapture", (e) => {
        const lost = e as PointerEvent;
        // Also a press that has not moved yet holds the pointer (no is-dragging class).
        node.dispatchEvent(pe("pointercancel", lost.pointerId));
      });
    };

    // ---------------- props
    const propNodes = new Map<string, HTMLElement>();
    // Latest "open then close again" tap per prop: a quick second tap must not
    // be closed early by the first tap's timer (toybox lid, birdhouse bird).
    const propSeq = new Map<string, number>();
    const stateOf = (prop: PropDef): PropState => ({ night, n: mem.props[prop.id]!.n, on: mem.props[prop.id]!.on });
    const paintProp = (prop: PropDef): void => {
      const node = propNodes.get(prop.id)!;
      const art = node.querySelector(".dm-prop__art");
      const next = svgNode(prop.art(stateOf(prop)), "dm-prop__art");
      if (art) art.replaceWith(next);
      else node.append(next);
    };
    // Место, куда можно посадить Рыжика, отвечает на нажатие даже без своей реакции.
    const seatIds = new Set(scene.seats.map((s) => s.id));
    for (const prop of scene.props) {
      const tappable = prop.tap !== "none";
      const isSeat = seatIds.has(prop.id);
      const node = el("div", {
        class: `dm-prop dm-prop--${prop.id}${tappable || isSeat ? "" : " is-static"}`,
        attrs: tappable || isSeat ? { role: "button", tabindex: "0", "aria-label": prop.name } : { "aria-hidden": "true" },
      });
      place(node, prop.x, prop.y, prop.w, prop.h);
      node.style.zIndex = String(prop.z ?? 100 + Math.round((prop.y + prop.h) / 2));
      propNodes.set(prop.id, node);
      world.append(node);
      paintProp(prop);
      if (prop.id === "swing") {
        node.addEventListener("click", () => {
          audio.unlock();
          anim(node, "is-rock", 800);
          audio.play("boing");
        });
      }
      if (tappable || isSeat) {
        const run = (): void => {
          audio.unlock();
          if (tappable) {
            tapProp(prop, node);
            discover(`${scene.id}:${prop.id}`);
          }
          if (isSeat) seatFromTap(prop.id);
          if (tappable) emitQuest({ kind: "tap", prop: prop.id, on: propState(prop.id).on });
          node.classList.remove("is-calling");
          idle();
        };
        node.addEventListener("click", run);
        node.addEventListener("keydown", (e) => {
          // Holding the key must not fire the reaction over and over.
          if (e.repeat) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            run();
          }
        });
      }
    }
    const propState = (id: string): { n: number; on: boolean } => mem.props[id]!;
    const centre = (prop: PropDef): { x: number; y: number } => ({ x: prop.x + prop.w / 2, y: prop.y + prop.h / 2 });

    let musicPlaying = false;
    let raining = false;

    function tapProp(prop: PropDef, node: HTMLElement): void {
      const st = propState(prop.id);
      const c = centre(prop);
      switch (prop.tap) {
        case "curtains":
          st.on = !st.on;
          paintProp(prop);
          audio.play("whoosh");
          bubbleAt(c.x, prop.y, "Шторки!");
          break;
        case "lamp":
          st.on = !st.on;
          paintProp(prop);
          anim(node, "is-wiggle", 600);
          audio.play(st.on ? "ding" : "tap");
          paintDark();
          bubbleAt(c.x, prop.y, st.on ? "Светло!" : "Темно!");
          break;
        case "clock":
          anim(node, "is-spin", 1300);
          audio.play("ding");
          later(() => audio.play("ding"), 400);
          bubbleAt(c.x, prop.y, "Тик-так!");
          break;
        case "radio":
          if (musicPlaying) break;
          musicPlaying = true;
          anim(node, "is-shake", 3200);
          playTune();
          for (let i = 0; i < 8; i++) later(() => fx("note", c.x + 40, prop.y + 60, { dx: (Math.random() - 0.3) * 260, dy: -220, ms: 1500 }), i * 380);
          for (const ch of chars) if (!ch.state.seat) anim(ch.body, "is-dancing", 3200);
          later(() => (musicPlaying = false), 3300);
          bubbleAt(c.x, prop.y, "Музыка!");
          break;
        case "toybox": {
          st.on = true;
          paintProp(prop);
          audio.play("pop");
          const toys: CarryId[] = ["ball", "cube", "car"];
          st.n = cycle(st.n, toys.length);
          spawnCarry(toys[st.n]!, c.x, prop.y + 60, c.x + (Math.random() > 0.5 ? 1 : -1) * (140 + Math.random() * 80), 900);
          const seq = (propSeq.get(prop.id) ?? 0) + 1;
          propSeq.set(prop.id, seq);
          later(() => {
            if (propSeq.get(prop.id) !== seq) return;
            st.on = false;
            paintProp(prop);
          }, 1200);
          bubbleAt(c.x, prop.y, "Игрушка!");
          break;
        }
        case "plant":
          st.n = cycle(st.n, 4);
          paintProp(prop);
          audio.play(st.n === 0 ? "tap" : "magic");
          if (st.n) burst("star", c.x, prop.y + 40, 3);
          bubbleAt(c.x, prop.y, "Растёт!");
          break;
        case "frame":
          anim(node, "is-wiggle", 600);
          burst("heart", c.x, prop.y + 20, 4);
          audio.play("yum");
          bubbleAt(c.x, prop.y, "Красиво!");
          break;
        case "sun":
          if (night) {
            anim(node, "is-wiggle", 600);
            for (let i = 0; i < 8; i++) fx("star", 100 + Math.random() * 1400, 60 + Math.random() * 300, { dy: 0, ms: 1400, delay: i * 90 });
            audio.play("magic");
          } else {
            anim(node, "is-spin", 1300);
            audio.play("ding");
            bubbleAt(c.x - 120, prop.y + 150, "Тепло!");
          }
          break;
        case "cloud":
          anim(node, "is-wiggle", 600);
          if (raining) break;
          raining = true;
          for (let i = 0; i < 18; i++) later(() => fx("drop", prop.x + 40 + Math.random() * (prop.w - 80), prop.y + prop.h - 20, { dy: 520, ms: 900 }), i * 80);
          bubbleAt(c.x, prop.y, "Дождик!");
          for (let i = 0; i < 5; i++) later(() => audio.play("drip"), i * 260);
          later(() => {
            raining = false;
            const bed = scene.props.find((p) => p.id === "flowerbed");
            if (bed) {
              const bs = propState("flowerbed");
              if (bs.n < 3) {
                bs.n++;
                paintProp(bed);
                anim(propNodes.get("flowerbed")!, "is-grow", 600);
                audio.play("magic");
                discover("sad:flowerbed");
              }
            }
          }, 1500);
          break;
        case "flowerbed":
          st.n = cycle(st.n, 4);
          paintProp(prop);
          anim(node, "is-grow", 600);
          audio.play(st.n ? "magic" : "pop");
          bubbleAt(c.x, prop.y, "Цветы!");
          break;
        case "appletree":
          anim(node, "is-shake", 600);
          if (st.n > 0) {
            st.n--;
            paintProp(prop);
            audio.play("pop");
            spawnCarry("apple", prop.x + 180 + Math.random() * 200, prop.y + 220, prop.x + 120 + Math.random() * 300, 880 + Math.random() * 60);
          } else {
            st.n = 5;
            later(() => {
              paintProp(prop);
              audio.play("magic");
              burst("star", c.x, prop.y + 200, 5, 300);
            }, 500);
            bubbleAt(c.x, prop.y + 80, "Выросли новые яблоки!");
          }
          break;
        case "birdhouse":
          st.on = true;
          paintProp(prop);
          audio.play("tweet");
          later(() => audio.play("tweet"), 350);
          burst("note", c.x + 30, prop.y + 60, 3, 160);
          const seq = (propSeq.get(prop.id) ?? 0) + 1;
          propSeq.set(prop.id, seq);
          later(() => {
            if (propSeq.get(prop.id) !== seq) return;
            st.on = false;
            paintProp(prop);
          }, 1800);
          bubbleAt(c.x, prop.y, "Чик-чирик!");
          break;
        case "butterfly":
          audio.play("sparkle");
          anim(node, "is-fly", 2600);
          audio.play("whoosh");
          bubbleAt(c.x, prop.y, "Порх-порх!");
          break;
        case "carrots":
          if (st.n > 0) {
            st.n--;
            paintProp(prop);
            audio.play("pop");
            spawnCarry("carrot", prop.x + 40 + (3 - st.n) * 60, prop.y + 60, prop.x + 60 + Math.random() * 220, 930);
          } else {
            st.n = 4;
            paintProp(prop);
            audio.play("magic");
            bubbleAt(c.x, prop.y, "Морковка выросла!");
          }
          break;
        case "fir":
          anim(node, "is-shake", 600);
          audio.play("whoosh");
          spawnCarry("cone", prop.x + 100 + Math.random() * 100, prop.y + 260, prop.x + 60 + Math.random() * 200, 760 + Math.random() * 60);
          bubbleAt(c.x, prop.y, "Шишка!");
          break;
        case "mushrooms":
          anim(node, "is-boing", 600);
          audio.play("boing");
          spawnCarry("mushroom", c.x, prop.y + 40, prop.x + Math.random() * 200, 930 + Math.random() * 40);
          bubbleAt(c.x, prop.y, "Грибок!");
          break;
        case "frog":
          anim(node, "is-jump", 900);
          audio.play("frog");
          later(() => burst("bubble", prop.x + 40, prop.y + 80, 3, 80), 600);
          bubbleAt(c.x, prop.y, "Ква-ква!");
          break;
        case "oak":
          if (night) {
            anim(node, "is-wiggle", 600);
            audio.play("owl");
            bubbleAt(prop.x + 160, prop.y + 300, "Уху-у!");
          } else {
            anim(node, "is-shake", 600);
            audio.play("whoosh");
            for (let i = 0; i < 7; i++) fx("leaf", prop.x + 40 + Math.random() * 240, prop.y + 120 + Math.random() * 120, { dx: (Math.random() - 0.5) * 160, dy: 260 + Math.random() * 120, ms: 1600, delay: i * 90 });
            bubbleAt(c.x, prop.y, "Шур-шур!");
          }
          break;
        case "bush":
          anim(node, "is-shake", 600);
          if (st.n > 0) {
            st.n--;
            paintProp(prop);
            audio.play("pop");
            spawnCarry("berries", c.x, prop.y + 60, prop.x + Math.random() * 260, 820 + Math.random() * 60);
          } else {
            st.n = 6;
            later(() => paintProp(prop), 400);
            audio.play("magic");
            bubbleAt(c.x, prop.y, "Черника поспела!");
          }
          break;
        case "pond": {
          const fish = svgNode(FISH_JUMP, "dm-fish");
          const fx0 = prop.x + 40 + Math.random() * 160;
          place(fish, fx0, prop.y + 20, 120, 80);
          fxLayer.append(fish);
          later(() => fish.remove(), 1300);
          audio.play("drip");
          later(() => audio.play("splash"), 700);
          later(() => burst("bubble", fx0 + 100, prop.y + 70, 4, 100), 700);
          bubbleAt(c.x, prop.y, "Плюх!");
          break;
        }
        case "stump":
          anim(node, "is-boing", 600);
          audio.play("chop");
          bubbleAt(c.x, prop.y, "Тук-тук!");
          break;
        case "turn":
        case "stack": {
          st.n = cycle(st.n, 3);
          paintProp(prop);
          anim(node, prop.tap === "turn" ? "is-wiggle" : "is-boing", 600);
          audio.play(prop.tap === "turn" ? "flip" : "clack");
          const built = prop.id === "sandfort" ? "Замок!" : prop.id === "sandpit" ? "Пирожки!" : "Пирамидка!";
          bubbleAt(c.x, prop.y, prop.tap === "turn" ? "Листаем!" : built);
          break;
        }
        case "chime":
          st.n = cycle(st.n, 3);
          anim(node, "is-wiggle", 600);
          audio.tone(NOTES[st.n * 2]!, 0.35);
          burst("note", c.x, c.y, 3);
          bubbleAt(c.x, prop.y, "Динь!");
          break;
        case "sprinkle":
          st.n = cycle(st.n, 3);
          paintProp(prop);
          anim(node, "is-wiggle", 600);
          audio.play("drip");
          for (let i = 0; i < 3; i++) fx("drop", prop.x + 16, c.y, { dx: -28 - i * 9, dy: 55, delay: i * 80, ms: 500 });
          bubbleAt(c.x, prop.y, prop.id === "seedtray" ? "Зёрнышки!" : "Кап-кап!");
          break;
        case "sway":
          st.n = cycle(st.n, 3);
          paintProp(prop);
          anim(node, "is-shake", 600);
          audio.play(prop.id === "rocker" ? "clack" : "rustle");
          bubbleAt(c.x, prop.y, "Кач-кач!");
          break;
        case "paddle":
        case "quack":
          st.n = cycle(st.n, 3);
          paintProp(prop);
          anim(node, "is-bobbing", 800);
          audio.play(prop.tap === "quack" ? "honk" : "splash");
          burst("bubble", c.x, prop.y + prop.h * .8, 3);
          bubbleAt(c.x, prop.y, prop.tap === "quack" ? "Кря-кря!" : "Плеск!");
          break;
        case "flap": {
          st.on = !st.on;
          paintProp(prop);
          anim(node, "is-wiggle", 600);
          audio.play("rustle");
          const opened = prop.id === "porchteapot" ? "Чай!" : prop.id === "atticMap" ? "Карта!" : prop.id === "gate" ? "Калитка!" : "Хлоп!";
          bubbleAt(c.x, prop.y, opened);
          break;
        }
        case "drum":
          anim(node, "is-boing", 600);
          audio.play(prop.id === "bridge" ? "clack" : "thump");
          bubbleAt(c.x, prop.y, "Бум-бум!");
          break;
        case "none":
          break;
      }
    }

    function playTune(): void {
      const tune = [0, 2, 4, 0, 4, 5, 7, 7, 5, 4, 2, 0];
      tune.forEach((n, i) => later(() => audio.tone(NOTES[n]!, 0.2), i * 260));
    }

    function bubbleAt(x: number, y: number, text: string): void {
      const node = el("p", { class: "dm-bubble dm-bubble--free", text });
      node.style.left = pct(x, WORLD_W);
      node.style.top = pct(y, WORLD_H);
      fxLayer.append(node);
      later(() => node.remove(), 1700);
      speak(text);
    }

    // ---------------- darkness
    function paintDark(): void {
      dark.className = "dm-dark";
      if (!night) return;
      if (scene.indoorLamp) {
        const lamp = propState(scene.indoorLamp);
        dark.classList.add(lamp.on ? "is-lamp" : "is-dark");
      } else dark.classList.add("is-dusk");
    }

    // fireflies at night outdoors
    let flies: HTMLElement[] = [];
    function paintFlies(): void {
      for (const f of flies) f.remove();
      flies = [];
      if (!night || scene.indoorLamp) return;
      for (let i = 0; i < 6; i++) {
        const f = svgNode(FX.spark!, "dm-firefly");
        place(f, 100 + Math.random() * 1400, 300 + Math.random() * 450, 30, 30);
        f.style.animationDelay = `${-Math.random() * 4}s`;
        f.style.animationDuration = `${3 + Math.random() * 3}s`;
        fxLayer.append(f);
        flies.push(f);
      }
    }

    function repaintNight(): void {
      back.replaceChildren(svgNode(scene.back(night), "dm-back__art"));
      for (const prop of scene.props) paintProp(prop);
      paintDark();
      paintFlies();
      for (const ch of chars) if (ch.state.seat === "bed") sleepTick(ch);
    }

    // ---------------- characters
    type CharRun = { state: CharState; node: HTMLElement; body: HTMLElement; w: number; h: number };
    const chars: CharRun[] = [];
    const taken = (): Set<string> => new Set(chars.map((c) => c.state.seat).filter((s): s is string => !!s));
    const seatOf = (id: string | null): Seat | undefined => scene.seats.find((s) => s.id === id);

    const placeChar = (ch: CharRun): void => {
      const { x, y } = ch.state;
      place(ch.node, x - ch.w / 2, y - ch.h, ch.w, ch.h);
      const seat = seatOf(ch.state.seat);
      const z =
        seat?.pose === "sleep"
          ? 700
          : seat
            ? Number(propNodes.get(seat.id)?.style.zIndex ?? 300) + 1
            : 100 + Math.round(y / 2);
      ch.node.style.zIndex = String(z);
      ch.node.dataset.pose = seat?.pose ?? "stand";
      if (seat?.pose === "swing") {
        // Swing around the top bar of the swing.
        const swing = scene.props.find((p) => p.id === "swing")!;
        const pivotY = swing.y + 24;
        ch.body.style.transformOrigin = `50% ${((pivotY - (y - ch.h)) / ch.h) * 100}%`;
      } else ch.body.style.transformOrigin = "";
      propNodes.get("swing")?.classList.toggle("is-on", chars.some((c) => c.state.seat === "swing"));
    };

    function say(ch: CharRun, text: string): void {
      ch.node.querySelector(".dm-bubble")?.remove();
      const b = el("p", { class: "dm-bubble", text });
      ch.node.append(b);
      later(() => b.remove(), 1600);
      speak(text);
    }

    function sleepTick(ch: CharRun): void {
      if (ch.state.seat !== "bed") return;
      fx("zzz", ch.state.x + 40, ch.state.y - ch.h * 0.7, { dx: 60, dy: -120, ms: 1800 });
    }
    const zzzTimer = window.setInterval(() => {
      for (const ch of chars) sleepTick(ch);
    }, 1400);

    for (const state of mem.chars) {
      const h = CHAR_HEIGHT[state.id];
      const w = h * CHAR_ASPECT[state.id];
      const body = el("img", { class: "dm-char__body", attrs: { src: character(state.id), alt: "", draggable: "false" } });
      const node = el("div", { class: "dm-char", attrs: { role: "button", tabindex: "0", "aria-label": nameOf(state.id) } }, [body]);
      const ch: CharRun = { state, node, body, w, h };
      chars.push(ch);
      world.append(node);
      placeChar(ch);
      body.style.animationDelay = `${-Math.random() * 3}s`;
      const tapChar = (): void => {
        audio.unlock();
        // Задание «угости»: нажатие на героя работает так же, как перетаскивание еды.
        if (questGive(ch)) return;
        if (ch.state.seat === "bed") {
          say(ch, night ? "Спокойной ночи!" : "Ещё минуточку…");
          audio.play("note");
          return;
        }
        anim(body, "is-hop", 600);
        audio.play(CHAR_SOUND[ch.state.id] ?? "boing");
        const list = PHRASES[ch.state.id];
        say(ch, list[Math.floor(Math.random() * list.length)]!);
        idle();
      };
      // The character is a button for the keyboard too (Enter / Space), like the props.
      scope.listen(node, "keydown", (e) => {
        const ke = e as KeyboardEvent;
        if (ke.repeat) return;
        const k = ke.key;
        if (k === "Enter" || k === " ") {
          e.preventDefault();
          tapChar();
        }
      });
      releaseOnLostCapture(node);
      scope.add(
        freeDrag(node, {
          onTap: tapChar,
          onStart: () => {
            audio.unlock();
            audio.play("pick");
            ch.state.seat = null;
            ch.node.style.zIndex = "990";
            ch.node.dataset.pose = "stand";
            propNodes.get("swing")?.classList.toggle("is-on", chars.some((c) => c.state.seat === "swing"));
          },
          onDrop: (_c, moved) => {
            const fx0 = ch.state.x + moved.x / unit;
            const fy0 = ch.state.y + moved.y / unit;
            const seat = nearestSeat(scene.seats, fx0, fy0, taken());
            if (seat) sitDown(ch, seat, false);
            else {
              const p = clampFoot(fx0, fy0, scene.floor);
              ch.state.x = p.x;
              ch.state.y = p.y;
              audio.play("tap");
              placeChar(ch);
            }
            anim(body, "is-land", 400);
            idle();
          },
        }),
      );
    }

    function nameOf(id: CharId): string {
      return { ryzhik: "Рыжик", mama: "Мама", papa: "Папа", belka: "Белочка", ezhik: "Ёжик", mishka: "Мишка" }[id];
    }

    /** Посадить героя: сразу (перетаскивание) или подбежав (нажатие на место). */
    function sitDown(ch: CharRun, seat: Seat, run: boolean): void {
      const apply = (): void => {
        ch.state.x = seat.x;
        ch.state.y = seat.y;
        ch.state.seat = seat.id;
        placeChar(ch);
        audio.play("snap");
        discover(`seat:${seat.id}`);
        if (seat.pose === "sleep") say(ch, "Баю-бай…");
        if (seat.pose === "swing") say(ch, "Ух ты-ы!");
        if (seat.pose === "sit") say(ch, "Посижу немножко!");
        emitQuest({ kind: "sit", seat: seat.id, char: ch.state.id });
      };
      if (!run) {
        apply();
        return;
      }
      ch.state.seat = null;
      ch.node.classList.add("is-moving");
      ch.state.x = seat.x;
      ch.state.y = seat.y;
      placeChar(ch);
      audio.play("whoosh");
      later(() => {
        ch.node.classList.remove("is-moving");
        // Палец уже повёл героя дальше: посадка не перетягивает его назад.
        if (ch.node.classList.contains("is-dragging")) return;
        apply();
        anim(ch.body, "is-land", 400);
      }, 420);
    }

    /** Нажатие на кровать, качели, пенёк… — Рыжик сам подбегает и садится. */
    function seatFromTap(seatId: string): void {
      const seat = seatOf(seatId);
      const rz = chars.find((c) => c.state.id === "ryzhik");
      if (!seat || !rz) return;
      if (rz.state.seat === seat.id) {
        emitQuest({ kind: "sit", seat: seat.id, char: "ryzhik" });
        return;
      }
      if (taken().has(seat.id)) return;
      sitDown(rz, seat, true);
    }

    // ---------------- carried things (food, toys)
    type Carry = { id: CarryId; x: number; y: number; node: HTMLElement; stop: () => void };
    const carries: Carry[] = [];

    function placeCarry(item: Carry): void {
      place(item.node, item.x - CARRY_SIZE / 2, item.y - CARRY_SIZE, CARRY_SIZE, CARRY_SIZE);
      item.node.style.zIndex = String(100 + Math.round(item.y / 2) + 1);
    }

    function removeCarry(item: Carry): void {
      item.stop();
      item.node.remove();
      carries.splice(carries.indexOf(item), 1);
    }

    /** Угостить или дать игрушку: одинаково от перетаскивания и от нажатия на героя. */
    function giveTo(who: CharRun, item: Carry): void {
      const r = react(who.state.id, item.id);
      if (r === "play") {
        anim(who.body, "is-hop", 600);
        say(who, "Давай играть!");
        audio.play("boing");
        item.x = clampFoot(who.state.x + (Math.random() > 0.5 ? 160 : -160), 0, 0).x;
        item.y = clampFoot(0, who.state.y + 20, scene.floor + 40).y;
        item.node.classList.add("is-falling");
        placeCarry(item);
        later(() => item.node.classList.remove("is-falling"), 700);
      } else {
        item.node.style.transition = "none";
        removeCarry(item);
        anim(who.body, "is-chew", 900);
        audio.play("yum");
        if (r === "love") {
          say(who, "Моё любимое!");
          burst("heart", who.state.x, who.state.y - who.h * 0.8, 5);
          discover(`fav:${who.state.id}`);
        } else say(who, "Ням-ням!");
      }
      emitQuest({ kind: "give", item: item.id, to: who.state.id });
    }

    function spawnCarry(id: CarryId, fromX: number, fromY: number, toX: number, toY: number): void {
      if (carries.length >= MAX_CARRY) removeCarry(carries[0]!);
      const node = svgNode(CARRY_ART[id], "dm-carry");
      node.setAttribute("role", "img");
      node.setAttribute("aria-label", CARRY_NAME[id]);
      node.removeAttribute("aria-hidden");
      const item: Carry = { id, x: fromX, y: fromY, node, stop: () => undefined };
      carries.push(item);
      world.append(node);
      placeCarry(item);
      const land = clampFoot(toX, toY, scene.floor + 40);
      frame(() => frame(() => {
          node.classList.add("is-falling");
          item.x = land.x;
          item.y = land.y;
          placeCarry(item);
          later(() => node.classList.remove("is-falling"), 700);
        }),
      );
      const lostCapture = (e: Event): void => {
        node.dispatchEvent(pe("pointercancel", (e as PointerEvent).pointerId));
      };
      node.addEventListener("lostpointercapture", lostCapture);
      const stopDrag = freeDrag(node, {
        onTap: () => {
          audio.unlock();
          if (id === "car") {
            const dir = item.x > WORLD_W / 2 ? -1 : 1;
            node.classList.add("is-driving");
            node.style.setProperty("--flip", dir < 0 ? "-1" : "1");
            item.x = clampFoot(item.x + dir * 380, item.y, 0).x;
            placeCarry(item);
            audio.play("honk");
            later(() => node.classList.remove("is-driving"), 1100);
          } else if (id === "ball") {
            anim(node, "is-bounce", 900);
            audio.play("boing");
          } else {
            anim(node, "is-wiggle", 500);
            audio.play("pop");
          }
        },
        onStart: () => {
          audio.play("pick");
          node.style.zIndex = "995";
        },
        onDrop: (_c, moved) => {
          const x = item.x + moved.x / unit;
          const y = item.y + moved.y / unit - CARRY_SIZE / 2;
          const who = chars.find((ch) => Math.abs(ch.state.x - x) < ch.w * 0.55 && y < ch.state.y && y > ch.state.y - ch.h);
          if (who) {
            giveTo(who, item);
            return;
          }
          const p = clampFoot(x, y + CARRY_SIZE / 2, scene.floor + 40);
          const fall = p.y > y + CARRY_SIZE / 2 + 5;
          item.x = p.x;
          item.y = p.y;
          if (fall) node.classList.add("is-falling");
          placeCarry(item);
          later(() => node.classList.remove("is-falling"), 700);
        },
      });
      // Eaten or pushed-out things go away one by one: drop their listener with them.
      item.stop = () => {
        stopDrag();
        node.removeEventListener("lostpointercapture", lostCapture);
      };
    }

    // ---------------- gentle guidance: after a pause, one undiscovered thing calls
    let idleTimer = 0;
    function idle(): void {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        void finds.load().then((list) => {
          // The scene may be gone while the store was read: don't touch detached props.
          if (scope.disposed) return;
          const box = scroller.getBoundingClientRect();
          const fresh = scene.props.filter((p) => p.tap !== "none" && !list.includes(`${scene.id}:${p.id}`));
          const visible = fresh.filter((p) => {
            const n = propNodes.get(p.id);
            if (!n) return false;
            const r = n.getBoundingClientRect();
            const cx = (r.left + r.right) / 2;
            const cy = (r.top + r.bottom) / 2;
            return cx > box.left && cx < box.right && cy > box.top && cy < box.bottom;
          });
          const pick = visible[Math.floor(Math.random() * visible.length)];
          if (pick) propNodes.get(pick.id)?.classList.add("is-calling");
        });
      }, 7000);
    }
    idle();

    // ---------------- задания комнаты: панель, подсветка цели, радость Рыжика
    const CHEER_MOVE: Record<CheerAnim, { cls: string; ms: number } | null> = {
      hop: { cls: "is-hop", ms: 600 },
      dance: { cls: "is-dancing", ms: 3200 },
      chew: { cls: "is-chew", ms: 900 },
      rock: { cls: "is-rocking", ms: 2700 },
      sleep: null,
      swing: null,
    };
    const panel = el("button", { class: "dm-quest", attrs: { type: "button" } }, [
      el("span", { class: "dm-quest__step" }),
      el("span", { class: "dm-quest__dots", attrs: { "aria-hidden": "true" } }, [0, 1, 2].map(() => el("i", { class: "dm-quest__dot" }))),
      el("span", { class: "dm-quest__text" }),
      el("span", { class: "dm-quest__go" }),
    ]);
    stage.insertBefore(panel, scroller);
    scope.add(() => panel.remove());
    scope.add(() => nightBtn.classList.remove("is-target"));
    let mode: "quest" | "free" = "quest";
    let run: QuestRun | null = null;
    let flash: { step: string; text: string } | null = null;
    let started = false;
    let targetNode: HTMLElement | null = null;

    const questList = (): Quest[] => questsOf(scene.id);
    const doneList = (): string[] => [...doneQuests];
    const questById = (id: string): Quest | undefined => questList().find((q) => q.id === id);

    function currentGoal(): Goal | undefined {
      if (mode !== "quest" || !run || flash) return undefined;
      const quest = questById(run.id);
      return quest ? goalOf(quest, run) : undefined;
    }

    function paintPanel(): void {
      const step = panel.querySelector(".dm-quest__step")!;
      const text = panel.querySelector(".dm-quest__text")!;
      const go = panel.querySelector(".dm-quest__go")!;
      const total = questList().length;
      const done = doneIn(scene.id, doneList()).length;
      [...panel.querySelectorAll(".dm-quest__dot")].forEach((d, i) => d.classList.toggle("is-on", i < done));
      panel.classList.toggle("is-free", mode === "free");
      if (flash) {
        step.textContent = flash.step;
        text.textContent = flash.text;
        go.textContent = "✦";
        panel.setAttribute("aria-label", flash.text);
        return;
      }
      if (mode === "free") {
        step.textContent = "✦";
        text.textContent = "Играй свободно: нажимай на картинки!";
        go.textContent = "Задания";
        panel.setAttribute("aria-label", "Играй свободно. Нажми, чтобы вернуться к заданиям");
        return;
      }
      const active = activeQuest(scene.id, doneList());
      if (!active) {
        step.textContent = `${total}/${total}`;
        text.textContent = "Все задания выполнены!";
        go.textContent = "Ещё раз";
        panel.setAttribute("aria-label", "Все задания выполнены. Нажми, чтобы начать ещё раз");
        return;
      }
      const r = run && run.id === active.quest.id ? run : startRun(active.quest);
      const goal = goalOf(active.quest, r)!;
      const need = goal.kind === "tap" ? (goal.times ?? 1) : 1;
      step.textContent = `${active.index + 1}/${total}`;
      text.textContent = need > 1 ? `${goal.text} (${r.taps}/${need})` : goal.text;
      go.textContent = "Где?";
      panel.setAttribute("aria-label", `Задание ${active.index + 1} из ${total}: ${goal.text} Нажми, чтобы показать цель`);
    }

    function markTarget(node: HTMLElement): void {
      targetNode?.classList.remove("is-target");
      targetNode = node;
      node.classList.add("is-target");
      later(() => {
        node.classList.remove("is-target");
        if (targetNode === node) targetNode = null;
      }, 2600);
    }

    /** На телефоне мир шире экрана: подводим цель к середине, чтобы её было видно. */
    function reveal(node: HTMLElement): void {
      if (!scroller.classList.contains("is-scroll")) return;
      const r = node.getBoundingClientRect();
      const box = scroller.getBoundingClientRect();
      const left = r.left - box.left + scroller.scrollLeft + r.width / 2 - scroller.clientWidth / 2;
      const top = r.top - box.top + scroller.scrollTop + r.height / 2 - scroller.clientHeight / 2;
      scroller.scrollLeft = Math.min(Math.max(0, scroller.scrollWidth - scroller.clientWidth), Math.max(0, left));
      scroller.scrollTop = Math.min(Math.max(0, scroller.scrollHeight - scroller.clientHeight), Math.max(0, top));
    }

    const hasItem = (goal: Goal): boolean =>
      goal.kind === "feed"
        ? carries.some((c) => c.id === goal.food)
        : goal.kind === "play"
          ? carries.some((c) => !isFood(c.id))
          : false;

    function showTarget(): void {
      const goal = currentGoal();
      if (!goal) return;
      let target = targetOf(goal);
      // Вещи ещё нет в комнате: подсказываем, где её взять.
      if ((goal.kind === "feed" || goal.kind === "play") && !hasItem(goal)) target = { kind: "prop", id: goal.from };
      if (target.kind === "night") {
        nightBtn.classList.add("is-target");
        later(() => nightBtn.classList.remove("is-target"), 2600);
        showHint("Нажми кнопку сверху", 2200);
        return;
      }
      if (target.kind === "char") {
        const ch = chars.find((c) => c.state.id === target.id);
        if (!ch) return;
        markTarget(ch.node);
        reveal(ch.node);
        bubbleAt(ch.state.x, ch.state.y - ch.h, nameOf(ch.state.id));
        return;
      }
      const node = propNodes.get(target.id);
      const prop = scene.props.find((p) => p.id === target.id);
      if (!node || !prop) return;
      markTarget(node);
      reveal(node);
      bubbleAt(prop.x + prop.w / 2, prop.y, prop.name);
    }

    /** Нажатие на героя во время задания «угости/дай игрушку» — то же, что перетащить вещь. */
    function questGive(ch: CharRun): boolean {
      const goal = currentGoal();
      if (!goal || (goal.kind !== "feed" && goal.kind !== "play") || goal.to !== ch.state.id) return false;
      const item = carries.find((c) => (goal.kind === "feed" ? c.id === goal.food : !isFood(c.id)));
      if (!item) {
        const src = propNodes.get(goal.from);
        if (src) {
          markTarget(src);
          reveal(src);
        }
        say(ch, goal.kind === "feed" ? "Сначала возьми угощение!" : "Сначала возьми игрушку!");
        return true;
      }
      giveTo(ch, item);
      return true;
    }

    function celebrate(quest: Quest): void {
      const rz = chars.find((c) => c.state.id === "ryzhik");
      if (!rz) return;
      const cheer = quest.cheer;
      const move = CHEER_MOVE[cheer.anim];
      if (move) anim(rz.body, move.cls, move.ms);
      burst(cheer.fx, rz.state.x, rz.state.y - rz.h * 0.75, 6, 180);
      audio.play(cheer.sound);
      say(rz, cheer.phrase);
    }

    function emitQuest(e: QuestEvent): void {
      if (mode !== "quest" || !run || flash) return;
      const quest = questById(run.id);
      if (!quest) return;
      const res = stepRun(run, quest, e);
      run = res.run;
      if (res.questDone) {
        completeQuest(quest);
        return;
      }
      if (res.goalDone) {
        audio.play("ding");
        replayClass(panel, "is-step");
        later(() => panel.classList.remove("is-step"), 600);
      }
      paintPanel();
      if (res.goalDone) checkAlready();
    }

    function completeQuest(quest: Quest): void {
      const index = questList().indexOf(quest);
      doneQuests.add(questFindId(quest.id));
      void finds.add(questFindId(quest.id));
      run = null;
      flash = { step: `${index + 1}/${questList().length}`, text: quest.cheer.phrase };
      paintPanel();
      celebrate(quest);
      later(() => {
        flash = null;
        if (activeQuest(scene.id, doneList())) startQuest();
        else {
          paintPanel();
          showRoomDone();
        }
      }, 1600);
    }

    function startQuest(): void {
      const active = activeQuest(scene.id, doneList());
      run = active ? startRun(active.quest) : null;
      paintPanel();
      if (active) {
        replayClass(panel, "is-next");
        later(() => panel.classList.remove("is-next"), 500);
      }
      checkAlready();
    }

    /** Шаг уже сделан (ночь наступила, торшер горит, Рыжик на месте) — не просим его снова. */
    function checkAlready(): void {
      const goal = currentGoal();
      if (!goal) return;
      if (goal.kind === "night" && night === goal.on) emitQuest({ kind: "night", on: night });
      else if (goal.kind === "tap" && goal.on !== undefined && mem.props[goal.prop]?.on === goal.on) {
        emitQuest({ kind: "tap", prop: goal.prop, on: goal.on });
      } else if (goal.kind === "sit") {
        const rz = chars.find((c) => c.state.id === "ryzhik");
        if (rz?.state.seat === goal.seat) emitQuest({ kind: "sit", seat: goal.seat, char: "ryzhik" });
      }
    }

    function restartRoom(): void {
      for (const q of questList()) doneQuests.delete(questFindId(q.id));
      mode = "quest";
      flash = null;
      // «Ещё раз» — комната как сначала: герои на своих местах, предметы в исходном виде.
      mem.chars = scene.cast.map((c) => ({ ...c, seat: null }));
      chars.forEach((ch, i) => {
        ch.state = mem.chars[i]!;
        placeChar(ch);
      });
      for (const p of scene.props) {
        const st = mem.props[p.id]!;
        st.n = p.n ?? 0;
        st.on = p.tap === "curtains";
      }
      for (const item of [...carries]) removeCarry(item);
      repaintNight();
      startQuest();
      void forgetRoomQuests(scene.id);
    }

    function showRoomDone(): void {
      if (stage.querySelector(".dm-done")) return;
      const next = nextRoomId(scene.id, SCENE_META.map((s) => s.id));
      const nextBtn = el(
        "button",
        {
          class: "btn btn--play",
          attrs: { type: "button", "data-icon": "next" },
          on: {
            click: () => {
              audio.unlock();
              audio.play("click");
              navigateGame("domik", next);
            },
          },
        },
        [el("span", { text: "Следующая комната →" })],
      );
      const card = el("div", { class: "praise dm-done" }, [
        el("div", { class: "praise__card", attrs: { role: "dialog", "aria-live": "polite" } }, [
          el("p", { class: "praise__title", text: "Все задания в комнате выполнены!" }),
          starRow(3, "stars stars--big"),
          el("p", { class: "praise__text", text: `«${scene.title}»: все три задания готовы. Что дальше?` }),
          el("div", { class: "praise__actions" }, [
            nextBtn,
            el(
              "button",
              {
                class: "btn btn--ghost",
                attrs: { type: "button" },
                on: {
                  click: () => {
                    audio.unlock();
                    audio.play("click");
                    mode = "free";
                    card.remove();
                    paintPanel();
                  },
                },
              },
              [el("span", { text: "Играть свободно" })],
            ),
            el(
              "button",
              {
                class: "btn btn--ghost",
                attrs: { type: "button", "data-icon": "again" },
                on: {
                  click: () => {
                    audio.unlock();
                    audio.play("click");
                    card.remove();
                    restartRoom();
                  },
                },
              },
              [el("span", { text: "Ещё раз" })],
            ),
          ]),
        ]),
      ]);
      stage.append(card);
      scope.add(() => card.remove());
      frame(() => card.classList.add("is-open"));
      audio.play("win");
      later(() => {
        if (card.isConnected) nextBtn.focus({ preventScroll: true });
      }, 60);
    }

    function onPanelTap(): void {
      if (flash) return;
      if (mode === "free") {
        mode = "quest";
        if (!run) startQuest();
        else paintPanel();
        return;
      }
      if (!activeQuest(scene.id, doneList())) {
        restartRoom();
        return;
      }
      showTarget();
    }
    panel.addEventListener("click", () => {
      audio.unlock();
      audio.play("tap");
      onPanelTap();
    });

    /** Первый запуск — когда прочитаны находки; позже панель просто перерисовывается. */
    function ensureQuest(): void {
      if (!started) {
        started = true;
        startQuest();
      } else paintPanel();
    }

    // ---------------- layout
    const resize = (): void => {
      const box = scroller.getBoundingClientRect();
      if (box.width < 10 || box.height < 10) return;
      const fit = fitWorld(box.width, box.height);
      world.style.width = `${fit.w}px`;
      world.style.height = `${fit.h}px`;
      scroller.classList.toggle("is-scroll", fit.scroll);
      unit = fit.w / WORLD_W;
      world.style.setProperty("--u", String(unit));
    };
    const observer = new ResizeObserver(resize);
    observer.observe(scroller);
    resize();
    repaintNight();
    if (findsReady) ensureQuest();
    // Day, night and the other states of each thing, before the room can be played.
    const ahead: string[] = [];
    for (const nightFlag of [false, true]) {
      ahead.push(...urlsInMarkup(scene.back(nightFlag)));
      for (const prop of scene.props) {
        const steps = prop.n ?? 0;
        for (let n = 0; n <= steps; n++) {
          for (const on of [false, true]) ahead.push(...urlsInMarkup(prop.art({ night: nightFlag, n, on })));
        }
      }
    }
    for (const member of scene.cast) ahead.push(character(member.id));
    const boot = bootWhenReady(world, ahead);
    // Start with Ryzhik in view on a scrolling phone.
    frame(() => {
      const rz = chars.find((c) => c.state.id === "ryzhik");
      if (rz && scroller.classList.contains("is-scroll")) scroller.scrollLeft = rz.state.x * unit - scroller.clientWidth / 2;
      // On a phone held sideways show the ground, where everyone stands.
      scroller.scrollTop = scroller.scrollHeight;
    });

    return {
      stop: () => {
        boot.stop();
        observer.disconnect();
        window.clearInterval(zzzTimer);
        window.clearTimeout(idleTimer);
        scope.dispose();
        for (const c of [...carries]) removeCarry(c);
        // remember where everyone is
        mem.chars = chars.map((c) => ({ ...c.state }));
      },
      repaintNight,
      repaintQuest: ensureQuest,
      emitQuest,
    };
  }

  let hintTimer = 0;
  let hintGone = 0;
  /** Same toast as the shared hint, but the timers die with the house. */
  const showHint = (text: string, ms: number): void => {
    window.clearTimeout(hintTimer);
    window.clearTimeout(hintGone);
    view.querySelector(".hint")?.remove();
    const node = el("p", { class: "hint", attrs: { role: "status" }, text });
    view.append(node);
    node.classList.add("is-open");
    hintTimer = window.setTimeout(() => {
      hintTimer = 0;
      if (!node.isConnected) return;
      node.classList.remove("is-open");
      hintGone = window.setTimeout(() => {
        hintGone = 0;
        node.remove();
      }, 300);
    }, ms);
  };
  const clearHint = (): void => {
    window.clearTimeout(hintTimer);
    window.clearTimeout(hintGone);
    hintTimer = 0;
    hintGone = 0;
  };

  let introduced = false;
  const stopRoute = listenGame("domik", ([id]) => {
    const i = SCENE_META.findIndex(scene => scene.id === id);
    if (i < 0) {
      sceneGen++;
      stopScene?.(); stopScene = null; repaintNight = null; repaintQuest = null; sendQuestEvent = null; current = -1;
      clearHint();
      audio.setTheme("domik");
      view.className = "screen screen--list game--domik";
      view.replaceChildren(toolbar("Домик Рыжика", goHome), tabs);
      return;
    }
    show(i);
    void finds.load().then(list => {
      if (introduced || disposed || !view.isConnected || current !== i || list.length) return;
      introduced = true;
      const tip = "Вверху ждёт задание: нажми на панель — и цель подсветится. А можно просто играть!";
      showHint(tip, 4200); speak(tip);
    });
  });
  return () => {
    disposed = true;
    sceneGen++;
    stopRoute();
    stopScene?.();
    clearHint();
    view.remove();
  };
}
