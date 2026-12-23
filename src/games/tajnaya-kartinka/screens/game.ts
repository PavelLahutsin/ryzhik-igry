import { audio } from "../../../shared/audio";
import heroUrl from "../../../shared/assets/characters/ryzhik.webp";
import { INTROS, gameConfig, getLevel, getWorld } from "../data/levels";
import { EFFECT_TIME, Game, type ItemKind } from "../game/engine";
import { bootWhenReady, loadImage } from "../../../shared/preload";
import markerUrl from "../assets/marker.webp";
import { drawGame, loadMarker, pointerToCell, sizeCanvas, type IconKind } from "../game/render";
import { starsFor } from "../game/stars";
import { navigate } from "../router";
import { confirmLeave } from "../../../shared/ui";
import { markCompleted } from "../storage";
import { el } from "../ui/dom";
import { iconCanvas } from "../ui/icons";
import { toolbar } from "../ui/toolbar";

const ITEM_NOTE: Record<ItemKind, string> = {
  heart: "Сердечко!",
  snail: "Пчёлки медленные!",
  honey: "Пчёлки едят мёд!",
  shield: "Пузырь! Пчёлки не страшны",
  star: "Звёздочка!",
};

export const HINT = "Веди Рыжика пальцем по полю или нажимай стрелки на клавиатуре.";
export const WORLD_HINT = "Веди Рыжика по дорожке и замкни её, чтобы открыть часть картинки. Берегись пчёлок!";

const KEYS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  A: { x: -1, y: 0 },
  D: { x: 1, y: 0 },
  W: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
};

const HEART_PATH =
  "M16 27.5S4 19.2 4 11.8C4 7.8 7.1 5 10.8 5c2.3 0 4.3 1.2 5.2 3.1C16.9 6.2 18.9 5 21.2 5 24.9 5 28 7.8 28 11.8c0 7.4-12 15.7-12 15.7z";

