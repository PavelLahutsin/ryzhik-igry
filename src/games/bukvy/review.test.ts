/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from "vitest";
import { audio } from "../../shared/audio";
import { levelOpen, orderAfter } from "../../shared/progress";
import { VOICE_LINES } from "../../shared/voice-lines";
import { countVoice } from "../skolko/logic";
import { ABC } from "./abc";
import { allLevels, allWorlds } from "./all";
import { things } from "./counting";
import { curriculum, sections } from "./lessons";
import { letterName, nameVoice, sayName } from "./voice";

vi.hoisted(() => {
  HTMLMediaElement.prototype.play = async () => {};
  HTMLMediaElement.prototype.pause = () => {};
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it("keeps all routes and opens each of the nine entry points independently", () => {
  expect(new Set(curriculum)).toEqual(new Set(allLevels));
  expect(sections.map((s) => s.id).sort()).toEqual(allWorlds.map((w) => w.id).sort());
  expect(curriculum.findIndex((l) => l.world === "azbuka")).toBeLessThan(curriculum.indexOf(allLevels.find((l) => l.id === "b1")!));
  const opts = { openWorlds: true, after: orderAfter(curriculum) };
  for (const s of sections) {
    const [first, second] = curriculum.filter((l) => l.world === s.id);
    expect(levelOpen(curriculum, first.id, [], opts)).toBe(true);
    expect(levelOpen(curriculum, second.id, [], opts)).toBe(false);
    expect(levelOpen(curriculum, second.id, [first.id], opts)).toBe(true);
    expect(s.prompt).toMatch(/\.$/);
  }
});

it("has real recordings for each object and counts through ten", () => {
  expect(things.map((t) => VOICE_LINES[t.voice])).toEqual([
    "Яблоко!", "Две звёздочки!", "Банан!", "Морковка!", "Груша!", "Грибок!", "Лимон!", "Рыбка!", "Помидор!",
  ]);
  for (const t of things) expect(audio.hasVoice(t.voice)).toBe(true);
  for (let i = 1; i <= 10; i++) expect(audio.hasVoice(countVoice(i)!)).toBe(true);
});

it("uses names, never the original sound clips, in both cases", () => {
  expect(ABC.map((x) => letterName(x.letter.toLowerCase())).join(", ")).toBe(
    "а, бэ, вэ, гэ, дэ, е, ё, жэ, зэ, и, и краткое, ка, эль, эм, эн, о, пэ, эр, эс, тэ, у, эф, ха, цэ, че, ша, ща, твёрдый знак, ы, мягкий знак, э, ю, я");
  expect(new Set(ABC.map((x) => nameVoice(x.letter))).size).toBe(33);
  const say = vi.spyOn(audio, "say").mockImplementation(() => {});
  const local = vi.spyOn(audio, "readLocal").mockReturnValue(true);
  vi.spyOn(audio, "hasVoice").mockReturnValue(false);
  sayName("б");
  expect(local).toHaveBeenCalledWith("Буква бэ");
  expect(say).not.toHaveBeenCalled();
  vi.mocked(audio.hasVoice).mockReturnValue(true);
  sayName("Б");
  expect(say).toHaveBeenCalledWith("words/name-bukva-b");
});

it("never uses remote or non-Russian speech", () => {
  const speak = vi.fn();
  vi.stubGlobal("speechSynthesis", { speak, getVoices: () => [
    { localService: false, lang: "ru-RU" }, { localService: true, lang: "en-US" },
  ] });
  expect(audio.readLocal("Буква бэ")).toBe(false);
  expect(speak).not.toHaveBeenCalled();
});

it("switches sections in place, shows the illustrated lowercase task and keeps its old route", async () => {
  const { mount } = await import("./index");
  const root = document.createElement("div");
  document.body.append(root);
  history.replaceState(null, "", "#/bukvy");
  vi.spyOn(audio, "unlock").mockImplementation(() => {});
  vi.spyOn(audio, "play").mockImplementation(() => {});
  const stop = mount(root);
  try {
    await vi.waitFor(() => expect(root.querySelectorAll(".world-chip")).toHaveLength(9));
    root.querySelector<HTMLButtonElement>('[data-world="strochnye"]')!.click();
    const visible = root.querySelectorAll(".world:not([hidden])");
    expect(visible).toHaveLength(1);
    expect(visible[0].querySelector(".world__prompt")?.textContent).toContain("маленькую букву");
    expect(visible[0].querySelectorAll(".level-card")).toHaveLength(2);
    expect(visible[0].querySelector('[data-id="c1"] .bq-example')).toBeTruthy();
    expect(visible[0].querySelector('[data-id="c2"]:disabled')).toBeTruthy();
    expect(allLevels[121].id).toBe("c1");
  } finally {
    stop();
    root.remove();
  }
});

it("answers Банан with бэ in the first-letter quiz, without playing the old Б clip", async () => {
  const { playQuiz } = await import("./quiz-play");
  const { FIRST_LEVELS } = await import("./quiz-levels");
  const stage = document.createElement("div");
  vi.spyOn(audio, "unlock").mockImplementation(() => {});
  vi.spyOn(audio, "play").mockImplementation(() => {});
  const say = vi.spyOn(audio, "say").mockImplementation(() => {});
  const local = vi.spyOn(audio, "readLocal").mockReturnValue(true);
  vi.spyOn(audio, "hasVoice").mockReturnValue(false);
  const first = FIRST_LEVELS[0];
  const round = first.rounds.find((r) => r.word === "Банан")!;
  const stop = playQuiz(stage, { ...first, rounds: [round] }, {
    win: vi.fn(), setTool: vi.fn(), setDemo: vi.fn(), setHint: vi.fn(),
  });
  try {
    stage.querySelector<HTMLButtonElement>('[aria-label="Буква бэ"]')!.click();
    expect(local).toHaveBeenCalledWith("Буква бэ");
    expect(stage.querySelector(".sk-say__text")?.textContent).toBe("Б (бэ) — Банан");
    expect(say.mock.calls.flat()).not.toContain("words/bukva-b");
  } finally { stop(); }
});

it("selects an installed Russian voice and cancels speech on mute", () => {
  const local = { localService: true, lang: "ru-RU" };
  const speak = vi.fn(), cancel = vi.fn();
  vi.stubGlobal("speechSynthesis", { speak, cancel, getVoices: () => [{ ...local, localService: false }, local] });
  vi.stubGlobal("SpeechSynthesisUtterance", class { constructor(public text: string) {} });
  try {
    expect(audio.readLocal("Буква бэ")).toBe(true);
    expect(speak.mock.calls[0][0].voice).toBe(local);
    audio.setEnabled(false);
    expect(cancel).toHaveBeenCalledOnce();
    expect(audio.readLocal("Буква вэ")).toBe(false);
    expect(speak).toHaveBeenCalledOnce();
  } finally { audio.setEnabled(true); }
});
