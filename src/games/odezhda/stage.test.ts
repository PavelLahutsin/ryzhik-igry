/** @vitest-environment jsdom */
import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), hasVoice: vi.fn(() => false) },
}));

import type { PlayApi } from "../../shared/levelgame";
import { levels } from "./levels";
import { play } from "./play";
import { WEATHER_BG, landSvg, treeSvg } from "./weather";
import type { Weather } from "./items";

const api: PlayApi = { win: vi.fn(), setTool: vi.fn(), setHint: vi.fn(), setDemo: vi.fn() };

it("every tray fills at most two even rows and the scenery stays out of the way", () => {
  for (const level of levels) {
    const stage = document.body.appendChild(document.createElement("div"));
    const stop = play(stage, level, 0, api);
    const tray = stage.querySelector<HTMLElement>(".od-tray")!;
    const n = tray.children.length;
    const per = Number(tray.style.getPropertyValue("--per"));
    expect(Number(tray.style.getPropertyValue("--n"))).toBe(n);
    expect(Math.ceil(n / per), level.id).toBeLessThanOrEqual(2);
    // No lonely thing on the second row.
    expect(n % per, level.id).not.toBe(1);
    const decor = stage.querySelector(".od-decor")!;
    expect(decor.getAttribute("aria-hidden")).toBe("true");
    expect(decor.nextElementSibling?.classList.contains("od-figure")).toBe(true);
    stop();
    stage.remove();
  }
});

it("draws hills and a tree for every weather", () => {
  for (const w of Object.keys(WEATHER_BG) as Weather[]) {
    for (const svg of [landSvg(w), treeSvg(w)]) {
      expect(svg).not.toContain("undefined");
      expect(new DOMParser().parseFromString(svg, "image/svg+xml").querySelector("parsererror")).toBeNull();
    }
  }
});

it("keeps «Назад» on screen when the next card is centred", () => {
  const css = readFileSync("src/games/odezhda/style.css", "utf8");
  expect(css).toMatch(/\.screen--list > \.toolbar \{[\s\S]*?position: sticky/);
  expect(css).toMatch(/\.screen--list > \.world-chips \{[\s\S]*?top: var\(--icon\)/);
});

it("the tray is not a scroll box: it would cut off the thing in the hand", () => {
  const css = readFileSync("src/games/odezhda/style.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((m) => /\.od-tray\s*$/.test(m[1]!.trim()));
  expect(rules.length).toBeGreaterThan(0);
  for (const m of rules) expect(m[2]).not.toMatch(/overflow/);
});
