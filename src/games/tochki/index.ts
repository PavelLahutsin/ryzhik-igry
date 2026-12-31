import { audio, NOTES } from "../../shared/audio";
import { el, svgEl, svgLocal, replayClass } from "../../shared/dom";
import { coalesced, pointerTrack } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { reducedMotion, useStyles } from "../../shared/style";
import { svgNode } from "../../shared/ui";
import { centre, showDrag, showTap } from "../../shared/guide";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { allJoined, labelOf, labelSpots, startDots, starsFor, touch, type Pt } from "./logic";
import { LEVEL_META, worlds, type DotPicture, type LevelMeta } from "./meta";
import { introSeen, MODES, modeOf, NEEDS_INTRO, showIntro } from "./intro";

/**
 * The dot coordinates and SVG details of each world live in their own chunk
 * and load only when a card or a level needs them; the entry carries just the
 * lightweight meta. Once a world arrived it stays in memory for the session.
 */
const WORLD_LOADERS: Record<string, () => Promise<DotPicture[]>> = {
  ten: () => import("./levels-ten").then((m) => m.TEN),
  more: () => import("./levels-more").then((m) => m.MORE),
  fun: () => import("./levels-fun").then((m) => m.FUN),
  down: () => import("./levels-down").then((m) => m.DOWN),
  skip: () => import("./levels-skip").then((m) => m.SKIP),
  abc: () => import("./levels-abc").then((m) => m.ABC),
  big: () => Promise.all([import("./levels-big"), import("./levels-extra")]).then(([a, b]) => [...a.BIG, ...b.EXTRA]),
};
const worldCache = new Map<string, DotPicture[]>();
const worldPending = new Map<string, Promise<DotPicture[]>>();

