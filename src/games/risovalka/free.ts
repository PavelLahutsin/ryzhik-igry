/**
 * «Свободное рисование» in «Обводилка» ("#/risovalka/free"): a blank page,
 * big colour buttons, a thick and a thin brush, an eraser and «Чистый лист».
 * No tasks, no stars — just drawing.
 */
import { audio } from "../../shared/audio";
import { el } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { navigateGame } from "../../shared/router";
import { confirmLeave, toolbar } from "../../shared/ui";
import { BRUSH, COLORS } from "./free-card";

// The palette data and the list card live in free-card.ts (part of the entry);
// only the drawing sheet below is lazy. Re-exported so existing imports keep working.
export { BRUSH, COLORS, freeCard } from "./free-card";

const GAME = "risovalka";

export function freeRoute(root: HTMLElement): () => void {
  document.body.dataset.route = "play";
  const scope = createScope();
  let color = COLORS[0]![0];
  let width: number = BRUSH.thick;
  let erasing = false;

  const canvas = el("canvas", { class: "rv-free__canvas", attrs: { "aria-label": "Лист для рисования" } }) as HTMLCanvasElement;
  const paper = el("div", { class: "rv-free__paper" }, [canvas]);
  const colorBtns = COLORS.map(([c, name]) =>
    el("button", { class: "rv-free__color", style: { background: c }, attrs: { type: "button", "aria-label": name }, on: { click: () => pickColor(c) } }),
  );
  const thick = el("button", { class: "rv-free__tool rv-free__tool--thick", attrs: { type: "button", "aria-label": "Толстая кисть" }, on: { click: () => pickWidth(BRUSH.thick) } }, [el("i")]);
  const thin = el("button", { class: "rv-free__tool rv-free__tool--thin", attrs: { type: "button", "aria-label": "Тонкая кисть" }, on: { click: () => pickWidth(BRUSH.thin) } }, [el("i")]);
  const eraser = el("button", { class: "rv-free__tool rv-free__tool--eraser", attrs: { type: "button", "aria-label": "Ластик" }, on: { click: () => pickEraser() } }, [el("i")]);
  const clear = el("button", { class: "rv-free__tool rv-free__tool--clear", attrs: { type: "button", "aria-label": "Чистый лист" }, on: { click: () => wipe() } }, [el("span", { text: "Чистый лист" })]);
  const palette = el("div", { class: "rv-free__palette" }, [el("div", { class: "rv-free__colors" }, colorBtns), el("div", { class: "rv-free__tools" }, [thick, thin, eraser, clear])]);
  const view = el("div", { class: `screen screen--play game--${GAME} rv-free` }, [
    toolbar("Свободное рисование", () => confirmLeave(() => navigateGame(GAME, "/"))),
    el("div", { class: "stage rv-free__stage" }, [paper, palette]),
  ]);
  root.append(view);
  const ctx = canvas.getContext("2d")!;

  function paint(): void {
    colorBtns.forEach((b, i) => b.classList.toggle("is-on", !erasing && COLORS[i]![0] === color));
    thick.classList.toggle("is-on", !erasing && width === BRUSH.thick);
    thin.classList.toggle("is-on", !erasing && width === BRUSH.thin);
    eraser.classList.toggle("is-on", erasing);
    for (const b of [...colorBtns, thick, thin, eraser]) b.setAttribute("aria-pressed", String(b.classList.contains("is-on")));
    view.style.setProperty("--brush", color);
  }
  function pickColor(c: string): void {
    audio.unlock();
    audio.play("pick");
    color = c;
    erasing = false;
    if (width === BRUSH.eraser) width = BRUSH.thick;
    paint();
  }
  function pickWidth(w: number): void {
    audio.play("tap");
    width = w;
    erasing = false;
    paint();
  }
  function pickEraser(): void {
    audio.play("tap");
    erasing = true;
    paint();
  }
  // One undo step, local to this sheet. A canvas copy survives rotation too.
  const copy = (): HTMLCanvasElement => {
    const sheet = document.createElement("canvas");
    sheet.width = canvas.width;
    sheet.height = canvas.height;
    sheet.getContext("2d")!.drawImage(canvas, 0, 0);
    return sheet;
  };
  let saved: HTMLCanvasElement | null = null;
  // Ink in its own pixels. Resize always scales from this, so flipping the
  // phone back and forth does not shrink the drawing.
  let ink: HTMLCanvasElement | null = null;
  let sized = false;
  let scale = 1;
  let last: { x: number; y: number } | null = null;
  let pointer: number | null = null;
  const release = (id: number): void => {
    try {
      canvas.releasePointerCapture?.(id);
    } catch {
      // the capture is already gone: nothing to release
    }
  };
  function clearLabel(): void {
    const label = saved ? "Вернуть рисунок" : "Чистый лист";
    clear.setAttribute("aria-label", label);
    clear.firstElementChild!.textContent = saved ? "↶" : "Чистый лист";
  }
  function redraw(sheet?: HTMLCanvasElement): void {
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (!sheet || !sheet.width || !sheet.height) return;
    const k = Math.min(canvas.width / sheet.width, canvas.height / sheet.height);
    if (!Number.isFinite(k) || k <= 0) return;
    const w = sheet.width * k, h = sheet.height * k;
    ctx.drawImage(sheet, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
  }
  function wipe(): void {
    audio.play("magic");
    if (saved) {
      redraw(saved);
      ink = saved;
      saved = null;
    } else {
      saved = ink ?? copy();
      redraw();
      ink = copy();
      audio.say("v292");
    }
    clearLabel();
  }

  const fit = (): void => {
    const r = paper.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w === canvas.width && h === canvas.height) return;
    if (pointer !== null) ink = copy();
    canvas.width = w;
    canvas.height = h;
    scale = dpr;
    if (sized) redraw(ink ?? undefined);
    else {
      ctx.fillStyle = "#fffdf8";
      ctx.fillRect(0, 0, w, h);
      ink = copy();
      sized = true;
    }
  };
  const ro = new ResizeObserver(fit);
  ro.observe(paper);
  scope.add(() => ro.disconnect());
  fit();

  const at = (e: PointerEvent): { x: number; y: number } => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * scale, y: (e.clientY - r.top) * scale };
  };
  const dot = (p: { x: number; y: number }): void => {
    ctx.fillStyle = erasing ? "#fffdf8" : color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ((erasing ? BRUSH.eraser : width) * scale) / 2, 0, Math.PI * 2);
    ctx.fill();
  };
  const line = (a: { x: number; y: number }, b: { x: number; y: number }): void => {
    ctx.strokeStyle = erasing ? "#fffdf8" : color;
    ctx.lineWidth = (erasing ? BRUSH.eraser : width) * scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const down = (e: PointerEvent): void => {
    if (pointer !== null) return;
    audio.unlock();
    if (saved) { saved = null; clearLabel(); }
    pointer = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    last = at(e);
    dot(last);
    e.preventDefault();
  };
  const move = (e: PointerEvent): void => {
    if (e.pointerId !== pointer || !last) return;
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
    for (const ev of events.length ? events : [e]) {
      const p = at(ev);
      line(last, p);
      last = p;
    }
  };
  const up = (e: PointerEvent): void => {
    if (e.pointerId !== pointer) return;
    release(e.pointerId);
    pointer = null;
    last = null;
    ink = copy();
  };
  // The browser took the capture away mid-stroke (a system gesture, the node
  // leaving the page): end the line so the next touch starts fresh.
  const lost = (e: PointerEvent): void => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    last = null;
    ink = copy();
  };
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", lost);
  scope.add(() => {
    if (pointer !== null) release(pointer);
    pointer = null;
    last = null;
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    canvas.removeEventListener("lostpointercapture", lost);
  });
  // Focus lost mid-stroke (app switch, a system gesture): the finger counts
  // as lifted, so the next touch starts a fresh line instead of being ignored.
  const interrupt = (): void => {
    if (pointer === null) return;
    release(pointer);
    pointer = null;
    last = null;
    ink = copy();
  };
  scope.listen(window, "blur", interrupt);
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden) interrupt();
  });
  // Let the backing stores go as soon as the sheet closes, not when the
  // garbage collector happens to notice the detached canvases.
  scope.add(() => {
    saved = null;
    ink = null;
    canvas.width = 0;
    canvas.height = 0;
  });

  paint();
  return scope.dispose;
}
