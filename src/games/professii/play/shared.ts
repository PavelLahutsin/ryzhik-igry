import { el, svgEl, replayClass } from "../../../shared/dom";
import type { Point } from "../../../shared/drag";
import type { Scope } from "../../../shared/lifecycle";
import type { PlayApi } from "../../../shared/levelgame";
import { reducedMotion, useStyles } from "../../../shared/style";
import { svgNode } from "../../../shared/ui";
import { sceneFit } from "../logic";
import baseCss from "../../../shared/base.css?inline";
import css from "../style.css?inline";
import playCss from "../play.css?inline";

/** The play screens bring their own styles on top of the picker shell. Called
 * when a level actually mounts (never at import time, so node tests are safe). */
export function applyPlayStyles(): void {
  useStyles(baseCss, css, playCss);
}

export type Ctx = {
  stage: HTMLElement;
  api: PlayApi;
  later: (fn: () => void, ms: number) => void;
  scope: Scope;
};

export function guideBar(text: string): { node: HTMLElement; say: (t: string) => void; dots: (done: number, total: number) => void } {
  const bubble = el("p", { class: "pr-guide__text", attrs: { "aria-live": "polite" }, text });
  const dotRow = el("div", { class: "pr-guide__dots" });
  const node = el("div", { class: "pr-guide" }, [
    el("div", { class: "pr-guide__bubble" }, [bubble, dotRow]),
  ]);
  return {
    node,
    say: (t) => {
      if (bubble.textContent === t) return;
      bubble.textContent = t;
      replayClass(bubble, "is-new");
    },
    dots: (done, total) => {
      dotRow.replaceChildren(...Array.from({ length: total }, (_, i) => el("i", { class: i < done ? "is-done" : i === done ? "is-now" : "" })));
    },
  };
}

/** Wall/sky above and floor/grass below each scene, so a tall phone screen is filled. */
export const BLEED: Record<string, [string, string]> = {
  zayka: ["#e6f3f6", "#e2cfb2"],
  kotik: ["#e6f3f6", "#e2cfb2"],
  mishka: ["#e6f3f6", "#e2cfb2"],
  "house-fire": ["#9fd8f2", "#8fd06f"],
  "cat-tree": ["#9fd8f2", "#8fd06f"],
  "forest-fire": ["#9fd8f2", "#7cc46a"],
  kitchen: ["#fff4e0", "#d9c3a5"],
  room: ["#eef0fa", "#d9c3a5"],
};

export function sceneBox(markup: string, id: string, scope: Scope): { box: HTMLElement; svg: SVGSVGElement } {
  const holder = svgNode(markup, `pr-scene pr-scene--${id}`);
  const svg = holder.querySelector("svg")!;
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const [top, bottom] = BLEED[id] ?? ["#fff", "#fff"];
  for (const [y, fill] of [
    [-3000, top],
    [800, bottom],
  ] as const) {
    svg.prepend(svgEl("rect", { x: -500, y, width: 2000, height: 3000, fill }));
  }
  const box = el("div", { class: "pr-scene-wrap" }, [holder]);
  const fit = (): void => {
    const w = box.clientWidth;
    const h = box.clientHeight;
    if (!w || !h) return;
    const f = sceneFit(w, h);
    holder.style.width = `${f.width}px`;
    holder.style.height = `${f.height}px`;
    svg.setAttribute("viewBox", f.viewBox);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(box);
  scope.add(() => ro.disconnect());
  return { box, svg };
}

export const mid = (n: Element): Point => {
  const r = n.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/** True when the system or the app asks for still motion. */
export const calm = (): boolean => reducedMotion() || document.documentElement.dataset.motion === "reduced";
