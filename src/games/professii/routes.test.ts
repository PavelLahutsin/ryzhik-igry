/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";
import { mount } from "./index";
import { audio } from "../../shared/audio";
import { VOICE_LINES } from "../../shared/voice-lines";

vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), hasVoice: vi.fn() } }));

it("starts four distinct jobs without progress and backs out one screen at a time", async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  history.replaceState(null, "", "#/professii/");
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mount(root);
  try {
    const home = root.querySelector<HTMLButtonElement>('[aria-label="Все игры"]')!;
    // The shared toolbar draws the back arrow as an SVG; the QA intent is "arrow only, no «Все игры» text".
    expect(home.querySelector("svg.back-arrow")).not.toBeNull();
    expect(home.textContent?.trim()).toBe("");
    for (const [world, url, scene, voice] of [
      ["doctor", 1, ".pr-scene--zayka [data-zone=mouth]", "v296"],
      ["fire", 4, ".pr-scene--house-fire [data-zone=hydrant]", "v299"],
      ["shop", 7, ".pr-basket", "v302"],
      ["safety", 15, ".pr-scene--kitchen [data-thing=plita]", "v303"],
    ] as const) {
      root.querySelector<HTMLButtonElement>(`[data-world=${world}]`)!.click();
      await vi.waitFor(() => expect(root.querySelector(scene)).not.toBeNull());
      expect(location.hash).toBe(`#/professii/play/${url}`);
      expect(root.querySelector(".pr-guide__text")?.textContent).toBe(VOICE_LINES[voice]);
      expect(audio.say).toHaveBeenCalledWith(voice, { after: true });
      root.querySelector<HTMLButtonElement>('[aria-label="Назад"]')!.click();
      await vi.waitFor(() => expect(root.querySelectorAll(".pr-card")).toHaveLength(4));
      expect(location.hash).toBe("#/professii/");
    }
    root.querySelector<HTMLButtonElement>('[aria-label="Все игры"]')!.click();
    expect(location.hash).toBe("#/");
  } finally { stop(); root.remove(); vi.unstubAllGlobals(); }
});
