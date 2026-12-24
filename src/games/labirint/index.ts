import { audio } from "../../shared/audio";
import { showDrag } from "../../shared/guide";
import { character } from "../../shared/assets";
import { el, svgEl, replayClass } from "../../shared/dom";
import { pointerTrack } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { OBJECTS } from "../../shared/objects";
import { useStyles } from "../../shared/style";
import { rateBy, STARS } from "../../shared/stars";
import { hint, svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { ALL_AFTER, WORLD_ORDER, isArrows, levels as allLevels, worlds as allWorlds } from "./all";
import { levels, type LabLevel } from "./levels";
import { E, S, canStep, fitMaze, pickMaze, placeApples, sizeWord, solve, tapPath, walkToward, type Cell, type Maze } from "./maze";
import { createRng } from "../../shared/rng";
import { arrowsThumb, playArrows } from "./arrows-play";


/** «Лабиринт»: lead Ryzhik through the maze, picking up apples on the way. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "labirint",
      title: "Лабиринт",
      subtitle: "Проведи Рыжика пальцем по дорожке",
      levels: allLevels,
      worlds: allWorlds,
      worldOrder: WORLD_ORDER,
      after: ALL_AFTER,
      thumb: (level) =>
        isArrows(level)
          ? arrowsThumb(level)
          : el("span", { class: "lb-thumb" }, [
          el("img", { attrs: { src: character(level.goal), alt: "", draggable: "false" } }),
          ...(level.apples ? [svgNode(OBJECTS.apple.svg, "lb-thumb__apple")] : []),
        ]),
      // v13: the maze takes the screen's shape, so the list names its size in a word, not cols×rows.
      caption: (level) => isArrows(level) ? `стрелок: ${level.solution.length}` : `${sizeWord(level.cols, level.rows)}${level.apples ? ` · яблок: ${level.apples}` : ""}`,
      play: (stage, level, index, api) => (isArrows(level) ? playArrows(stage, level, index, api) : play(stage, level, index, api)),
    },
    root,
  );
}

/** v13: a long pause shows the way by itself. */
export const IDLE_WAY_MS = 18_000;

const same = (a: Cell, b: Cell): boolean => a.c === b.c && a.r === b.r;

/** Walls as one SVG path, in cell units ×10. */
function wallsPath(maze: Maze): string {
  const { cols, rows, open } = maze;
  let d = `M0 0 H${cols * 10} V${rows * 10} H0 Z`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = open[r * cols + c]!;
      if (c < cols - 1 && !(v & E)) d += ` M${(c + 1) * 10} ${r * 10} V${(r + 1) * 10}`;
      if (r < rows - 1 && !(v & S)) d += ` M${c * 10} ${(r + 1) * 10} H${(c + 1) * 10}`;
    }
  }
  return d;
}

