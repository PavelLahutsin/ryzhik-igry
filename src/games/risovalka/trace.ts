import { audio } from "../../shared/audio";
import { showDrag } from "../../shared/guide";
import { el, svgEl, svgLocal, replayClass } from "../../shared/dom";
import { coalesced, pointerTrack } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import type { PlayApi } from "../../shared/levelgame";
import { countVoice } from "../skolko/logic";
import { reducedMotion } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import { advance, countedSlips, offTrack, splitSubpaths, starsFor, strokeDone, TOLERANCE, type Pt } from "./logic";
import type { SoundKind } from "../../shared/sounds";
import type { Picture } from "./pictures";

/** Delay after the «magic» chime, in ms. Must stay 280. */
export const SOUND_AFTER_MAGIC_MS = 280;

/** A letter level also shows its word (and a picture when there is one). */
type Traceable = Picture & { word?: string; art?: string; letter?: string };

/**
 * Tracing a picture, a digit or a letter: shared by «Рисовалка» and
 * «Цифры и буквы». Trace the dotted line, and the picture comes alive.
 */
export function thumbArt(p: Picture): string {
  const lines = p.strokes.map((d) => `<path d="${d}" fill="none" stroke="${p.ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${p.fill}${lines}</svg>`;
}

function sample(d: string, step = 3): Pt[] {
  const path = svgEl("path");
  path.setAttribute("d", d);
  const len = path.getTotalLength();
  const out: Pt[] = [];
  for (let s = 0; s <= len; s += step) {
    const p = path.getPointAtLength(s);
    out.push({ x: p.x, y: p.y });
  }
  const end = path.getPointAtLength(len);
  out.push({ x: end.x, y: end.y });
  return out;
}

/** v22: the spoken task and hints of the tracing games (see voice-lines.ts). */
export const RV_VOICE = { task: "v68", start: "v69", back: "v70", again: "v71" } as const;

export function play(stage: HTMLElement, level: Traceable, _index: number, api: PlayApi, lesson?: {
  things: readonly { art: string; voice: string; text: string }[];
  sayName: (letter: string) => void;
  letterName: (letter: string) => string;
}): () => void {
  const scope = createScope();
  const { later } = scope;
  const strokes = level.strokes.flatMap(splitSubpaths).map((d) => ({ d, samples: sample(d) }));
  let current = 0;
  let index = 0;
  let slips = 0;
  let hints = 0;
  let drawing = false;
  let slipped = false;
  let finished = false;

  const svg = svgEl("svg", { viewBox: "0 0 200 200", class: `rv-svg${level.help ? ` rv-svg--${level.help}` : ""}`, role: "img", "aria-label": `Обведи: ${level.title}` });
  const pic = svgEl("g", { class: `rv-pic rv-alive--${level.alive}` });
  const fill = svgEl("g", { class: "rv-fill" });
  fill.innerHTML = level.fill;
  const guides = svgEl("g", { class: "rv-guides" });
  const ink = svgEl("g", { class: "rv-ink" });
  const live = svgEl("polyline", { class: "rv-live", fill: "none", stroke: level.ink, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", points: "" });
  const extras = svgEl("g", { class: "rv-extras" });
  const marker = svgEl("g", { class: "rv-marker" });
  marker.append(svgEl("circle", { r: 13, class: "rv-marker__halo" }), svgEl("circle", { r: 8, class: "rv-marker__dot" }));
  const arrow = svgEl("path", { d: "M-5 -6 L 6 0 L -5 6", class: "rv-marker__arrow" });
  marker.append(arrow);
  const finger = svgEl("circle", { r: 9, class: "rv-finger" });
  pic.append(fill, guides, ink, live);
  const retry = svgEl("g", { class: "rv-retry", "aria-hidden": "true" });
  svg.append(pic, extras, retry, marker, finger);
  // v13: the youngest pictures («Первые рисунки») never lose a star for a slip.
  const gentle = level.world === "first";

  for (const s of strokes) guides.append(svgEl("path", { d: s.d, class: "rv-guide" }));

  // v22: a child who cannot read yet hears the task and every hint the
  // words under the picture show (silent until the recordings are there).
  // The task is said when a level opens, at most once a minute.
  if (!audio.saidRecently(RV_VOICE.task, 60000)) later(() => !finished && audio.say(RV_VOICE.task, { after: true }), 500);
  let hintSaidAt = 0;
  const sayHint = (text: string, voice: string): void => {
    say.textContent = text;
    if (Date.now() - hintSaidAt < 3500) return;
    hintSaidAt = Date.now();
    audio.say(voice);
  };
  // Digits and letters: little numbers show which line comes first.
  const order = svgEl("g", { class: "rv-order", "aria-hidden": "true" });
  if (level.order && strokes.length > 1)
    strokes.forEach((s, i) => {
      const a = s.samples[0]!;
      const b = s.samples[Math.min(s.samples.length - 1, 6)]!;
      // Put the number beside the start, away from where the line goes.
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const x = Math.min(188, Math.max(12, a.x - ((b.x - a.x) / len) * 18 - ((b.y - a.y) / len) * 8));
      const y = Math.min(188, Math.max(12, a.y - ((b.y - a.y) / len) * 18 + ((b.x - a.x) / len) * 8));
      const g = svgEl("g", { class: "rv-order__n", transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
      g.append(svgEl("circle", { r: 9 }));
      const t = svgEl("text", { y: 4.5, "text-anchor": "middle" });
      t.textContent = String(i + 1);
      g.append(t);
      order.append(g);
    });
  svg.insertBefore(order, marker);

  const box = el("div", { class: "rv-board" });
  const group = level.world === "schitaem";
  if (group) svg.classList.add("rv-group");
  box.append(svg);
  const say = el("p", { class: "rv-say", attrs: { "aria-live": "polite" } });
  const progress = (): string => group ? `Обведи картинки: ${Math.floor(current * level.count! / strokes.length)} из ${level.count}` : "";
  say.textContent = progress();
  const sayRow = el("div", { class: "rv-sayrow" }, [say]);
  stage.append(el("div", { class: "rv-wrap" }, [box, sayRow]));

  function paint(): void {
    guides.querySelectorAll(".rv-guide").forEach((g, i) => {
      g.classList.toggle("is-now", i === current);
      g.classList.toggle("is-done", i < current);
      g.classList.toggle("is-later", i > current);
    });
    order.querySelectorAll(".rv-order__n").forEach((g, i) => {
      g.classList.toggle("is-now", !finished && i === current);
      g.classList.toggle("is-done", finished || i < current);
    });
    if (finished) {
      marker.style.display = "none";
      return;
    }
    const s = strokes[current]!;
    const at = s.samples[index]!;
    const next = s.samples[Math.min(s.samples.length - 1, index + 4)]!;
    const angle = (Math.atan2(next.y - at.y, next.x - at.x) * 180) / Math.PI;
    marker.setAttribute("transform", `translate(${at.x} ${at.y})`);
    arrow.setAttribute("transform", `rotate(${angle}) translate(16 0)`);
    marker.style.display = "";
    live.setAttribute("points", s.samples.slice(0, index + 1).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "));
  }

  const toLocal = (e: PointerEvent): Pt => svgLocal(svg, e);
  const toScreen = (p: Pt): { x: number; y: number } => {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const q = svg.createSVGPoint();
    q.x = p.x;
    q.y = p.y;
    const r = q.matrixTransform(m);
    return { x: r.x, y: r.y };
  };

  function step(p: Pt): void {
    const s = strokes[current]!;
    const before = index;
    index = advance(s.samples, index, p);
    if (index > before && index % 6 < (before % 6) + (index - before) && Math.random() < 0.35) audio.play("tap");
    if (!slipped && offTrack(s.samples, index, p)) {
      slipped = true;
      slips++;
      // A slip: the line stops, the green dot calls, the words say what to
      // do, and the hand goes from the finger back to the dot.
      drawing = false;
      replayClass(marker, "is-wobble");
      replayClass(marker, "is-call");
      replayClass(box, "is-slip");
      audio.play("boing");
      if (gentle) sayHint("Попробуй ещё раз — от зелёной точки", RV_VOICE.again);
      else sayHint("Вернись к зелёной точке!", RV_VOICE.back);
      const back = s.samples[index]!;
      // v13: the piece of line just ahead glows with «Попробуй ещё раз» on it.
      retry.replaceChildren();
      const ahead = s.samples.slice(index, Math.min(s.samples.length, index + 18));
      if (ahead.length > 1) {
        retry.append(svgEl("polyline", { class: "rv-retry__line", points: ahead.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ") }));
        const tx = Math.min(150, Math.max(50, back.x));
        const ty = back.y > 40 ? back.y - 22 : back.y + 30;
        const tag = svgEl("g", { class: "rv-retry__tag", transform: `translate(${tx.toFixed(1)} ${ty.toFixed(1)})` });
        const t = svgEl("text", { "text-anchor": "middle", y: 4 });
        t.textContent = "Попробуй ещё раз";
        tag.append(svgEl("rect", { x: -50, y: -10, width: 100, height: 20, rx: 10 }), t);
        retry.append(tag);
      }
      replayClass(retry, "is-on");
      later(() => showDrag(toScreen(p), toScreen(back)), 250);
      return;
    }
    if (strokeDone(s.samples, index)) {
      ink.append(svgEl("path", { d: s.d, fill: "none", stroke: level.ink, "stroke-width": 9, "stroke-linecap": "round", "stroke-linejoin": "round", class: "rv-stroke" }));
      live.setAttribute("points", "");
      audio.play("snap");
      drawing = false;
      current++;
      if (group) say.textContent = progress();
      index = 0;
      if (current >= strokes.length) {
        finish();
        return;
      }
    }
    paint();
  }

  const down = (e: PointerEvent): boolean | void => {
    if (finished) return false;
    audio.unlock();
    const p = toLocal(e);
    const s = strokes[current]!;
    const at = s.samples[index]!;
    if (Math.hypot(at.x - p.x, at.y - p.y) > TOLERANCE * 1.8) {
      sayHint("Начни с зелёной точки!", RV_VOICE.start);
      replayClass(marker, "is-call");
      return false;
    }
    say.textContent = progress();
    retry.classList.remove("is-on");
    drawing = true;
    slipped = false;
    step(p);
  };
  const move = (e: PointerEvent): void => {
    // The hand shows a return without lifting. Coming back to the green dot continues the line.
    if (!drawing && slipped && !finished) {
      const p = toLocal(e);
      const at = strokes[current]!.samples[index]!;
      if (Math.hypot(at.x - p.x, at.y - p.y) <= TOLERANCE * 1.8) {
        drawing = true;
        slipped = false;
        say.textContent = progress();
        retry.classList.remove("is-on");
      }
    }
    if (!drawing) return;
    for (const ev of coalesced(e)) {
      if (!drawing) break;
      step(toLocal(ev));
    }
  };
  const up = (): void => {
    drawing = false;
  };
  scope.add(pointerTrack(svg, { down, move, up }));
  // Focus lost mid-line (app switch, a system gesture): the finger counts as
  // lifted, so a stray move afterwards never continues the stroke.
  scope.listen(window, "blur", up);
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden) up();
  });

  // Hint: a dot runs along the rest of the line once.
  // The hand runs a little way along the line from the marker.
  api.setDemo(() => {
    if (finished) return;
    const s = strokes[current]!.samples;
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = (p: Pt): { x: number; y: number } => {
      const q = svg.createSVGPoint();
      q.x = p.x;
      q.y = p.y;
      const r = q.matrixTransform(m);
      return { x: r.x, y: r.y };
    };
    showDrag(pt(s[index]!), pt(s[Math.min(s.length - 1, index + 24)]!));
  });
  let hintRun = 0;
  api.setHint(() => {
    if (finished) return;
    hints++;
    // A second tap restarts the finger instead of running two dots at once.
    const run = ++hintRun;
    const s = strokes[current]!.samples;
    let i = index;
    finger.style.display = "block";
    const tick = (): void => {
      if (run !== hintRun) return;
      if (finished || i >= s.length) {
        finger.style.display = "none";
        return;
      }
      finger.setAttribute("cx", String(s[i]!.x));
      finger.setAttribute("cy", String(s[i]!.y));
      i += 3;
      later(tick, 30);
    };
    tick();
  });

  function finish(): void {
    finished = true;
    paint();
    api.setHint(null);
    svg.classList.add("is-finished");
    audio.play("magic");
    const own = (level as { sound?: SoundKind }).sound;
    if (own) later(() => audio.play(own), SOUND_AFTER_MAGIC_MS);
    if (level.count !== undefined) {
      countUp(level.count);
      return;
    }
    if (level.word) {
      showWord();
      return;
    }
    if (!reducedMotion()) svg.classList.add("is-alive");
    addExtras();
    showContinue();
  }

  function showContinue(): void {
    later(() => {
      if (sayRow.querySelector(".rv-continue")) return;
      const btn = el("button", {
        class: "btn btn--play rv-continue",
        attrs: { type: "button" },
        text: "Продолжить",
        on: {
          click: () => {
            if (btn.disabled) return;
            btn.disabled = true;
            audio.play("pop");
            api.win(starsFor(countedSlips(level.world, slips), hints), level.done);
          },
        },
      });
      sayRow.append(btn);
    }, 350);
  }

  function showWord(): void {
    const word = level.word ?? "";
    const ch = level.letter ?? "";
    const shown = ch && ch === ch.toLowerCase() ? word.toLowerCase() : word;
    const at = shown.toLowerCase().indexOf(ch.toLowerCase());
    const example = at < 0 ? [shown] : [shown.slice(0, at), el("b", { text: shown[at] }), shown.slice(at + 1)];
    const card = el("div", { class: "rv-word" }, [
      level.art ? svgNode(level.art, "rv-word__pic") : null,
      el("span", { class: "rv-word__text" }, [ch, " — ", ...example]),
    ]);
    later(() => {
      box.append(card);
      say.textContent = level.done;
      if (lesson && level.letter) {
        say.textContent = `Буква «${lesson.letterName(level.letter)}»`;
        lesson.sayName(level.letter);
      }
      if (!reducedMotion()) svg.classList.add("is-alive");
      audio.play("sparkle");
    }, 500);
    later(() => api.win(starsFor(countedSlips(level.world, slips), hints), level.done, level.art ? svgNode(level.art, "praise__word") : undefined), 2500);
  }

  // Existing count clips last up to 1.28 s. Keep the animation brisk when muted.
  function interval(): number { return audio.enabled ? 1380 : 420; }
  function speakCount(i: number): void {
    const id = countVoice(i);
    if (id && audio.hasVoice(id)) audio.say(id);
    else audio.tone(523 * Math.pow(2, (i - 1) / 12), 0.15);
  }

  /** v23: the strokes of a «Считаем» picture go thing by thing (the same number of lines each). */
  function countOnPicture(n: number): void {
    const beat = interval();
    say.textContent = "Считай вместе со мной!";
    const per = Math.max(1, Math.floor(level.strokes.length / n));
    for (let i = 0; i < n; i++) {
      const pts = level.strokes.slice(i * per, (i + 1) * per).flatMap((d) => sample(d, 6));
      const x = pts.reduce((a, p) => a + p.x, 0) / Math.max(1, pts.length);
      const y = pts.reduce((a, p) => a + p.y, 0) / Math.max(1, pts.length);
      later(() => {
        const spot = svgEl("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
        const badge = svgEl("g", { class: "rv-badge" });
        spot.append(badge);
        badge.append(svgEl("circle", { r: 14, class: "rv-badge__dot" }));
        const num = svgEl("text", { class: "rv-badge__num", "text-anchor": "middle", "dominant-baseline": "central" });
        num.textContent = String(i + 1);
        badge.append(num);
        extras.append(spot);
        say.textContent = `${i + 1} из ${n}`;
        speakCount(i + 1);
      }, 300 + i * beat);
    }
    later(() => {
      say.textContent = level.done;
      if (!reducedMotion()) svg.classList.add("is-alive");
      showContinue();
    }, 300 + n * beat);
  }

  function countUp(n: number): void {
    if (n === 0) {
      // Zero: an empty plate — nothing to count.
      later(() => {
        box.append(el("div", { class: "rv-count rv-count--zero" }, [el("span", { class: "rv-count__plate", text: "Пусто!" })]));
        say.textContent = "Ноль — ничего нет!";
        if (audio.hasVoice("words/count-0")) audio.say("words/count-0");
        else audio.readLocal(say.textContent);
        if (!reducedMotion()) svg.classList.add("is-alive");
      }, 400);
      later(() => api.win(starsFor(countedSlips(level.world, slips), hints), "Ноль — ничего нет!"), 2500);
      return;
    }
    // v23 «Считаем»: the traced things themselves get numbers 1…n, one by one.
    if (level.world === "schitaem") {
      countOnPicture(n);
      return;
    }
    const thing = lesson?.things[n - 1];
    if (!thing) {
      api.win(starsFor(countedSlips(level.world, slips), hints), level.done);
      return;
    }
    const beat = interval();
    const row = el("div", { class: "rv-count" });
    box.append(row);
    for (let i = 0; i < n; i++) {
      later(() => {
        const item = svgNode(thing.art, "rv-count__item");
        item.append(el("b", { text: String(i + 1) }));
        row.append(item);
        say.textContent = String(i + 1);
        speakCount(i + 1);
      }, 300 + i * beat);
    }
    later(() => {
      say.textContent = thing.text;
      if (!reducedMotion()) svg.classList.add("is-alive");
      const phrase = `words/count-${n}`;
      audio.say(audio.hasVoice(phrase) ? phrase : thing.voice, { after: true });
    }, 300 + n * beat);
    later(() => api.win(starsFor(countedSlips(level.world, slips), hints), thing.text),
      300 + n * beat + (audio.enabled ? 2200 : 500));
  }

  function addExtras(): void {
    if (reducedMotion()) return;
    if (level.alive === "rain")
      for (let i = 0; i < 9; i++) extras.append(svgEl("path", { d: `M${60 + (i % 5) * 20} 140 l-4 12`, class: "rv-drop", style: `animation-delay:${i * 0.15}s` }));
    if (level.alive === "smoke" || level.puff) {
      const [cx, cy] = level.puff ?? [135, 46];
      for (let i = 0; i < 3; i++) extras.append(svgEl("circle", { cx, cy, r: 8, class: "rv-smoke", style: `animation-delay:${i * 0.5}s` }));
    }
    if (level.alive === "swim")
      for (let i = 0; i < 3; i++) extras.append(svgEl("circle", { cx: 40, cy: 90, r: 5, class: "rv-bubble", style: `animation-delay:${i * 0.4}s` }));
    if (level.alive === "glow" || level.alive === "flutter")
      for (let i = 0; i < 6; i++)
        extras.append(svgEl("circle", { cx: 30 + Math.random() * 140, cy: 30 + Math.random() * 140, r: 4, class: "rv-spark", style: `animation-delay:${i * 0.2}s` }));
  }

  paint();
  return scope.dispose;
}