function loadWorld(world: string): Promise<DotPicture[]> {
  const hit = worldCache.get(world);
  if (hit) return Promise.resolve(hit);
  let pending = worldPending.get(world);
  if (!pending) {
    const loader = WORLD_LOADERS[world];
    pending = (loader ? loader() : Promise.reject(new Error(`Нет мира ${world}`)))
      .then((pics) => {
        worldCache.set(world, pics);
        worldPending.delete(world);
        return pics;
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

/** «По точкам»: join the numbered dots in order, and the picture appears. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "tochki",
      title: "Рисуем по точкам",
      subtitle: "Соедини точки по порядку — и увидишь, что получится",
      levels: LEVEL_META,
      worlds,
      thumb,
      caption: (level) => `${level.title} · ${range(level)}`,
      play,
    },
    root,
  );
}

/** «1–10», «10→1», «2, 4…20», «А–К». */
function range(l: LevelMeta): string {
  const n = l.n;
  const first = labelOf(l.count, 0, n);
  const last = labelOf(l.count, n - 1, n);
  if (l.count === "down") return `${first}→${last}`;
  if (typeof l.count === "number") return `${first}, ${labelOf(l.count, 1, n)}…${last}`;
  return `${first}–${last}`;
}

/** Card picture: drawn at once when the world is here, otherwise when it arrives. */
function thumb(meta: LevelMeta): HTMLElement {
  const world = meta.world ?? "";
  const cached = worldCache.get(world)?.find((p) => p.id === meta.id);
  if (cached) return svgNode(thumbArt(cached), "td-thumb");
  const holder = svgNode("", "td-thumb");
  void loadWorld(world)
    .then((pics) => {
      const pic = pics.find((p) => p.id === meta.id);
      if (pic && holder.isConnected) holder.innerHTML = thumbArt(pic);
    })
    .catch(() => {});
  return holder;
}

/**
 * Loads the level's world, then plays it. A quick switch or unmount while the
 * chunk is on its way drops the result (`cancelled`); a failed load offers
 * «Ещё раз» instead of an empty screen.
 */
function play(stage: HTMLElement, meta: LevelMeta, index: number, api: PlayApi): () => void {
  let cancelled = false;
  let inner: (() => void) | null = null;
  const waiting = el("div", { class: "td-load", attrs: { role: "status", "aria-live": "polite" } }, [
    el("p", { class: "boot__text", text: "Секундочку…" }),
  ]);
  const failed = (): void => {
    stage.replaceChildren(
      el("div", { class: "td-load", attrs: { role: "alert" } }, [
        el("p", { class: "td-load__text", text: "Картинка не загрузилась. Попробуй ещё раз." }),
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
    );
  };
  const attempt = (): void => {
    stage.replaceChildren(waiting);
    void loadWorld(meta.world ?? "").then(
      (pics) => {
        if (cancelled) return;
        const picture = pics.find((p) => p.id === meta.id);
        if (!picture) {
          failed();
          return;
        }
        stage.replaceChildren();
        inner = playPicture(stage, picture, index, api);
      },
      () => {
        if (!cancelled) failed();
      },
    );
  };
  attempt();
  return () => {
    cancelled = true;
    inner?.();
  };
}

/** What the child hears/reads before the first dot. */
function startLine(l: DotPicture): string {
  const first = `<b>${labelOf(l.count, 0, l.dots.length)}</b>`;
  if (l.count === "down") return `Считаем назад: начни с ${first}`;
  if (l.count === "abc") return `По алфавиту: начни с буквы ${first}`;
  if (l.count === 2) return `Через одну: начни с ${first}`;
  if (l.count === 5) return `Пятёрками: начни с ${first}`;
  if (l.count === 10) return `Десятками: начни с ${first}`;
  return `Начни с цифры ${first}`;
}

const pts = (dots: readonly Pt[]): string => dots.map((d) => `${d.x},${d.y}`).join(" ");

const RAINBOW = ["#ff6b6b", "#ff9f43", "#ffc93c", "#6ccf6a", "#3fb8c9", "#6d8ff0", "#b07ce0", "#f2649a"];
const CONFETTI = ["#ff6b6b", "#ff9f43", "#ffc93c", "#6ccf6a", "#3fb8c9", "#6d8ff0", "#b07ce0", "#f2649a", "#fff"];

const starPath = (outer: number, inner: number): string =>
  Array.from({ length: 10 }, (_, k) => {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 ? inner : outer;
    return `${k ? "L" : "M"}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
  }).join(" ") + " Z";
const STAR = starPath(10, 4.6);

/** Soft sun rays behind the finished picture. */
const RAYS = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * Math.PI * 2;
  const b = a + Math.PI / 12;
  const p = (t: number, r: number): string => `${(100 + r * Math.cos(t)).toFixed(1)} ${(100 + r * Math.sin(t)).toFixed(1)}`;
  return `<path d="M100 100 L ${p(a, 126)} L ${p(b, 126)} Z"/>`;
}).join("");

function thumbArt(l: DotPicture): string {
  const spots = labelSpots(l.dots);
  const nums = l.dots
    .map((d, i) => {
      const t = spots[i]!;
      const c = RAINBOW[i % RAINBOW.length];
      return `<circle cx="${d.x}" cy="${d.y}" r="7" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${t.x}" y="${t.y}" font-size="15" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#8f7a63">${labelOf(l.count, i, l.dots.length)}</text>`;
    })
    .join("");
  return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"><polygon points="${pts(l.dots)}" fill="${l.color}" opacity=".18"/>${nums}</svg>`;
}

function playPicture(stage: HTMLElement, level: DotPicture, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  const { later } = scope;
  const dots = level.dots;
  const state = startDots();
  let hints = 0;
  let pressed = false;

  const svg = svgEl("svg", { viewBox: "0 0 200 200", class: "td-svg", role: "img", "aria-label": `Соедини точки: ${level.title}` });
  const pic = svgEl("g", { class: `td-pic td-alive--${level.alive}` });
  const shape = svgEl("polygon", { points: pts(dots), fill: level.color, stroke: "#3b2e25", "stroke-width": 4, "stroke-linejoin": "round", class: "td-shape" });
  const details = svgEl("g", { class: "td-details" });
  details.innerHTML = level.details;
  const defs = svgEl("defs", {});
  defs.innerHTML =
    `<linearGradient id="td-rainbow" gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="190" y2="190">` +
    RAINBOW.map((c, i) => `<stop offset="${(i / (RAINBOW.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("") +
    `</linearGradient>` +
    `<radialGradient id="td-sun"><stop offset="0" stop-color="#fff6c8"/><stop offset=".6" stop-color="#ffe7a0" stop-opacity=".55"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>`;
  const backdrop = svgEl("g", { class: "td-backdrop", "aria-hidden": "true" });
  backdrop.innerHTML = `<g class="td-rays">${RAYS}</g><circle cx="100" cy="100" r="92" fill="url(#td-sun)"/>`;
  const glow = svgEl("polyline", { points: "", class: "td-lines-glow" });
  const lines = svgEl("polyline", { points: "", class: "td-lines" });
  const rubber = svgEl("line", { class: "td-rubber", x1: 0, y1: 0, x2: 0, y2: 0 });
  const dotLayer = svgEl("g", { class: "td-dots" });
  const extras = svgEl("g", { class: "td-extras" });
  pic.append(shape, details);
  svg.append(defs, backdrop, pic, glow, lines, rubber, dotLayer, extras);

  const spots = labelSpots(dots);
  const dotNodes = dots.map((d, i) => {
    const g = svgEl("g", { class: "td-dot", transform: `translate(${d.x} ${d.y})`, style: `--dc:${RAINBOW[i % RAINBOW.length]}` });
    const t = spots[i]!;
    g.append(
      svgEl("circle", { r: 14, class: "td-dot__halo" }),
      svgEl("circle", { r: 8, class: "td-dot__ring" }),
      svgEl("circle", { cx: -2.4, cy: -2.6, r: 2.3, class: "td-dot__shine" }),
      svgEl("path", { d: STAR, class: "td-dot__star" }),
    );
    const label = svgEl("text", { x: t.x - d.x, y: t.y - d.y, class: "td-dot__num" });
    label.textContent = labelOf(level.count, i, dots.length);
    g.append(label);
    dotLayer.append(g);
    return g;
  });

  const board = el("div", { class: "td-board" });
  board.append(svg);
  const say = el("p", { class: "td-say", attrs: { "aria-live": "polite" } });
  const sayRow = el("div", { class: "td-sayrow" }, [say]);
  const wrap = el("div", { class: "td-wrap" }, [board, sayRow]);
  stage.append(wrap);

  // A new way of counting: a short demo (10 → 9 → 8, А → Б → В) the first
  // time, and «Как считать?» to see it again. Watching it costs nothing.
  const mode = modeOf(level.count);
  const liveDemo = (): { sample: [string, string, string]; next: string } => {
    const sample = [0, 1, 2].map((i) => labelOf(level.count, i, dots.length)) as [string, string, string];
    const rest = [3, 4].filter((i) => i < dots.length).map((i) => labelOf(level.count, i, dots.length));
    return { sample, next: rest.length ? `потом ${rest.join(", ")}…` : MODES[mode].next };
  };
  if (NEEDS_INTRO.includes(mode)) {
    // One demo at a time: «Как считать?» replaces an open card, and the
    // automatic intro never stacks a second one on top of it.
    let introClose: (() => void) | null = null;
    const openIntro = (): void => {
      introClose?.();
      introClose = showIntro(wrap, mode, scope, () => {
        introClose = null;
      }, liveDemo());
    };
    const how = el("button", {
      class: "td-how",
      attrs: { type: "button" },
      text: "Как считать?",
      on: {
        click: () => {
          audio.unlock();
          openIntro();
        },
      },
    });
    sayRow.append(how);
    void introSeen(mode).then((seen) => {
      if (!seen && !scope.disposed && state.next === 0 && !introClose) openIntro();
    });
  }

  function paint(): void {
    dotNodes.forEach((g, i) => {
      g.classList.toggle("is-done", i < state.next);
      g.classList.toggle("is-next", i === state.next);
    });
    lines.setAttribute("points", pts(dots.slice(0, state.next)));
    glow.setAttribute("points", pts(dots.slice(0, state.next)));
    if (!allJoined(dots, state)) say.innerHTML = state.next === 0 ? startLine(level) : `Теперь <b>${labelOf(level.count, state.next, dots.length)}</b>`;
  }

  const toLocal = (e: PointerEvent): Pt => svgLocal(svg, e);

  function at(p: Pt, tapped: boolean): void {
    const before = state.misses;
    const joined = touch(dots, state, p, tapped);
    if (joined !== null) {
      // Counting down sounds like going down the scale.
      const step = level.count === "down" ? dots.length - 1 - joined : joined;
      audio.tone(NOTES[step % NOTES.length]! * (step >= NOTES.length ? 2 : 1), 0.18);
      const g = dotNodes[joined]!;
      replayClass(g, "is-pop");
      paint();
      if (allJoined(dots, state)) finish();
    } else if (state.misses > before) {
      audio.play("miss");
      const next = dotNodes[state.next]!;
      replayClass(next, "is-call");
      say.innerHTML = `Ищи ${level.count === "abc" ? "букву" : "число"} <b>${labelOf(level.count, state.next, dots.length)}</b>`;
    }
  }

  const down = (e: PointerEvent): boolean | void => {
    // A second finger while one is already drawing must not join a dot or
    // count a miss: the leading finger keeps the line.
    if (pressed || allJoined(dots, state)) return false;
    audio.unlock();
    pressed = true;
    at(toLocal(e), true);
    stretch(toLocal(e));
  };
  const move = (e: PointerEvent): void => {
    if (!pressed) return;
    for (const ev of coalesced(e)) at(toLocal(ev), false);
    stretch(toLocal(e));
  };
  const up = (): void => {
    pressed = false;
    rubber.style.opacity = "0";
  };

  function stretch(p: Pt): void {
    const last = dots[state.next - 1];
    if (!pressed || !last || allJoined(dots, state)) {
      rubber.style.opacity = "0";
      return;
    }
    rubber.setAttribute("x1", String(last.x));
    rubber.setAttribute("y1", String(last.y));
    rubber.setAttribute("x2", p.x.toFixed(1));
    rubber.setAttribute("y2", p.y.toFixed(1));
    rubber.style.opacity = "1";
  }

  scope.add(pointerTrack(svg, { down, move, up }));
  // Alt-tab, an incoming call or a lost capture must not leave the finger
  // «pressed»: without this the line keeps drawing after the touch is gone.
  scope.listen(window, "blur", up);
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden) up();
  });
  scope.listen(svg, "lostpointercapture", up);

  // When the child waits: the next dot wiggles and the hand draws the next line.
  api.setDemo(() => {
    if (allJoined(dots, state)) return;
    const next = dotNodes[state.next]!;
    replayClass(next, "is-call");
    const prev = dotNodes[state.next - 1];
    const core = (g: SVGGElement): Element => g.querySelector(".td-dot__ring")!;
    if (prev) showDrag(centre(core(prev)), centre(core(next)));
    else showTap(centre(core(next)));
  });

  api.setHint(() => {
    if (allJoined(dots, state)) return;
    hints++;
    const next = dotNodes[state.next]!;
    next.classList.add("is-hint");
    later(() => next.classList.remove("is-hint"), 2400);
  });

  let finished = false;
  function finish(): void {
    if (finished) return;
    finished = true;
    api.setHint(null);
    up();
    lines.setAttribute("points", pts([...dots, dots[0]!]));
    glow.setAttribute("points", pts([...dots, dots[0]!]));
    say.textContent = level.title + "!";
    audio.play("magic");
    // The living picture stays until the child presses «Продолжить».
    // No timer opens the win card.
    later(() => {
      svg.classList.add("is-finished");
      if (!reducedMotion()) {
        svg.classList.add("is-alive");
        addExtras();
      }
      if (sayRow.querySelector(".td-continue")) return;
      const btn = el("button", {
        class: "btn btn--play td-continue",
        attrs: { type: "button" },
        text: "Продолжить",
        on: {
          click: () => {
            if (btn.disabled) return;
            btn.disabled = true;
            audio.unlock();
            audio.play("tap");
            api.win(starsFor(state.misses, hints), level.done);
          },
        },
      });
      sayRow.append(btn);
    }, 350);
  }

  function addExtras(): void {
    if (level.alive === "smoke")
      for (let i = 0; i < 3; i++) extras.append(svgEl("circle", { cx: 133, cy: 36, r: 8, class: "td-smoke", style: `animation-delay:${i * 0.5}s` }));
    if (level.alive === "swim")
      for (let i = 0; i < 3; i++) extras.append(svgEl("circle", { cx: 26, cy: 90, r: 5, class: "td-bubble", style: `animation-delay:${i * 0.4}s` }));
    const sparks = level.alive === "spin" || level.alive === "flutter" || level.alive === "beat" || level.alive === "sway" ? 7 : 4;
    for (let i = 0; i < sparks; i++)
      extras.append(
        svgEl("path", {
          d: "M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z",
          transform: `translate(${20 + ((i * 53) % 160)} ${20 + ((i * 89) % 160)})`,
          class: "td-spark",
          style: `animation-delay:${i * 0.18}s;--sc:${RAINBOW[(i * 3) % RAINBOW.length]}`,
        }),
      );
    // One happy burst of confetti from the middle of the picture.
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + Math.random() * 0.3;
      const reach = 80 + Math.random() * 100;
      const piece = el("i", { class: `td-confetti${i % 4 === 0 ? " td-confetti--star" : ""}` });
      piece.style.background = CONFETTI[i % CONFETTI.length]!;
      piece.style.setProperty("--tx", `${Math.round(Math.cos(a) * reach)}px`);
      piece.style.setProperty("--ty", `${Math.round(Math.sin(a) * reach)}px`);
      piece.style.setProperty("--rot", `${Math.round(Math.random() * 400 - 200)}deg`);
      piece.style.animationDelay = `${Math.round(Math.random() * 80)}ms`;
      board.append(piece);
      later(() => piece.remove(), 1100);
    }
  }

  paint();
  return scope.dispose;
}
