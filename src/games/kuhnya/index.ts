import { audio } from "../../shared/audio";
import { character } from "../../shared/assets";
import { el, replayClass } from "../../shared/dom";
import { draggable, dropSelectedAt, pickedNode, selectPiece, unpick, type Point } from "../../shared/drag";
import { gameFinds } from "../../shared/finds";
import { goHome } from "../../shared/router";
import { reducedMotion, useStyles } from "../../shared/style";
import { confirmLeave, svgNode, toolbar } from "../../shared/ui";
import { voiceIdFor } from "../../shared/voice-lines";
import { centre, showDrag, showTap, whenIdle } from "../../shared/guide";
import baseCss from "../../shared/base.css?inline";
import { createScope } from "../../shared/lifecycle";
import { bootWhenReady } from "../../shared/preload";
import css from "./style.css?inline";
import { BIN, FIRE, INGREDIENT_ART, KNIFE, PLATE, TOOL_ART, dishNode } from "./art";
import {
  addToTool,
  allFinds,
  BITES_TO_FULL,
  cook,
  GUEST_IDS,
  GUESTS,
  INGREDIENT_IDS,
  INGREDIENTS,
  SAY,
  stepHint,
  taste,
  type Dish,
  type GuestId,
  type Op,
  type Reaction,
} from "./logic";

const TOOLS: Array<{ op: Op; name: string; ask: string }> = [
  { op: "cut", name: "Доска", ask: "Стучи по доске — режем!" },
  { op: "fry", name: "Сковородка", ask: "Жарим!" },
  { op: "boil", name: "Кастрюля", ask: "Варим!" },
  { op: "blend", name: "Блендер", ask: "Нажми на блендер!" },
];

/** How long a dish stays on the plate after it lands. A toddler needs time to see it. */
export const PLATE_HOLD_MS = 8000;
const PLATE_FADE_MS = 450;

/**
 * The scenery and the reaction faces each load once per session. A failed
 * chunk is forgotten (the promise cache is cleared), so «Ещё раз» really
 * downloads it again instead of replaying the same rejection.
 */
let sceneJob: Promise<typeof import("./scene")> | null = null;
function loadSceneChunk(): Promise<typeof import("./scene")> {
  if (!sceneJob) {
    sceneJob = import("./scene").catch((err: unknown) => {
      sceneJob = null;
      throw err;
    });
  }
  return sceneJob;
}
let facesJob: Promise<typeof import("./faces")> | null = null;
function loadFacesChunk(): Promise<typeof import("./faces")> {
  if (!facesJob) {
    facesJob = import("./faces").catch((err: unknown) => {
      facesJob = null;
      throw err;
    });
  }
  return facesJob;
}

const SOUND: Record<Reaction, Parameters<typeof audio.play>[0]> = {
  love: "win",
  yum: "yum",
  ok: "tap",
  yuck: "yuck",
  raw: "yuck",
  sour: "boing",
  spicy: "whoosh",
  burnt: "chop",
};