function play(stage: HTMLElement, level: LabLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  // Lie the maze the long way along the screen.
  const box = stage.getBoundingClientRect();
  // v13: on phones a cell is at least 56 px, so a finger can hit it.
  const { cols, rows } = fitMaze(level.cols, level.rows, box.width, box.height - 40, Math.min(box.width, box.height) < 700 ? 56 : 0);
  // v13: the first world has the same maze every time; others are new but never overly long.
  const rand = level.world === "home" ? createRng([...level.id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7)) : Math.random;
  const maze = pickMaze(cols, rows, rand);
  const start: Cell = { c: 0, r: 0 };
  const goal: Cell = { c: cols - 1, r: rows - 1 };
  const apples = placeApples(maze, level.apples, start, goal, rand);
  const got = new Set<number>();
  let at = start;
  let hints = 0;
  let done = false;
  const trail: Cell[] = [start];

  const svg = svgEl("svg", { viewBox: `-2 -2 ${cols * 10 + 4} ${rows * 10 + 4}`, class: "lb-svg" });
  const walls = wallsPath(maze);
  svg.innerHTML =
    `<rect class="lb-floor" x="0" y="0" width="${cols * 10}" height="${rows * 10}" rx="2"/>` +
    `<polyline class="lb-glow" points="" fill="none"/>` +
    `<polyline class="lb-hint" points="" fill="none"/>` +
    `<polyline class="lb-trail" points="" fill="none"/>` +
    // A hedge in three strokes: dark edge, green body, light top.
    `<path class="lb-walls lb-walls--edge" d="${walls}" fill="none"/>` +
    `<path class="lb-walls" d="${walls}" fill="none"/>` +
    `<path class="lb-walls lb-walls--top" d="${walls}" fill="none"/>`;
  const trailLine = svg.querySelector<SVGPolylineElement>(".lb-trail")!;
  const glowLine = svg.querySelector<SVGPolylineElement>(".lb-glow")!;
  const hintLine = svg.querySelector<SVGPolylineElement>(".lb-hint")!;

  const board = el("div", {
    class: "lb-board",
    style: { "--cols": String(cols), "--rows": String(rows) },
    attrs: { role: "application", "aria-label": "Лабиринт. Веди Рыжика пальцем или стрелками", tabindex: "0" },
  });
  board.append(svg);
  const place = (node: HTMLElement, cell: Cell): void => {
    node.style.left = `${((cell.c * 10 + 2) / (cols * 10 + 4)) * 100}%`;
    node.style.top = `${((cell.r * 10 + 2) / (rows * 10 + 4)) * 100}%`;
  };
  const cellW = `${(10 / (cols * 10 + 4)) * 100}%`;
  const cellH = `${(10 / (rows * 10 + 4)) * 100}%`;
  const sprite = (cls: string, child: Node, cell: Cell): HTMLElement => {
    const node = el("div", { class: `lb-sprite ${cls}`, style: { width: cellW, height: cellH } }, [child]);
    place(node, cell);
    board.append(node);
    return node;
  };
  const appleNodes = apples.map((cell) => sprite("lb-apple", svgNode(OBJECTS.apple.svg), cell));
  const friend = sprite(
    "lb-friend",
    el("img", { attrs: { src: character(level.goal), alt: "", draggable: "false" } }),
    goal,
  );
  // The friend glows once the way is free: nothing left to pick up.
  const paintGoal = (): void => {
    friend.classList.toggle("is-ready", got.size === apples.length);
  };
  paintGoal();
  const fox = sprite("lb-fox", el("img", { attrs: { src: character("ryzhik"), alt: "Рыжик", draggable: "false" } }), start);

  const counter = el("span", { class: "lb-count" });
  const paintCount = (): void => {
    counter.replaceChildren(svgNode(OBJECTS.apple.svg, "lb-count__apple"), document.createTextNode(` ${got.size} из ${apples.length}`));
  };
  const wrap = el("div", { class: "lb-wrap" }, [board]);
  const ask = el("p", { class: "lb-ask" }, [
    el("span", { text: level.apples ? `Собери ${level.apples === 1 ? "яблоко" : "яблоки"} и иди к другу` : "Проведи Рыжика по дорожке к другу" }),
  ]);
  if (apples.length) {
    paintCount();
    ask.append(counter);
  }
  stage.append(ask, wrap);

  const pts = (cells: Cell[]): string => cells.map((x) => `${x.c * 10 + 5},${x.r * 10 + 5}`).join(" ");

  function stepTo(next: Cell): void {
    if (done) return;
    // Going back along the trail shortens it, so the line shows the way home.
    const prev = trail[trail.length - 2];
    if (prev && same(prev, next)) trail.pop();
    else trail.push(next);
    if (next.c !== at.c) fox.classList.toggle("is-left", next.c < at.c);
    at = next;
    place(fox, at);
    trailLine.setAttribute("points", pts(trail));
    glowLine.setAttribute("points", pts(trail));
    audio.play("tap");
    apples.forEach((a, i) => {
      if (!got.has(i) && same(a, at)) {
        got.add(i);
        appleNodes[i]!.classList.add("is-got");
        audio.play("snap");
        paintCount();
        replayClass(counter, "is-plus");
        paintGoal();
      }
    });
    if (same(at, goal)) {
      if (got.size < apples.length) {
        hint(stage, `Сначала собери все яблоки! Осталось: ${apples.length - got.size}`, 2000);
        return;
      }
      done = true;
      friend.classList.add("is-met");
      fox.classList.add("is-met");
      api.setHint(null);
      api.win(rateBy(STARS.labirint, 0, hints), level.done);
    }
  }

  function walk(target: Cell): void {
    if (done) return;
    for (const cell of walkToward(maze, at, target)) stepTo(cell);
  }

  function bump(): void {
    replayClass(board, "is-bump");
  }

  function cellAt(event: PointerEvent): Cell | null {
    const r = svg.getBoundingClientRect();
    const unitX = r.width / (cols * 10 + 4);
    const unitY = r.height / (rows * 10 + 4);
    const c = Math.floor((event.clientX - r.left - 2 * unitX) / (10 * unitX));
    const row = Math.floor((event.clientY - r.top - 2 * unitY) / (10 * unitY));
    if (c < 0 || row < 0 || c >= cols || row >= rows) return null;
    return { c, r: row };
  }

  // Finger: press anywhere and move; Ryzhik follows through open corridors.
  scope.add(
    pointerTrack(board, {
      down: (event) => {
        audio.unlock();
        idle();
        const cell = cellAt(event);
        if (cell && !same(cell, at)) {
          // v13: a tap a few steps away walks the way; a far tap shakes Ryzhik softly.
          const way = tapPath(maze, at, cell);
          for (const c of way) stepTo(c);
          if (way.length === 0) {
            bump();
            replayClass(fox, "is-wait");
            hint(stage, "Веди Рыжика пальцем по дорожке", 1600);
          }
        }
      },
      move: (event) => {
        const cell = cellAt(event);
        if (cell && !same(cell, at)) walk(cell);
      },
    }),
  );

  const keys: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const key = (event: KeyboardEvent): void => {
    const d = keys[event.key];
    if (!d) return;
    idle();
    event.preventDefault();
    const next = { c: at.c + d[0], r: at.r + d[1] };
    if (canStep(maze, at, next)) stepTo(next);
    else bump();
  };
  scope.listen(window, "keydown", key);

  // The hand leads Ryzhik a few steps along the way (nothing moves by itself).
  api.setDemo(() => {
    if (done) return;
    const targets = apples.filter((_, i) => !got.has(i));
    const path = solve(maze, at, targets[0] ?? goal);
    const to = path[Math.min(3, path.length - 1)];
    const m = svg.getScreenCTM();
    if (!to || !m) return;
    const pt = (cell: Cell): { x: number; y: number } => {
      const p = svg.createSVGPoint();
      p.x = cell.c * 10 + 5;
      p.y = cell.r * 10 + 5;
      const q = p.matrixTransform(m);
      return { x: q.x, y: q.y };
    };
    showDrag(pt(at), pt(to));
  });

  // Hint: the way to the next apple (or the friend) shows for a moment.
  let hintTimer = 0;
  api.setHint(() => {
    if (done) return;
    const targets = apples.filter((_, i) => !got.has(i));
    const target = targets.length
      ? targets.reduce((best, a) => (solve(maze, at, a).length < solve(maze, at, best).length ? a : best))
      : goal;
    hints++;
    hintLine.setAttribute("points", pts(solve(maze, at, target)));
    replayClass(hintLine, "is-on");
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => hintLine.classList.remove("is-on"), 2200);
  });

  // v13: after a long pause (18 s) the way shows by itself — a free hint, no star is lost.
  let idleTimer = 0;
  function showWay(): void {
    if (done) return;
    const targets = apples.filter((_, i) => !got.has(i));
    hintLine.setAttribute("points", pts(solve(maze, at, targets[0] ?? goal)));
    replayClass(hintLine, "is-on");
    clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => hintLine.classList.remove("is-on"), 2200);
  }
  function idle(): void {
    clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      showWay();
      idle();
    }, IDLE_WAY_MS);
  }
  idle();

  // v13: the first level with apples shows it once: the hand leads toward the apple.
  if (apples.length && levels.find((l) => l.apples > 0)?.id === level.id) {
    scope.later(() => {
      if (done || got.size) return;
      appleNodes.forEach((n) => replayClass(n, "is-call"));
      const way = solve(maze, at, apples[0]!);
      const m = svg.getScreenCTM();
      const to = way[Math.min(3, way.length - 1)];
      if (!m || !to) return;
      const pt = (cell: Cell): { x: number; y: number } => {
        const p = svg.createSVGPoint();
        p.x = cell.c * 10 + 5;
        p.y = cell.r * 10 + 5;
        const q = p.matrixTransform(m);
        return { x: q.x, y: q.y };
      };
      showDrag(pt(at), pt(to));
    }, 1400);
  }

  scope.add(() => clearTimeout(hintTimer));
  scope.add(() => clearTimeout(idleTimer));
  return scope.dispose;
}
