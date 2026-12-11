/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from "vitest";
import { mount } from "./index";
import { mount as house } from "../domik";
import { attachHowToButton, closeHowTo } from "../../shared/howto";
import { musicFor } from "../../shared/music";
import { audio } from "../../shared/audio";
import { SCENES } from "../tapni/scenes";
vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), setTheme: vi.fn(), hasVoice: vi.fn() } }));
afterEach(() => { closeHowTo(); document.body.replaceChildren(); vi.unstubAllGlobals(); });
const root = () => document.body.appendChild(document.createElement("div"));
it.each([["build", "Снеговик растёт"], ["throw", "Попади снежком"]])("keeps %s and its instructions in winter; restart clears hits", async (id,title) => {
  location.hash = "#/zima"; const r = root(); const stop = mount(r);
  const help = attachHowToButton("zima", r);
  try {
    [...r.querySelectorAll("button")].find(b => b.textContent?.includes(title))!.click();
    await vi.waitFor(() => expect(r.querySelector(".zm-field")).toBeTruthy());
    expect(location.hash).toBe(`#/zima/${id}`);
    await vi.waitFor(() => expect(r.querySelector(".btn--howto")).toBeTruthy());
    r.querySelector<HTMLButtonElement>(".btn--howto")!.click();
    expect(document.querySelector(".ht-title")?.textContent).toBe(title); closeHowTo();
    const btn = r.querySelector<HTMLButtonElement>(".zm-field button")!;
    for(let n=0;n<4;n++) btn.click();
    expect(r.querySelectorAll(".btn--play")).toHaveLength(1); r.querySelector<HTMLButtonElement>(".btn--play")!.click();
    expect(r.querySelector('[role="status"]')?.textContent?.trim()).toBe("○ ○ ○");
    r.querySelector<HTMLButtonElement>('[aria-label="Назад"]')!.click();
    await vi.waitFor(() => expect(r.querySelectorAll(".zm-card")).toHaveLength(2));
  } finally { help(); stop(); }
});
it("backs out of a house scene to its picker, then home", async () => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  history.replaceState(null,"","#/domik"); const r = root(), stop = house(r);
  try {
    r.querySelector<HTMLButtonElement>(".dm-tab")!.click();
    await vi.waitFor(() => expect(r.querySelector(".dm-stage")).toBeTruthy());
    expect(audio.setTheme).toHaveBeenCalledWith("domik-winter");
    r.querySelector<HTMLButtonElement>('[aria-label="Назад"]')!.click();
    await vi.waitFor(() => expect(r.querySelectorAll(".dm-tab")).toHaveLength(9));
    expect(location.hash).toBe("#/domik/");
    r.querySelector<HTMLButtonElement>('[aria-label="Назад"]')!.click(); expect(location.hash).toBe("#/");
  } finally { stop(); }
});
it("uses four distinct seasonal scores and a squeak rather than noise", () => {
  const songs = ["winter","spring","summer","autumn"].map(s => musicFor(`domik-${s}`)!.notes.join());
  expect(new Set(songs).size).toBe(4);
  expect(SCENES.flatMap(s => s.spots).find(p => p.id === "mouse")?.sound).toBe("squeak");
});
