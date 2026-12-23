import { audio } from "../../../shared/audio";
import { el, replayClass } from "../../../shared/dom";
import { draggable, pickedNode, selectPiece, unpick, type Point } from "../../../shared/drag";
import { showDrag } from "../../../shared/guide";
import { svgNode } from "../../../shared/ui";
import { VOICE_LINES } from "../../../shared/voice-lines";
import { clinicScene } from "../art/clinic";
import { catTreeScene, forestFireScene, houseFireScene } from "../art/fire";
import { TOOLS } from "../art/tools";
import { currentStep, dropTool, RUB_AMOUNT, rubProgress, rubTool, startGuided, starsFor, usedUp, type StepResult } from "../logic";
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

  const tray = el("div", { class: "pr-tray", attrs: { role: "group", "aria-label": "Инструменты" } });
  // Pick / cancel / result for the screen reader (the guide bubble already speaks the step).
  const status = el("p", { class: "pr-sr", attrs: { role: "status", "aria-live": "polite" } });
  const announce = (text: string): void => {
    status.textContent = text;
  };
  const layout = el("div", { class: "pr-layout" }, [guide.node, box, tray, status]);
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
        t.tabIndex = -1;
        later(() => {
          const held = document.activeElement === t;
          t.hidden = true;
          if (held) focusTool(t, 1);
        }, calm() ? 0 : 450);
      }
    }
    // The tool that just finished was the focused one: walk on, never drop to <body>.
    const active = document.activeElement;
    if (active instanceof HTMLElement && tray.contains(active) && (active.hidden || active.classList.contains("is-used"))) {
      focusTool(active, 1);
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

  /** What a drop says — shared by the pointer drag and the keyboard apply. */
  function resolveDrop(node: HTMLElement, res: StepResult): void {
    if (res === "next" || res === "finish") {
      stepDone();
    } else if (res === "wrong-tool") {
      const cur = currentStep(level.steps, g);
      if (!cur) return;
      audio.play("boing");
      guide.say(cur.say);
      replayClass(node, "is-wrong");
      later(() => !finished && sayStep(), 2600);
    } else if (res === "wrong-place") {
      const cur = currentStep(level.steps, g);
      if (!cur) return;
      audio.play("miss");
      guide.say("Почти! Попробуй вот сюда.");
      const z = svg.querySelector(`[data-zone="${cur.zone}"]`);
      if (z) replayClass(z, "is-show");
      later(() => !finished && guideHand(), 350);
    } else if (res === "rubbing") {
      guide.say("Води туда-сюда, не отпуская!");
    }
  }

  /** Enter on a picked tool: apply it to the current step's zone, same rules as a drop. */
  function keyboardApply(node: HTMLElement, id: string): void {
    if (finished) return;
    const cur = currentStep(level.steps, g);
    if (!cur) return;
    node.classList.remove("is-busy");
    if (cur.kind === "rub" && cur.tool === id) {
      // No finger to wiggle back and forth: one press rubs the whole step clean.
      const need = (cur.amount ?? RUB_AMOUNT) - g.rub;
      const res = rubTool(level.steps, g, id, [cur.zone], Math.max(0, need));
      svg.querySelectorAll<SVGElement>(`[data-life="${cur.zone}"]`).forEach((n) => n.style.setProperty("--life", "0"));
      resolveDrop(node, res);
    } else {
      resolveDrop(node, dropTool(level.steps, g, id, [cur.zone]));
    }
  }

  /** Arrow keys walk the tray, skipping tools that are used up or hidden. */
  function focusTool(from: HTMLElement, dir: 1 | -1): void {
    const tools = [...tray.querySelectorAll<HTMLElement>(".pr-tool")].filter(
      (t) => !t.hidden && !t.classList.contains("is-used"),
    );
    if (tools.length === 0) return;
    const i = tools.indexOf(from);
    // The tool we came from is used up or hidden: start at the first free one.
    if (i < 0) {
      tools[0]!.focus();
      return;
    }
    tools[(i + dir + tools.length) % tools.length]?.focus();
  }

  for (const id of level.tools) {
    const tool = TOOLS[id]!;
    const node = el("div", { class: "pr-tool", attrs: { role: "button", tabindex: "0", "aria-label": tool.name, "data-tool": id } }, [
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
          resolveDrop(node, dropTool(level.steps, g, id, zonesAt(p)));
          return false;
        },
      }),
    );

    // Keyboard play: Enter/Space picks the tool up, Enter/Space again applies it
    // to the current step, Escape puts it down, arrows walk the tray.
    ctx.scope.listen(node, "keydown", (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.repeat) return;
      const key = ke.key;
      if (key === "Enter" || key === " ") {
        ke.preventDefault();
        if (finished || node.hidden || node.classList.contains("is-used")) return;
        audio.unlock();
        if (pickedNode() === node) {
          keyboardApply(node, id);
          unpick();
        } else if (selectPiece(node)) {
          audio.play("pick");
          announce(`«${tool.name}» в лапке. Enter — применить, Esc — отложить.`);
        }
      } else if (key === "Escape") {
        if (pickedNode() === node) {
          unpick();
          announce("Инструмент снова на полке.");
        }
      } else if (key === "ArrowRight" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowUp") {
        ke.preventDefault();
        focusTool(node, key === "ArrowRight" || key === "ArrowDown" ? 1 : -1);
      }
    });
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
