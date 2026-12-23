import { describe, expect, it } from "vitest";
import { OBJECTS } from "../../shared/objects";
import { VOICE_LINES } from "../../shared/voice-lines";
import { catTreeScene, clinicScene, forestFireScene, houseFireScene, kitchenScene, roomScene, TOOLS } from "./art";
import { levels, type SceneId } from "./data";
import { coinsNeeded, dropTool, rubTool, sceneFit, startGuided, usedUp, type Guided, type Step } from "./logic";

const SCENE: Record<SceneId, string> = {
  zayka: clinicScene("zayka"),
  kotik: clinicScene("kotik"),
  mishka: clinicScene("mishka"),
  "house-fire": houseFireScene(),
  "cat-tree": catTreeScene(),
  "forest-fire": forestFireScene(),
};

describe("professii level data is complete", () => {
  it("every level has a recorded voice line, a done phrase and a resolvable icon", () => {
    for (const l of levels) {
      expect(VOICE_LINES[l.voice], l.id).toBeTruthy();
      expect(l.done.length, l.id).toBeGreaterThan(0);
      expect(l.title.length, l.id).toBeGreaterThan(0);
      if (l.kind === "steps") expect(TOOLS[l.icon], `${l.id} icon`).toBeTruthy();
      if (l.kind === "shop") expect(OBJECTS[l.icon as keyof typeof OBJECTS], `${l.id} icon`).toBeTruthy();
    }
  });

  it("rub steps have a living target (data-life or data-soot) in their zone", () => {
    for (const l of levels) {
      if (l.kind !== "steps") continue;
      const scene = SCENE[l.scene];
      for (const s of l.steps) {
        if (s.kind !== "rub") continue;
        expect(scene.includes(`data-life="${s.zone}"`) || scene.includes(`data-soot="${s.zone}"`), `${l.id} ${s.zone}`).toBe(true);
      }
    }
  });

  it("a tool is never taken away while a later step still needs it", () => {
    for (const l of levels) {
      if (l.kind !== "steps") continue;
      for (let k = 0; k <= l.steps.length; k++) {
        const g: Guided = { step: k, misses: 0, rub: 0 };
        const gone = new Set(usedUp(l.steps, g));
        for (const ahead of l.steps.slice(k)) expect(gone.has(ahead.tool), `${l.id} step ${k} ${ahead.tool}`).toBe(false);
      }
    }
  });

  it("shop lists have unique positive lines, a unique shelf and the right coin count", () => {
    for (const l of levels) {
      if (l.kind !== "shop") continue;
      const ids = l.list.map((x) => x.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      for (const line of l.list) {
        expect(Number.isInteger(line.n), l.id).toBe(true);
        expect(line.n, l.id).toBeGreaterThanOrEqual(1);
      }
      expect(new Set(l.shelf).size, l.id).toBe(l.shelf.length);
      expect(coinsNeeded(l.list), l.id).toBe(l.list.reduce((s, x) => s + x.n, 0));
    }
  });

  it("safety things are unique, speak, and each has its own tap area", () => {
    for (const l of levels) {
      if (l.kind !== "safety") continue;
      const scene = l.room === "kitchen" ? kitchenScene() : roomScene();
      const ids = l.things.map((t) => t.id);
      expect(new Set(ids).size, l.id).toBe(ids.length);
      for (const t of l.things) {
        expect(t.say.length, `${l.id} ${t.id}`).toBeGreaterThan(0);
        expect(new RegExp(`data-thing="${t.id}"[\\s\\S]*?pr-thing__hit`).test(scene), `${l.id} ${t.id}`).toBe(true);
      }
    }
  });
});

describe("professii rules at the edges", () => {
  const steps: Step[] = [
    { tool: "thermo", zone: "mouth", kind: "use", say: "" },
    { tool: "cotton", zone: "paw", kind: "rub", say: "", amount: 100 },
  ];

  it("a wrong tool dropped on nothing is not a mistake", () => {
    const g = startGuided();
    expect(dropTool(steps, g, "cotton", [])).toBe("none");
    expect(g.misses).toBe(0);
    expect(g.step).toBe(0);
  });

  it("rubbing backwards (negative distance) never advances the step", () => {
    const g = startGuided();
    g.step = 1;
    expect(rubTool(steps, g, "cotton", ["paw"], -50)).toBe("rubbing");
    expect(g.rub).toBe(0);
    expect(rubTool(steps, g, "cotton", ["paw"], 100)).toBe("finish");
  });

  it("sceneFit caps a very tall phone at 2000 scene units", () => {
    const f = sceneFit(100, 10000);
    expect(f.width).toBe(100);
    expect(f.height).toBe(10000);
    expect(f.viewBox).toBe("0 -720.0 1000 2000.0");
    const wide = sceneFit(2000, 800);
    expect(wide.viewBox).toBe("0 0 1000 800");
  });
});
