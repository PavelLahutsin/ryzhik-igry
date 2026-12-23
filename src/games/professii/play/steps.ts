import { audio } from "../../../shared/audio";
import { el, replayClass } from "../../../shared/dom";
import { draggable, type Point } from "../../../shared/drag";
import { showDrag } from "../../../shared/guide";
import { svgNode } from "../../../shared/ui";
import { VOICE_LINES } from "../../../shared/voice-lines";
import { clinicScene } from "../art/clinic";
import { catTreeScene, forestFireScene, houseFireScene } from "../art/fire";
import { TOOLS } from "../art/tools";
import { currentStep, dropTool, rubProgress, rubTool, startGuided, starsFor, usedUp } from "../logic";
import type { GuidedLevel, SceneId } from "../types";
import { applyPlayStyles, calm, guideBar, mid, sceneBox, type Ctx } from "./shared";

const SCENES: Record<SceneId, () => string> = {
  zayka: () => clinicScene("zayka"),
  kotik: () => clinicScene("kotik"),
  mishka: () => clinicScene("mishka"),
  "house-fire": houseFireScene,
  "cat-tree": catTreeScene,
  "forest-fire": forestFireScene,
};

/** What each tool sounds like when it does its job. */
const TOOL_SOUND: Partial<Record<string, Parameters<typeof audio.play>[0]>> = {
  thermo: "beep",
  medicine: "pour",
  blanket: "rustle",
  tea: "pour",
  honey: "pour",
  cotton: "rustle",
  cream: "pop",
  bandage: "plaster",
  sticker: "plaster",
  light: "click",
  spray: "spray",
  scarf: "rustle",
  stethoscope: "thump",
  hose: "clack",
  ladder: "clack",
  glove: "pop",
  milk: "pour",
  bucket: "splash",
  water: "spray",
  shovel: "rustle",
};