/** «Кухня Рыжика»: cook anything, feed a guest, watch the reaction. Nothing to lose. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  const finds = gameFinds("kuhnya");
  const all = allFinds();
  let found = 0;
  let guest: GuestId = "ryzhik";
  let bites = 0;
  let busyEating = false;
  const scope = createScope();
  const { later } = scope;

  /** The picked food or dish (keyboard/tap-tap), if it belongs to this kitchen. */
  const pickedPiece = (): HTMLElement | null => {
    const p = pickedNode();
    return p && (p.classList.contains("kt-food") || p.classList.contains("kt-dish")) ? p : null;
  };

  const INTRO_HINT = "Положи еду на сковородку или в кастрюлю и угости гостя! Лишнее можно убрать в ведро.";
  let started = false;
  let hintTimer = 0;
  let hintGone = 0;
  /** Same toast as the shared hint, but the timers die with the kitchen. */
  function showHint(text: string, ms: number): void {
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
  }
  function clearHint(): void {
    window.clearTimeout(hintTimer);
    window.clearTimeout(hintGone);
    hintTimer = 0;
    hintGone = 0;
  }
  /** The intro hint asks for the first move; once it is made, the hint has nothing left to say. */
  function startPlaying(): void {
    started = true;
    const node = view.querySelector(".hint");
    if (node?.textContent === INTRO_HINT) {
      clearHint();
      node.remove();
    }
  }

  const score = el("span", { class: "list__score" });
  const paintScore = (): void => {
    score.textContent = `✦ ${found}/${all.length}`;
    score.setAttribute("aria-label", `Найдено реакций: ${found} из ${all.length}`);
  };
  void finds.load().then((list) => {
    if (scope.disposed) return;
    found = list.filter((id) => all.includes(id)).length;
    paintScore();
    // The child may have already put food in a tool while the list was loading.
    if (list.length === 0 && !started) showHint(INTRO_HINT, 4200);
  });

  // ------------------------------------------------ guest
  const fig = el("img", { class: "kt-guest__fig", attrs: { alt: "", draggable: "false" } });
  const face = el("span", { class: "kt-face", attrs: { "aria-hidden": "true" } });
  const bubble = el("p", { class: "kt-bubble", attrs: { role: "status" } });
  const mood = el("span", { class: "kt-mood", attrs: { hidden: "" } });
  const meter = el("span", { class: "kt-meter", attrs: { "aria-hidden": "true" } });
  const picker = el(
    "div",
    { class: "kt-picker", attrs: { role: "group", "aria-label": "Кого угощаем" } },
    GUEST_IDS.map((id) =>
      el(
        "button",
        {
          class: "kt-picker__btn",
          attrs: { type: "button", "aria-label": GUESTS[id].name, "data-id": id },
          on: { click: () => pickGuest(id) },
        },
        [el("img", { attrs: { src: character(id), alt: "", draggable: "false" } })],
      ),
    ),
  );
  const served = el("div", { class: "kt-served" });
  const plate = svgNode(PLATE, "kt-plate");
  plate.append(served);
  // v22: the plate is a way to serve, not just a picture: a tap feeds the guest.
  plate.removeAttribute("aria-hidden");
  plate.setAttribute("role", "button");
  plate.setAttribute("tabindex", "0");
  plate.setAttribute("data-drop", "");
  plate.setAttribute("aria-label", "Тарелка: угостить гостя");
  const stand = el("div", { class: "kt-guest__stand", attrs: { role: "button", tabindex: "0", "data-drop": "", "aria-label": "Гость" } }, [fig, face, mood, bubble]);
  const back = svgNode("", "kt-guest__back");
  const tableArt = svgNode("", "kt-table__art");
  const guestBox = el("section", { class: "kt-guest", attrs: { "aria-label": "Гость" } }, [
    back,
    picker,
    stand,
    el("div", { class: "kt-table" }, [tableArt, plate]),
    meter,
  ]);
  // The backdrop and table cloth are heavy scenery: they load once the guest
  // and the tools are already on screen, with a retry and an unmount guard.
  // Bumped on every attempt: a chunk that arrives late paints nothing.
  let sceneGen = 0;
  const sceneRetry = el("button", {
    class: "btn btn--play kt-scene-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: {
      click: () => {
        audio.unlock();
        audio.play("tap");
        loadScene();
      },
    },
  });
  guestBox.append(sceneRetry);
  const loadScene = (attempt = 0): void => {
    const gen = ++sceneGen;
    sceneRetry.hidden = true;
    void loadSceneChunk()
      .then(({ KITCHEN, TABLE }) => {
        if (scope.disposed || gen !== sceneGen || !back.isConnected) return;
        back.innerHTML = KITCHEN;
        tableArt.innerHTML = TABLE;
      })
      .catch(() => {
        if (scope.disposed || gen !== sceneGen) return;
        if (attempt < 2) {
          later(() => {
            if (gen === sceneGen) loadScene(attempt + 1);
          }, 800);
          return;
        }
        // Two quiet retries failed: offer a visible «Ещё раз», never a blank wall.
        sceneRetry.hidden = false;
      });
  };
  loadScene();

  // The reaction face badge: same clean loading, with its own «Ещё раз».
  let faceGen = 0;
  let facePending: Reaction | null = null;
  const faceRetry = el("button", {
    class: "btn btn--play kt-face-retry",
    attrs: { type: "button", hidden: "" },
    text: "Ещё раз",
    on: {
      click: () => {
        audio.unlock();
        audio.play("tap");
        if (facePending) paintFace(facePending);
      },
    },
  });
  guestBox.append(faceRetry);
  function paintFace(r: Reaction): void {
    const gen = ++faceGen;
    faceRetry.hidden = true;
    void loadFacesChunk()
      .then(({ faceArt }) => {
        if (scope.disposed || gen !== faceGen || !face.isConnected) return;
        facePending = null;
        face.replaceChildren(svgNode(faceArt(r)));
        replayClass(face, "is-on");
      })
      .catch(() => {
        if (scope.disposed || gen !== faceGen) return;
        facePending = r;
        faceRetry.hidden = false;
      });
  }

  let plateToken = 0;
  function clearPlate(): void {
    plateToken++;
    served.classList.remove("is-leaving");
    served.replaceChildren();
  }
  /** The dish drops onto the plate and stays until the hold ends, or the next dish replaces it. */
  function landOnPlate(dish: Dish): void {
    const token = ++plateToken;
    served.classList.remove("is-leaving");
    const node = dishNode(dish);
    served.replaceChildren(node);
    replayClass(node, "is-land");
    plateBurst();
    later(() => {
      if (token !== plateToken) return;
      served.classList.add("is-leaving");
      later(() => {
        if (token !== plateToken) return;
        served.replaceChildren();
        served.classList.remove("is-leaving");
      }, PLATE_FADE_MS);
    }, PLATE_HOLD_MS);
  }

  const SPARK_COLORS = ["#ffc94a", "#ff8a3d", "#f27aa0", "#7cc46a", "#6db3d4", "#9b6cd8"];
  /** The plate «catches» the food: a little squash, a ring and confetti stars around it. */
  function plateBurst(): void {
    replayClass(plate, "is-catch");
    if (reducedMotion()) return;
    for (const n of plate.querySelectorAll(".kt-spark, .kt-ring")) n.remove();
    const ring = el("i", { class: "kt-ring" });
    plate.append(ring);
    later(() => ring.remove(), 900);
    const count = 9;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const reach = 80 + Math.random() * 40;
      const s = el("i", { class: `kt-spark${i % 3 === 0 ? " kt-spark--heart" : ""}` });
      s.style.setProperty("--sx", `${Math.round(Math.cos(a) * reach)}px`);
      s.style.setProperty("--sy", `${Math.round(Math.sin(a) * reach * 0.7 - 24)}px`);
      s.style.setProperty("--c", SPARK_COLORS[i % SPARK_COLORS.length]!);
      s.style.animationDelay = `${60 + i * 18}ms`;
      plate.append(s);
      later(() => s.remove(), 1100);
    }
  }

  function paintMeter(): void {
    meter.replaceChildren(...Array.from({ length: BITES_TO_FULL }, (_, i) => el("i", { class: i < bites ? "is-on" : "" })));
  }

  /** A tap on the guest serves the finished dish, or wipes the funny face. */
  const tapGuest = (): void => {
    if (serveReady()) return;
    const tinted = ["is-yuck", "is-raw", "is-spicy", "is-burnt"].some((c) => fig.classList.contains(c));
    if (!tinted && mood.hidden) return;
    audio.unlock();
    audio.play("tap");
    clearMood();
  };
  scope.listen(stand, "click", tapGuest);
  scope.listen(plate, "click", tapGuest);
  // Keyboard: Enter/Space feeds the picked dish, or serves what is ready.
  const guestKey = (e: KeyboardEvent): void => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat) return;
    if (pickedPiece()) dropSelectedAt(centre(guestBox));
    else tapGuest();
  };
  scope.listen(stand, "keydown", guestKey);
  scope.listen(plate, "keydown", guestKey);

  const MOOD: Partial<Record<Reaction, string>> = {
    yuck: "Не любит",
    raw: "Не любит",
    love: "Любит!",
    yum: "Вкусно!",
  };

  function clearMood(): void {
    fig.className = "kt-guest__fig";
    face.classList.remove("is-on");
    mood.hidden = true;
    mood.textContent = "";
    // A face still on its way (or a failed one) belongs to the old mood.
    faceGen++;
    facePending = null;
    faceRetry.hidden = true;
  }

  function pickGuest(id: GuestId): void {
    audio.unlock();
    audio.play("tap");
    guest = id;
    bites = 0;
    clearPlate();
    paintMeter();
    fig.src = character(id);
    fig.alt = GUESTS[id].name;
    for (const b of picker.querySelectorAll<HTMLElement>(".kt-picker__btn")) b.classList.toggle("is-on", b.dataset.id === id);
    clearMood();
    replayClass(fig, "is-hop");
    const hello: Record<GuestId, string> = {
      ryzhik: "Я хочу есть!",
      mama: "Что у нас на обед?",
      mishka: "Р-р-р, хочу кушать!",
      papa: "Что попробуем?",
      belka: "Чем угостишь?",
      ezhik: "Фыр! Угостишь?",
    };
    say(hello[id]);
  }

  function speak(text: string, fallback?: string): void {
    const id = voiceIdFor(text);
    if (id && audio.hasVoice(id)) audio.say(id);
    else if (fallback) audio.say(fallback);
    else if (id) audio.say(id);
  }

  function say(text: string, ms = 1800, fallback?: string): void {
    bubble.textContent = text;
    replayClass(bubble, "is-open");
    later(() => bubble.classList.remove("is-open"), ms);
    speak(text, fallback);
  }


  function puff(kind: "heart" | "steam" | "smoke" | "drop" | "star", count = 5): void {
    if (reducedMotion()) return;
    const stand = guestBox.querySelector(".kt-guest__stand")!;
    for (let i = 0; i < count; i++) {
      const p = el("i", { class: `kt-puff kt-puff--${kind}` });
      p.style.left = `${35 + Math.random() * 30}%`;
      p.style.top = `${20 + Math.random() * 15}%`;
      p.style.setProperty("--dx", `${(Math.random() - 0.5) * 120}px`);
      p.style.animationDelay = `${i * 90}ms`;
      stand.append(p);
      later(() => p.remove(), 1600 + i * 90);
    }
  }

  function feed(dish: Dish): void {
    if (busyEating) return;
    busyEating = true;
    startPlaying();
    landOnPlate(dish);
    const who = guest;
    const r = taste(who, dish);
    audio.play("munch");
    later(() => audio.play("yum"), 380);
    replayClass(fig, "is-chew");
    later(() => {
      void finds.add(`${who}:${r}`).then((isNew) => {
        if (scope.disposed || !isNew) return;
        found++;
        paintScore();
        replayClass(score, "is-bump");
      });
      // The child may already be talking to someone else. Don't move the reaction across.
      if (guest !== who) {
        busyEating = false;
        return;
      }
      // The reaction faces load on the first feeding, not with the kitchen.
      paintFace(r);
      fig.className = "kt-guest__fig";
      replayClass(fig, `is-${r}`);
      audio.play(SOUND[r]);
      const fallback = r === "yum" || r === "love" ? "v26" : r === "yuck" ? "v27" : undefined;
      const list = SAY[r];
      say(list[Math.floor(Math.random() * list.length)]!, 1800, fallback);
      const moodText = MOOD[r];
      if (moodText) {
        mood.hidden = false;
        mood.textContent = moodText;
        mood.classList.toggle("is-no", r === "yuck" || r === "raw");
        mood.classList.toggle("is-yes", r === "love" || r === "yum");
      } else {
        mood.hidden = true;
        mood.textContent = "";
      }
      if (r === "yuck" || r === "raw") {
        later(() => {
          if (guest !== who) return;
          showHint("Нажми на гостя — снова обычный вид.", 2800);
          speak("Нажми на гостя — снова обычный вид.");
        }, 1600);
      }
      if (r === "love") puff("heart", 6);
      if (r === "spicy") puff("steam", 7);
      if (r === "burnt") puff("smoke", 6);
      if (r === "yuck" || r === "raw") puff("drop", 3);
      if (r === "yum") puff("star", 3);
      bites++;
      paintMeter();
      later(() => {
        busyEating = false;
        if (guest !== who) return;
        if (bites >= BITES_TO_FULL) {
          say("Спасибо, пока хватит!", 2200);
          replayClass(fig, "is-full");
          audio.play("magic");
          later(() => {
            if (guest !== who) return;
            bites = 0;
            paintMeter();
            say("Ой, опять хочется есть!");
          }, 4200);
        }
      }, 1300);
    }, 900);
  }

  // ------------------------------------------------ tools
  type ToolRun = { op: Op; node: HTMLElement; slot: HTMLElement; contents: Dish[]; done: boolean; chops: number; timer: number; stops: Array<() => void> };
  const tools: ToolRun[] = TOOLS.map(({ op, name }) => {
    const slot = el("span", { class: "kt-tool__slot" });
    const node = el(
      "div",
      { class: `kt-tool kt-tool--${op}`, attrs: { role: "button", tabindex: "0", "aria-label": name, "data-op": op, "data-drop": "" } },
      [svgNode(TOOL_ART[op], "kt-tool__art"), slot, el("span", { class: "kt-tool__name", text: name })],
    );
    // The painted pictures are still: the knife and the fire move on top of them.
    if (op === "cut") node.append(svgNode(KNIFE, "kt-tool__knife"));
    if (op === "fry" || op === "boil") node.append(svgNode(FIRE, "kt-tool__fire"));
    return { op, node, slot, contents: [], done: false, chops: 0, timer: 0, stops: [] };
  });
  // One cleanup per tool: repaints replace the dish handlers instead of piling up.
  for (const t of tools) scope.add(() => t.stops.forEach((stop) => stop()));
  // A div, not a <button>: a real button would eat the tap-tap drop (PASS in
  // drag.ts), and a picked dish could never be put into the bin by two taps.
  const binAction = (): void => {
    audio.unlock();
    audio.play("tap");
    showHint("Сюда тащи, что не нужно.", 2600);
    speak("Сюда тащи, что не нужно.");
  };
  const bin = el(
    "div",
    {
      class: "kt-bin",
      attrs: { role: "button", tabindex: "0", "aria-label": "Ведро: убери, что не нужно", "data-drop": "" },
      on: { click: binAction },
    },
    [svgNode(BIN, "kt-bin__art"), el("span", { class: "kt-bin__name", text: "Убрать" })],
  );
  scope.listen(bin, "keydown", (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat) return;
    if (pickedPiece()) dropSelectedAt(centre(bin));
    else binAction();
  });

  // ------------------------------------------------ active station and step line
  /** The tool the child picked last: it stands big on the table in front of the guest. */
  let active: ToolRun | null = null;
  const stationName = el("span", { class: "kt-station__name" });
  const stationArt = el("span", { class: "kt-station__art", attrs: { "aria-hidden": "true" } });
  const stationSlot = el("span", { class: "kt-station__slot", attrs: { "aria-hidden": "true" } });
  const stationFire = svgNode(FIRE, "kt-station__fire");
  const stationKnife = svgNode(KNIFE, "kt-station__knife");
  const stationSteam = el("span", { class: "kt-station__steam", attrs: { "aria-hidden": "true" } }, [el("i"), el("i"), el("i")]);
  const station = el(
    "div",
    {
      class: "kt-station",
      attrs: { role: "button", tabindex: "0", "data-drop": "", "aria-label": "Рабочий стол", hidden: "" },
      on: { click: stationAction },
    },
    [stationName, el("span", { class: "kt-station__board" }, [stationArt, stationFire, stationSlot, stationSteam, stationKnife])],
  );
  guestBox.append(station);
  scope.listen(station, "keydown", (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (e.repeat) return;
    if (pickedPiece()) dropSelectedAt(centre(station));
    else stationAction();
  });

  const stepText = el("span", { class: "kt-step__text" });
  const stepGo = el("button", {
    class: "kt-step__go",
    attrs: { type: "button", hidden: "" },
    text: "Угостить!",
    on: {
      click: () => {
        audio.unlock();
        serveReady();
      },
    },
  });
  const stepBar = el("div", { class: "kt-step", attrs: { role: "status" } }, [stepText, stepGo]);

  function stationAction(): void {
    const t = active;
    if (!t) return;
    audio.unlock();
    if (t.done && t.contents.length > 0) serveReady();
    else useTool(t);
  }

  /** The tool whose dish is ready: the one the child is working on comes first. */
  function readyTool(): ToolRun | null {
    if (active && active.done && active.contents.length > 0) return active;
    return tools.find((t) => t.done && t.contents.length > 0) ?? null;
  }

  /** A tap on the guest, the plate or «Угостить!» serves the finished dish at once. */
  function serveReady(): boolean {
    const t = readyTool();
    if (!t || busyEating) return false;
    const dish = t.contents[0]!;
    t.contents = t.contents.slice(1);
    t.done = false;
    t.chops = 0;
    paintTool(t);
    feed(dish);
    return true;
  }

  function setActive(t: ToolRun | null): void {
    active = t;
    for (const x of tools) x.node.classList.toggle("is-active", x === t);
    paintStation();
    paintStep();
    // On a narrow phone the tools scroll sideways: bring the chosen one into view.
    t?.node.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  let stationOp: Op | null = null;
  function paintStation(): void {
    const t = active;
    station.hidden = !t;
    if (!t) {
      stationOp = null;
      return;
    }
    if (stationOp !== t.op) {
      stationOp = t.op;
      station.className = `kt-station kt-station--${t.op}`;
      stationArt.innerHTML = TOOL_ART[t.op];
      const name = TOOLS.find((x) => x.op === t.op)!.name;
      stationName.textContent = name;
      station.setAttribute("aria-label", `${name}: рабочий стол`);
    }
    station.classList.toggle("is-busy", t.node.classList.contains("is-busy"));
    station.classList.toggle("is-ready", t.done);
    stationSlot.replaceChildren(...t.contents.map((dish) => dishNode(dish)));
    paintChops(t);
  }

  /** Cut marks on the food: one line per tap, until the third tap slices it. */
  function paintChops(t: ToolRun): void {
    if (t.op !== "cut" || t.done) return;
    const hosts = t === active ? [t.slot, stationSlot] : [t.slot];
    for (const host of hosts) {
      const dish = host.querySelector<HTMLElement>(".kt-dish");
      if (!dish) continue;
      for (const n of dish.querySelectorAll(".kt-cutline")) n.remove();
      for (let i = 0; i < Math.min(t.chops, 2); i++) {
        const line = el("i", { class: "kt-cutline" });
        line.style.setProperty("--k", String(i));
        dish.append(line);
      }
    }
  }

  function paintStep(): void {
    const t = active ?? readyTool();
    stepText.textContent = stepHint(t?.op ?? null, t?.contents.length ?? 0, t?.done ?? false, t?.node.classList.contains("is-busy") ?? false);
    const ready = readyTool() !== null;
    stepGo.hidden = !ready;
    plate.classList.toggle("is-call", ready);
  }

  function paintTool(t: ToolRun): void {
    t.stops.forEach((stop) => stop());
    t.stops = [];
    for (const n of t.slot.querySelectorAll(".kt-dish")) n.remove();
    t.contents.forEach((dish, i) => {
      const node = dishNode(dish);
      node.style.setProperty("--i", String(i));
      t.slot.append(node);
      t.stops.push(
        draggable(node, {
          onStart: () => audio.play("pick"),
          // While the tool still works, a tap on the dish is a tap on the tool (chop, blend).
          onTap: () => !t.done,
          onDrop: (at) => {
            const target = targetAt(at);
            if (!target) return "none";
            if (target.kind === "tool" && target.tool === t) return false;
            if (target.kind === "bin") {
              t.contents.splice(i, 1);
              t.done = false;
              audio.play("whoosh");
              paintTool(t);
              return true;
            }
            if (target.kind === "guest") {
              if (busyEating) return false;
              t.contents.splice(i, 1);
              t.done = false;
              paintTool(t);
              feed(dish);
              return true;
            }
            if (put(target.tool, dish)) {
              t.contents.splice(i, 1);
              t.done = false;
              paintTool(t);
              return true;
            }
            return false;
          },
        }),
      );
    });
    t.node.classList.toggle("is-full", t.contents.length > 0);
    if (t === active) paintStation();
    paintStep();
  }

  function put(t: ToolRun, dish: Dish): boolean {
    if (t.done && t.op !== "boil") {
      // A finished dish is still there: make room first.
      showHint("Сначала забери готовое!", 1400);
      audio.play("miss");
      return false;
    }
    const next = addToTool(t.contents, dish, t.op);
    if (!next) {
      replayClass(t.node, "is-nope");
      audio.play("miss");
      return false;
    }
    // The old contents are gone: their cooking timer must not finish the new ones.
    window.clearTimeout(t.timer);
    t.node.classList.remove("is-busy");
    t.contents = next;
    t.done = false;
    t.chops = 0;
    startPlaying();
    audio.play("pop");
    paintTool(t);
    // Wherever the food came from (a drag, two taps or a tap on the shelf),
    // the tool it landed in becomes the big station in front of the guest.
    setActive(t);
    if (t.op === "fry" || t.op === "boil") startCooking(t);
    if (t.op === "cut") say("Стучи по доске!", 1200);
    if (t.op === "blend" && t.contents.length === 1) say("Нажми на блендер!", 1200);
    return true;
  }

  function startCooking(t: ToolRun): void {
    window.clearTimeout(t.timer);
    t.node.classList.add("is-busy");
    audio.play(t.op === "fry" ? "sizzle" : "bubble");
    if (t.op === "fry") say("Жарим!", 1200);
    if (t.op === "boil") say("Варим!", 1200);
    paintStation();
    paintStep();
    t.timer = window.setTimeout(() => finish(t), 1700);
  }

  function finish(t: ToolRun): void {
    t.node.classList.remove("is-busy");
    const dish = cook(t.contents, t.op);
    if (!dish) return;
    t.contents = [dish];
    t.done = true;
    paintTool(t);
    replayClass(t.node, "is-ready");
    audio.play("ding");
  }

  function useTool(t: ToolRun): void {
    audio.unlock();
    setActive(t);
    if (t.done && t.contents.length > 0) {
      const dish = t.slot.querySelector<HTMLElement>(".kt-dish");
      if (dish && selectPiece(dish)) return;
    }
    if (t.contents.length === 0) {
      // An empty tool is a choice, not a mistake: it becomes the station and
      // the next tap on any food lands right in it.
      startPlaying();
      replayClass(t.node, "is-wiggle");
      audio.play("pop");
      say("Давай готовить! Что положим?", 1600);
      return;
    }
    if (t.op === "cut" && !t.done) {
      t.chops++;
      replayClass(t.node, "is-chop");
      if (t === active) replayClass(station, "is-chop");
      audio.play("chop");
      paintChops(t);
      if (t.chops >= 3) finish(t);
      return;
    }
    if (t.op === "blend" && !t.done && !t.node.classList.contains("is-busy")) {
      window.clearTimeout(t.timer);
      t.node.classList.add("is-busy");
      audio.play("blend");
      later(() => audio.play("blend"), 400);
      paintStation();
      paintStep();
      t.timer = window.setTimeout(() => finish(t), 1500);
      return;
    }
    replayClass(t.node, "is-wiggle");
  }

  for (const t of tools) {
    t.node.addEventListener("click", () => useTool(t));
    t.node.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      // Holding the key must not chop/blend over and over (one press = one act).
      if (e.repeat) return;
      // Keyboard: put the picked food/dish into this tool (the tap-tap drop).
      if (pickedPiece()) {
        dropSelectedAt(centre(t.node));
        return;
      }
      useTool(t);
    });
  }

  // ------------------------------------------------ drop targets
  type Target = { kind: "tool"; tool: ToolRun } | { kind: "guest" } | { kind: "bin" };
  const inside = (node: Element, p: Point, pad = 0): boolean => {
    const r = node.getBoundingClientRect();
    return p.x > r.left - pad && p.x < r.right + pad && p.y > r.top - pad && p.y < r.bottom + pad;
  };
  /** The station stands inside the guest card, but a drop on it goes to its tool. */
  const overStation = (p: Point): boolean => {
    if (!active || station.hidden) return false;
    return station.getBoundingClientRect().width > 0 && inside(station, p, 6);
  };
  function targetAt(p: Point): Target | null {
    for (const tool of tools) if (inside(tool.node, p, 6)) return { kind: "tool", tool };
    if (overStation(p)) return { kind: "tool", tool: active! };
    if (inside(bin, p, 6)) return { kind: "bin" };
    if (inside(guestBox, p)) return { kind: "guest" };
    return null;
  }

  // ------------------------------------------------ pantry
  const pantry = el("div", { class: "kt-pantry", attrs: { role: "list", "aria-label": "Продукты" } });
  for (const id of INGREDIENT_IDS) {
    const node = el("div", { class: "kt-food", attrs: { role: "listitem", tabindex: "0", "aria-label": INGREDIENTS[id].name } }, [
      svgNode(INGREDIENT_ART[id], "kt-food__art"),
    ]);
    pantry.append(node);
    // Keyboard: Enter/Space picks the food up (or puts it down again).
    scope.listen(node, "keydown", (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      audio.unlock();
      if (pickedNode() === node) unpick();
      else if (active && put(active, { parts: [id], ops: [] })) return;
      else if (selectPiece(node)) audio.play("pick");
    });
    scope.add(
      draggable(node, {
        onStart: () => {
          audio.unlock();
          audio.play("pick");
          say(`${INGREDIENTS[id].name}!`, 1400);
        },
        // A tap on the shelf while a tool is active puts the food straight in it.
        onTap: () => {
          if (!active || pickedNode()) return false;
          return put(active, { parts: [id], ops: [] });
        },
        onMove: (p) => {
          const over = (t: ToolRun): boolean => inside(t.node, p, 6) || (t === active && overStation(p));
          for (const t of tools) t.node.classList.toggle("is-over", over(t));
          guestBox.classList.toggle("is-over", !tools.some(over) && inside(guestBox, p));
        },
        onDrop: (at) => {
          for (const t of tools) t.node.classList.remove("is-over");
          guestBox.classList.remove("is-over");
          const target = targetAt(at);
          const dish: Dish = { parts: [id], ops: [] };
          if (!target) return "none";
          if (target.kind === "bin") return false;
          if (target.kind === "guest") {
            if (busyEating) return false;
            feed(dish);
            return true;
          }
          return put(target.tool, dish);
        },
      }),
    );
  }
  // A sideways swipe scrolls the row; a drag up still reaches the guest.
  // Side by side, the row scrolls down and the drag goes across to the guest.
  let pantryAxis: MediaQueryList | null = null;
  try {
    pantryAxis = window.matchMedia("(min-aspect-ratio: 5/4)");
  } catch {
    pantryAxis = null;
  }
  const syncPantryTouch = (): void => {
    const action = pantryAxis?.matches ? "pan-y" : "pan-x";
    for (const food of pantry.querySelectorAll<HTMLElement>(".kt-food")) food.style.touchAction = action;
  };
  syncPantryTouch();
  if (pantryAxis && typeof pantryAxis.addEventListener === "function") {
    const axis = pantryAxis;
    axis.addEventListener("change", syncPantryTouch);
    scope.add(() => axis.removeEventListener("change", syncPantryTouch));
  }

  // ------------------------------------------------ screen
  const view = el("div", { class: "screen screen--play game--kuhnya" }, [
    toolbar("Кухня Рыжика", () => confirmLeave(goHome), el("span", { class: "toolbar__tools" }, [score])),
    el("div", { class: "kt-layout" }, [
      guestBox,
      el("div", { class: "kt-work" }, [stepBar, el("div", { class: "kt-tools" }, [...tools.map((t) => t.node), bin]), pantry]),
    ]),
  ]);
  root.append(view);
  // Food and every guest, before the kitchen can be played.
  scope.add(bootWhenReady(view, GUEST_IDS.map((id) => character(id))).stop);
  paintScore();
  pickGuest("ryzhik");
  paintStep();

  // Nobody here reads yet: after a pause a hand shows the next thing to try.
  let demo = 0;
  scope.add(
    whenIdle(() => {
      const ready = readyTool();
      const readyDish = ready?.slot.querySelector(".kt-dish");
      if (readyDish) return showDrag(centre(readyDish), centre(guestBox));
      const working = tools.find((t) => (t.op === "cut" || t.op === "blend") && t.contents.length > 0 && !t.done);
      if (working) return showTap(centre(working.node));
      // The new first step: tap a tool, then tap food — the hand shows both.
      if (!active) return showTap(centre(tools[demo++ % tools.length]!.node));
      const foods = [...pantry.querySelectorAll<HTMLElement>(".kt-food")];
      const lovedId = GUESTS[guest].loves[0];
      const loved = foods.find((f) => f.getAttribute("aria-label") === INGREDIENTS[lovedId!]!.name);
      const food = loved ?? foods[0];
      if (food) showTap(centre(food));
    }, 6000),
  );

  // Alt-tab or an incoming call takes the finger away without a pointerup:
  // cancel whatever is still held, so no piece stays stuck to the cursor.
  const held = new Map<Element, number>();
  const heldNode = (e: Event): Element | null => (e.target as Element).closest?.("[data-drag]") ?? null;
  scope.listen<PointerEvent>(view, "pointerdown", (e) => {
    const node = heldNode(e);
    if (node && !held.has(node)) held.set(node, e.pointerId);
  }, true);
  const forget = (e: Event): void => {
    const node = heldNode(e);
    if (node) held.delete(node);
  };
  scope.listen(view, "pointerup", forget, true);
  scope.listen(view, "pointercancel", forget, true);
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

  return () => {
    scope.dispose();
    clearHint();
    for (const t of tools) window.clearTimeout(t.timer);
    view.remove();
  };
}

