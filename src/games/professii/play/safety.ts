import { audio } from "../../../shared/audio";
import { el, replayClass, svgEl } from "../../../shared/dom";
import { showTap } from "../../../shared/guide";
import { VOICE_LINES } from "../../../shared/voice-lines";
import { badgeOk, kitchenScene, roomScene } from "../art/rooms";
import { dangersLeft, starsFor, startSafety, tapThing } from "../logic";
import type { SafetyLevel } from "../types";
import { applyPlayStyles, calm, guideBar, mid, sceneBox, type Ctx } from "./shared";

/** Names for the screen reader and keyboard play (the art carries no text). */
const NAMES: Record<string, string> = {
  plita: "Плита",
  chaynik: "Чайник",
  nozh: "Нож",
  spichki: "Спички",
  himiya: "Бытовая химия",
  frukty: "Фрукты",
  cvetok: "Цветок",
  chasy: "Часы",
  rozetka: "Розетка",
  utyug: "Утюг",
  nozhnicy: "Ножницы",
  tabletki: "Лекарство",
  okno: "Окно",
  mishka: "Плюшевый мишка",
  knigi: "Книжки",
  myach: "Мячик",
  lampa: "Лампа",
};

/** «Find the danger at home»: tap (or press Enter on) the dangerous things. */
export function playSafety(ctx: Ctx, level: SafetyLevel): void {
  applyPlayStyles();
  const { stage, api, later } = ctx;
  const s = startSafety();
  let hints = 0;
  const total = level.things.filter((t) => t.danger).length;
  const guide = guideBar(VOICE_LINES[level.voice]!);
  guide.dots(0, total);
  const { box, svg } = sceneBox(level.room === "kitchen" ? kitchenScene() : roomScene(), level.room, ctx.scope);
  if (!calm()) svg.classList.add("is-live");
  const layout = el("div", { class: "pr-layout pr-layout--safety" }, [guide.node, box]);
  stage.append(layout);

  const activate = (node: SVGGElement): void => {
    if (dangersLeft(level.things, s).length === 0) return;
    audio.unlock();
    const id = node.dataset.thing!;
    const thing = level.things.find((t) => t.id === id)!;
    const res = tapThing(level.things, s, id);
    if (res === "found") {
      audio.play("ding");
      node.classList.add("is-found");
      const hit = node.querySelector<SVGGraphicsElement>(".pr-thing__hit")!;
      const b = hit.getBBox();
      const badge = svgEl("g");
      badge.setAttribute("transform", `translate(${b.x + b.width - 10} ${b.y + 14})`);
      badge.innerHTML = badgeOk;
      svg.append(badge);
      guide.say(thing.say);
      guide.dots(s.found.length, total);
      if (dangersLeft(level.things, s).length === 0) {
        api.setHint(null);
        later(() => {
          guide.say(level.done);
          audio.play("magic");
        }, 2200);
        later(() => api.win(starsFor(Math.max(0, s.safeTaps.length - 1), hints), level.done), 3600);
      }
    } else if (res === "again") {
      guide.say(thing.say);
    } else {
      audio.play("boing");
      replayClass(node, "is-wiggle");
      guide.say(thing.say);
    }
  };

  const onTap = (e: Event): void => {
    const node = (e.target as Element).closest<SVGGElement>("[data-thing]");
    if (node) activate(node);
  };
  svg.addEventListener("click", onTap);
  ctx.scope.add(() => svg.removeEventListener("click", onTap));

  // Keyboard play: each thing is a focusable button; Enter/Space taps it.
  svg.querySelectorAll<SVGGElement>("[data-thing]").forEach((node) => {
    const id = node.dataset.thing!;
    node.setAttribute("role", "button");
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", NAMES[id] ?? id);
    ctx.scope.listen(node, "keydown", (e: Event) => {
      const key = (e as KeyboardEvent).key;
      if (key !== "Enter" && key !== " ") return;
      if ((e as KeyboardEvent).repeat) return;
      e.preventDefault();
      activate(node);
    });
  });

  const safetyHand = () => {
    const left = dangersLeft(level.things, s)[0];
    const hit = left && svg.querySelector(`[data-thing="${left.id}"] .pr-thing__hit`);
    if (hit) { replayClass(hit.parentElement!, "is-hint"); showTap(mid(hit), stage); }
  };
  later(safetyHand, 350);
  api.setDemo(safetyHand);

  api.setHint(() => {
    const left = dangersLeft(level.things, s)[0];
    if (!left) return;
    hints++;
    const node = svg.querySelector(`[data-thing="${left.id}"]`);
    if (node) replayClass(node, "is-hint");
  });
}