/** Guided step-by-step play: doctor and firefighter. */
export function playSteps(ctx: Ctx, level: GuidedLevel): void {
  applyPlayStyles();
  const { stage, api, later } = ctx;
  const g = startGuided();
  let hints = 0;
  let finished = false;

  const guide = guideBar(VOICE_LINES[level.voice]!);
  // The fire engine arrives with its siren.
  if (level.scene === "house-fire" || level.scene === "forest-fire") later(() => audio.play("siren"), 400);
  const { box, svg } = sceneBox(SCENES[level.scene](), level.scene, ctx.scope);
  const patient = svg.querySelector<SVGGElement>(".pr-patient");
  if (patient && level.mood !== undefined) patient.setAttribute("class", `pr-patient ${level.mood}`);
  for (const id of level.start ?? []) svg.querySelector(`[data-fx="${id}"]`)?.classList.add("is-on");
  if (!calm()) svg.classList.add("is-live");

  const tray = el("div", { class: "pr-tray", attrs: { role: "list" } });
  const layout = el("div", { class: "pr-layout" }, [guide.node, box, tray]);
  stage.append(layout);

  const zonesAt = (p: Point): string[] =>
    document
      .elementsFromPoint(p.x, p.y)
      .map((n) => (n as SVGElement).dataset?.zone)
      .filter((z): z is string => !!z);
  const scale = (): number => svg.getBoundingClientRect().width / 1000 || 1;

  function sayStep(): void {
    const cur = currentStep(level.steps, g);
    guide.dots(g.step, level.steps.length);
    if (cur) guide.say(cur.say);
  }

  function applyStep(step: (typeof level.steps)[number]): void {
    for (const id of step.hide ?? []) svg.querySelector(`[data-fx="${id}"]`)?.classList.remove("is-on");
    for (const id of step.show ?? []) {
      svg.classList.add(`fx-${id}`);
      svg.querySelectorAll(`[data-fx="${id}"]`).forEach((n) => {
        replayClass(n, "is-on");
        if (n.classList.contains("pr-fx--flash")) later(() => n.classList.remove("is-on"), 1800);
      });
    }
    if (step.kind === "rub") {
      svg.querySelectorAll(`[data-life="${step.zone}"]`).forEach((n) => n.classList.add("is-out"));
      svg.querySelectorAll(`[data-soot="${step.zone}"]`).forEach((n) => n.classList.add("is-on"));
    }
    if (patient && step.mood !== undefined) {
      patient.setAttribute("class", `pr-patient ${step.mood}`);
      replayClass(patient, "is-react");
    }
  }

  function stepDone(): void {
    const step = level.steps[g.step - 1]!;
    applyStep(step);
    tray.querySelectorAll(".pr-tool").forEach((t) => t.classList.remove("is-needed", "is-busy"));
    // A tool whose work is done leaves the tray (it is in the scene now).
    for (const id of usedUp(level.steps, g)) {
      const t = tray.querySelector<HTMLElement>(`[data-tool="${id}"]`);
      if (t && !t.classList.contains("is-used")) {
        t.classList.add("is-used");
        t.setAttribute("aria-hidden", "true");
        later(() => (t.hidden = true), calm() ? 0 : 450);
      }
    }
    if (g.step >= level.steps.length) {
      finished = true;
      api.setHint(null);
      guide.dots(level.steps.length, level.steps.length);
      guide.say(level.done);
      audio.play("magic");
      if (level.scene === "house-fire" || level.scene === "cat-tree" || level.scene === "forest-fire") later(() => audio.play("siren"), 500);
      later(() => api.win(starsFor(g.misses, hints), level.done), 2200);
      return;
    }
    audio.play(TOOL_SOUND[step.tool] ?? (step.kind === "rub" ? "pop" : "ding"));
    if (step.done) {
      guide.say(step.done);
      later(() => !finished && sayStep(), 1500);
      guide.dots(g.step, level.steps.length);
    } else sayStep();
  }

  for (const id of level.tools) {
    const tool = TOOLS[id]!;
    const node = el("div", { class: "pr-tool", attrs: { role: "listitem", "aria-label": tool.name, "data-tool": id } }, [
      svgNode(tool.art, "pr-tool__art"),
      el("span", { class: "pr-tool__name", text: tool.name }),
    ]);
    tray.append(node);
    let last: Point | null = null;
    let soundAt = 0;
    let stepAtStart = g.step;
    ctx.scope.add(
      draggable(node, {
        onStart: () => {
          audio.unlock();
          audio.play("pick");
          last = null;
          stepAtStart = g.step;
        },
        onMove: (p) => {
          if (finished) return;
          const cur = currentStep(level.steps, g);
          if (!cur || cur.kind !== "rub" || cur.tool !== id) return;
          const zones = zonesAt(p);
          const dist = last ? Math.hypot(p.x - last.x, p.y - last.y) / scale() : 0;
          last = p;
          const res = rubTool(level.steps, g, id, zones, dist);
          node.classList.toggle("is-busy", res === "rubbing");
          if (res === "rubbing") {
            const life = 1 - rubProgress(level.steps, g);
            svg.querySelectorAll<SVGElement>(`[data-life="${cur.zone}"]`).forEach((n) => n.style.setProperty("--life", life.toFixed(2)));
            const now = performance.now();
            if (now - soundAt > 260) {
              soundAt = now;
              audio.play(id === "shovel" ? "rustle" : id === "cotton" ? "rustle" : id === "water" ? "spray" : "splash");
            }
          } else if (res === "next" || res === "finish") stepDone();
        },
        onDrop: (p) => {
          node.classList.remove("is-busy");
          if (finished) return false;
          // A rub already finished this step mid-drag: lifting the tool is not a new try.
          if (g.step !== stepAtStart) return false;
          const zones = zonesAt(p);
          const cur = currentStep(level.steps, g);
          const res = dropTool(level.steps, g, id, zones);
          if (res === "next" || res === "finish") {
            stepDone();
          } else if (res === "wrong-tool" && cur) {
            audio.play("boing");
            guide.say(cur.say);
            replayClass(node, "is-wrong");
            later(() => !finished && sayStep(), 2600);
          } else if (res === "wrong-place" && cur) {
            audio.play("miss");
            guide.say("Почти! Попробуй вот сюда.");
            const z = svg.querySelector(`[data-zone="${cur.zone}"]`);
            if (z) replayClass(z, "is-show");
            later(() => !finished && guideHand(), 350);
          } else if (res === "rubbing") {
            guide.say("Води туда-сюда, не отпуская!");
          }
          return false;
        },
      }),
    );
  }

  // The browser took the touch away mid-rub: drop the «rubbing» highlight too.
  ctx.scope.listen(tray, "pointercancel", () => {
    tray.querySelectorAll(".pr-tool.is-busy").forEach((t) => t.classList.remove("is-busy"));
  });

  function guideHand(): void {
    const cur = currentStep(level.steps, g);
    if (!cur) return;
    const tool = tray.querySelector(`[data-tool="${cur.tool}"]`);
    const z = svg.querySelector(`[data-zone="${cur.zone}"]`);
    if (!tool || !z) return;
    replayClass(tool, "is-needed");
    showDrag(mid(tool), mid(z), stage);
  }

  api.setHint(() => {
    if (finished) return;
    hints++;
    guideHand();
  });

  // A child who cannot read yet: after a pause the hand shows the next move (no penalty).
  api.setDemo(() => !finished && guideHand());

  guide.dots(0, level.steps.length);
  later(() => !finished && guideHand(), 350);
}