export function renderGame(root: HTMLElement, levelId: string): () => void {
  const level = getLevel(levelId);
  if (!level) {
    navigate("/levels", { replace: true });
    return () => undefined;
  }

  // Upright phone: a nearly square field with bigger cells (picture is centre-cropped).
  const portrait = window.innerHeight > window.innerWidth * 1.15;
  const game = new Game(gameConfig(level, portrait));
  const world = getWorld(level.worldId);
  const percent = el("div", {
    class: "hud-percent",
    text: label(game.progress()),
    attrs: { "aria-live": "polite" },
  });
  const livesHud = makeLives(game.maxLives, game.lives);
  const note = el("p", { class: "game__note", text: WORLD_HINT, attrs: { "aria-live": "polite" } });
  const goalFill = el("span", { class: "goal__fill" });
  const goal = el("div", { class: "goal", attrs: { "aria-hidden": "true" } }, [
    goalFill,
    el("span", { class: "goal__star", text: "★" }),
  ]);
  const hud = el("div", { class: "hud" }, [livesHud, goal]);
  const effectsHud = el("div", { class: "hud-effects", attrs: { "aria-live": "polite" } });
  const canvas = el("canvas", { class: "field", attrs: { "aria-label": "Игровое поле" } });
  const stage = el("div", { class: "game__stage" }, [canvas]);
  const retryBtn = el("button", {
    class: "btn btn--play",
    text: "Ещё раз",
    attrs: { type: "button" },
  });
  const retry = el(
    "div",
    {
      class: "retry",
      attrs: {
        hidden: "",
        role: "dialog",
        "aria-labelledby": "retry-title",
        "aria-modal": "true",
      },
    },
    [
      el("p", {
        class: "retry__msg",
        text: "Попробуем ещё раз!",
        attrs: { id: "retry-title" },
      }),
      retryBtn,
    ],
  );
  const intro = level.intro ? INTROS[level.intro] : null;
  const introBtn = el("button", { class: "btn btn--play", text: "Играть", attrs: { type: "button" } });
  const introCard = intro
    ? el(
        "div",
        {
          class: "retry intro is-open",
          attrs: { role: "dialog", "aria-labelledby": "intro-title", "aria-modal": "true" },
        },
        [
          level.intro === "howto"
            ? el("img", { class: "intro__hero", attrs: { src: heroUrl, alt: "", draggable: "false" } })
            : iconCanvas(level.intro as IconKind, 112, "intro__icon"),
          el("p", { class: "intro__eyebrow", text: level.intro === "howto" ? "Привет!" : "Новое!" }),
          el("p", { class: "retry__msg", text: intro.title, attrs: { id: "intro-title" } }),
          el("p", { class: "intro__text", text: intro.text }),
          introBtn,
        ],
      )
    : null;
  const body = el("div", { class: "game__body" }, [hud, stage, effectsHud, note, retry, introCard]);
  const view = el("div", { class: "screen screen--game", style: { "--world": world?.color ?? "#ffb23f" } }, [
    toolbar(level.title, () => confirmLeave(() => navigate("/levels")), percent),
    body,
  ]);
  root.append(view);
  // No recording matches this level-specific instruction; keep it visible.
  if (introCard) {
    game.paused = true;
    introBtn.addEventListener("click", () => {
      game.paused = false;
      introCard.remove();
      note.textContent = WORLD_HINT;
      canvas.focus();
    });
  }

  const paintGoal = (): void => {
    goalFill.style.width = `${Math.round(game.progress() * 100)}%`;
    percent.textContent = label(game.progress());
  };
  paintGoal();

  const effectChips = new Map<string, HTMLElement>();
  const paintEffects = (): void => {
    for (const kind of ["snail", "honey", "shield"] as const) {
      const left = game.won ? 0 : game.effects[kind];
      let chip = effectChips.get(kind);
      if (left > 0) {
        if (!chip) {
          chip = el("span", { class: "effect" }, [iconCanvas(kind, 34), el("span", { class: "effect__bar" })]);
          effectChips.set(kind, chip);
          effectsHud.append(chip);
        }
        const bar = chip.querySelector<HTMLElement>(".effect__bar");
        if (bar) bar.style.width = `${Math.round((left / EFFECT_TIME[kind]) * 100)}%`;
      } else if (chip) {
        chip.remove();
        effectChips.delete(kind);
      }
    }
  };

  let noteTimer = 0;
  let navTimer = 0;
  const audioTimers: number[] = [];
  const laterAudio = (fn: () => void, ms: number): void => {
    audioTimers.push(window.setTimeout(() => {
      if (!disposed) fn();
    }, ms));
  };
  const flashNote = (text: string, ms = 1200): void => {
    note.textContent = text;
    note.classList.remove("is-flash");
    void note.offsetWidth;
    note.classList.add("is-flash");
    window.clearTimeout(noteTimer);
    noteTimer = window.setTimeout(() => {
      if (!disposed && !game.won && !game.failed) {
        note.textContent = HINT;
        note.classList.remove("is-flash");
      }
    }, ms);
  };

  // The field stays covered until the picture and the marker are decoded.
  let disposed = false;
  let picture: HTMLImageElement | null = null;
  let picturesReady = false;
  const pictureReady = loadImage(level.image).then((img) => {
    picture = img;
  });
  const boot = bootWhenReady(stage, [markerUrl], pictureReady);
  void boot.then(() => {
    if (!disposed) picturesReady = true;
  });
  void loadMarker().catch(() => undefined);

  let cell = 16;
  let frame = 0;
  let last = performance.now();
  let pointerId: number | null = null;

  const resize = (): void => {
    // Fit the stage to the field so a phone held upright has no empty box around it.
    const gap = 10;
    const others = hud.offsetHeight + effectsHud.offsetHeight + note.offsetHeight + gap * 3;
    const freeH = Math.max(120, body.clientHeight - others);
    const wantH = (body.clientWidth * (game.rows + 1.4)) / (game.cols + 1.4);
    // Measure against the full width, then hug the canvas so the frame
    // stays a border and not an empty tray beside a short field.
    stage.style.width = "100%";
    stage.style.height = `${Math.floor(Math.min(freeH, wantH))}px`;
    const sized = sizeCanvas(canvas, stage, game.cols, game.rows);
    stage.style.width = "max-content";
    stage.style.height = "max-content";
    cell = sized.cell;
  };
  resize();
  const resizeObs = new ResizeObserver(resize);
  resizeObs.observe(body);
  const resizeFrame = requestAnimationFrame(() => {
    if (!disposed) resize();
  });

  // Browser zoom or a move to a monitor with another scale changes
  // devicePixelRatio without resizing the body, which would leave the canvas
  // blurry. Watch the current ratio and re-arm for the new one on each change.
  let disarmDpr: (() => void) | null = null;
  const watchDpr = (): void => {
    disarmDpr?.();
    disarmDpr = null;
    if (disposed || typeof window.matchMedia !== "function") return;
    let query: MediaQueryList;
    try {
      query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    } catch {
      return;
    }
    const onChange = (): void => {
      if (disposed) return;
      resize();
      watchDpr();
    };
    if (typeof query.addEventListener === "function") {
      query.addEventListener("change", onChange);
      disarmDpr = () => query.removeEventListener("change", onChange);
    } else if (typeof query.addListener === "function") {
      // Older Safari / jsdom: the deprecated listener API is the only option.
      query.addListener(onChange);
      disarmDpr = () => query.removeListener(onChange);
    }
  };
  watchDpr();

  const paintLives = (lost = false): void => {
    livesHud.setAttribute("aria-label", livesLabel(game.lives, game.maxLives));
    const icons = livesHud.querySelectorAll(".heart");
    icons.forEach((icon, index) => {
      const empty = index >= game.lives;
      icon.classList.toggle("is-empty", empty);
      icon.classList.toggle("is-lost", lost && index === game.lives);
    });
  };

  const showRetry = (): void => {
    retry.removeAttribute("hidden");
    retry.classList.add("is-open");
    retryBtn.focus();
  };

  const hideRetry = (): void => {
    retry.setAttribute("hidden", "");
    retry.classList.remove("is-open");
  };

  const restartLevel = (): void => {
    game.restart();
    paintGoal();
    paintEffects();
    note.textContent = HINT;
    paintLives();
    hideRetry();
    canvas.focus();
  };
  retryBtn.addEventListener("click", restartLevel);

  const stopWin = game.on("win", () => {
    audio.play("reveal");
    laterAudio(() => audio.play("win"), 500);
    percent.textContent = "100%";
    goalFill.style.width = "100%";
    stage.classList.add("is-won");
    note.classList.add("is-joy");
    note.classList.remove("is-flash");
    note.textContent = "Картинка открыта!";
    paintEffects();
    const saved = markCompleted(level.id, starsFor(game.hits));
    navTimer = window.setTimeout(() => {
      void saved.then(() => {
        if (!disposed) navigate(`/win/${level.id}`, { replace: true });
      });
    }, 1100);
  });
  const stopCapture = game.on("capture", () => {
    audio.play("snap");
    paintGoal();
  });
  const stopItem = game.on("item", () => {
    if (game.lastItem) flashNote(ITEM_NOTE[game.lastItem]);
    audio.play("powerup");
    paintLives();
    paintGoal();
    paintEffects();
  });
  const stopRewind = game.on("rewind", () => {
    audio.play("buzz");
    laterAudio(() => audio.play("hurt"), 120);
    audio.say("v14");
    paintLives(true);
    if (game.failed) return;
    flashNote("Ещё раз!", 800);
  });
  const stopFail = game.on("fail", () => {
    note.textContent = "";
    showRetry();
  });

  let effectsAt = 0;
  const tick = (now: number): void => {
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (picturesReady) game.update(dt);
    if (now - effectsAt > 200) {
      effectsAt = now;
      paintEffects();
    }
    const ctx = canvas.getContext("2d");
    if (ctx) drawGame(ctx, game, picturesReady && picture && picture.naturalWidth > 0 ? picture : null, cell, now);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  const point = (event: PointerEvent): void => {
    const at = pointerToCell(canvas, event, cell);
    game.setDragTarget(at.x, at.y);
  };

  const onDown = (event: PointerEvent): void => {
    audio.unlock();
    if (!picturesReady || game.won || game.failed || game.paused) return;
    // One finger leads: a second touch must not steal the drag mid-path.
    if (pointerId !== null) return;
    pointerId = event.pointerId;
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // the pointer is already gone: the drag still works without capture
    }
    point(event);
    event.preventDefault();
  };
  const onMove = (event: PointerEvent): void => {
    if (pointerId !== event.pointerId) return;
    point(event);
    event.preventDefault();
  };
  const onUp = (event: PointerEvent): void => {
    if (pointerId !== event.pointerId) return;
    pointerId = null;
    game.release();
  };
  // A lost capture, a blurred window or a hidden tab never delivers keyup /
  // pointerup: drop the held direction so Ryzhik does not walk on by himself.
  const dropInput = (): void => {
    if (pointerId !== null) {
      try {
        if (canvas.hasPointerCapture?.(pointerId)) canvas.releasePointerCapture(pointerId);
      } catch {
        // the pointer is already gone
      }
    }
    pointerId = null;
    game.release();
  };
  const onVisibility = (): void => {
    if (document.hidden) dropInput();
  };

  const onKey = (event: KeyboardEvent): void => {
    if (!picturesReady || game.failed || game.paused) return;
    const dir = KEYS[event.key];
    if (!dir) return;
    event.preventDefault();
    if (event.type === "keydown" && !event.repeat) {
      audio.unlock();
      game.setDirection(dir.x, dir.y);
    }
    if (event.type === "keyup") {
      // Stop only if this key matches the current direction.
      if (game.dirX === dir.x && game.dirY === dir.y) game.release();
    }
  };

  canvas.tabIndex = 0;
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("lostpointercapture", onUp);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", dropInput);
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    disposed = true;
    boot.stop();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(resizeFrame);
    resizeObs.disconnect();
    disarmDpr?.();
    disarmDpr = null;
    stopWin();
    stopCapture();
    stopRewind();
    stopItem();
    window.clearTimeout(noteTimer);
    window.clearTimeout(navTimer);
    for (const t of audioTimers) window.clearTimeout(t);
    audioTimers.length = 0;
    stopFail();
    retryBtn.removeEventListener("click", restartLevel);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    canvas.removeEventListener("lostpointercapture", onUp);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
    window.removeEventListener("blur", dropInput);
    document.removeEventListener("visibilitychange", onVisibility);
    view.remove();
  };
}

/** Progress towards the goal: 100% means the picture opens. */
function label(progress: number): string {
  return `${Math.floor(progress * 100)}%`;
}

function livesLabel(left: number, total: number): string {
  const word = left === 1 ? "сердечко" : left >= 2 && left <= 4 ? "сердечка" : "сердечек";
  return `Осталось ${left} ${word} из ${total}`;
}

function makeLives(total: number, left: number): HTMLElement {
  const node = el("div", {
    class: "hud-lives",
    attrs: { role: "img", "aria-label": livesLabel(left, total) },
  });
  for (let i = 0; i < total; i++) node.append(heartIcon(i < left));
  return node;
}

function heartIcon(full: boolean): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("class", full ? "heart" : "heart is-empty");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", HEART_PATH);
  svg.append(path);
  return svg;
}
