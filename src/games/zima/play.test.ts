/** @vitest-environment jsdom */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  audio: { play: vi.fn(), unlock: vi.fn(), say: vi.fn(), setTheme: vi.fn(), hasVoice: vi.fn(() => false) },
}));

import { audio } from "../../shared/audio";
import { VOICE_LINES } from "../../shared/voice-lines";
import { mount } from "./index";
import { modes } from "./modes";

const say = vi.mocked(audio.say);
const play = vi.mocked(audio.play);

let root: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  history.replaceState(null, "", "#/zima");
  root = document.body.appendChild(document.createElement("div"));
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  history.replaceState(null, "", "#/");
  vi.clearAllMocks();
});

const card = (title: string): HTMLButtonElement =>
  [...root.querySelectorAll<HTMLButtonElement>(".zm-card")].find((b) => b.textContent?.includes(title))!;
const target = (): HTMLButtonElement => root.querySelector<HTMLButtonElement>(".zm-field button")!;
const counter = (): string => root.querySelector('[role="status"]')?.textContent?.trim() ?? "";

async function openMode(id: "build" | "throw"): Promise<void> {
  stop = mount(root);
  const mode = modes.find((m) => m.id === id)!;
  card(mode.title).click();
  await vi.waitFor(() => expect(root.querySelector(".zm-field")).toBeTruthy());
  expect(location.hash).toBe(`#/zima/${id}`);
}

it("меню показывает оба режима; карточка открывает свой режим с подсказкой и голосом", async () => {
  stop = mount(root);
  expect(root.querySelectorAll(".zm-card")).toHaveLength(2);
  card("Снеговик растёт").click();
  await vi.waitFor(() => expect(root.querySelector(".zm-field")).toBeTruthy());
  expect(root.querySelector(".zm-note")?.textContent).toBe(VOICE_LINES.v293);
  expect(say).toHaveBeenCalledWith("v293", { after: true });
  expect(counter()).toBe("○ ○ ○");
  expect(target().getAttribute("aria-label")).toBe("Снежок");
  expect(target().classList.contains("zm-ball")).toBe(true);
  expect(target().querySelector(".zm-finger")).not.toBeNull();
  expect(root.querySelector(".game--zima")?.classList.contains("screen--play")).toBe(true);
});

it("неизвестный режим возвращает меню, а не пустой экран", async () => {
  history.replaceState(null, "", "#/zima/unknown");
  stop = mount(root);
  expect(root.querySelectorAll(".zm-card")).toHaveLength(2);
  expect(root.querySelector(".zm-field")).toBeNull();
  expect(root.querySelector(".game--zima")?.classList.contains("screen--list")).toBe(true);
});

it("build: каждый тап растит снеговик, палец исчезает после первого, 3 тапа — победа", async () => {
  await openMode("build");
  const ball = target();
  ball.click();
  expect(ball.style.fontSize).toBe("64px");
  expect(root.querySelector(".zm-finger")).toBeNull();
  expect(counter()).toBe("● ○ ○");
  expect(play).toHaveBeenCalledWith("pop");
  ball.click();
  expect(ball.style.fontSize).toBe("76px");
  expect(counter()).toBe("● ● ○");
  expect(root.querySelector(".zm-finished")).toBeNull();
  ball.click();
  expect(ball.style.fontSize).toBe("88px");
  expect(counter()).toBe("● ● ●");
  expect(root.querySelector(".zm-finished")?.textContent).toBe("⛄");
  expect(root.querySelector(".zm-note")?.textContent).toBe("Получилось!");
  expect(say).toHaveBeenCalledWith("v03");
  const next = root.querySelector<HTMLButtonElement>(".btn--play")!;
  expect(next.textContent).toContain("Ещё раз");
  expect(document.activeElement).toBe(next);
  // A fourth tap changes nothing.
  play.mockClear();
  ball.click();
  expect(play).not.toHaveBeenCalled();
  expect(counter()).toBe("● ● ●");
});

it("throw: каждый тап — попадание с is-hit и --hit-x, 3 тапа — победа", async () => {
  await openMode("throw");
  const snowman = target();
  expect(snowman.getAttribute("aria-label")).toBe("Снеговик");
  expect(snowman.classList.contains("zm-runner")).toBe(true);
  const field = root.querySelector<HTMLElement>(".zm-field")!;
  snowman.click();
  expect(field.classList.contains("is-hit")).toBe(true);
  expect(field.style.getPropertyValue("--hit-x")).toMatch(/px$/);
  expect(counter()).toBe("● ○ ○");
  snowman.click();
  snowman.click();
  expect(counter()).toBe("● ● ●");
  expect(root.querySelector(".zm-finished")?.textContent).toBe("⛄");
  expect(root.querySelector(".zm-note")?.textContent).toBe("Получилось!");
  expect(root.querySelector(".zm-runner")).toBeNull();
});

it("клавиатурная активация (Enter → click без мыши) тоже растит снеговик и доводит до победы", async () => {
  await openMode("build");
  const ball = target();
  ball.focus();
  expect(document.activeElement).toBe(ball);
  for (let i = 0; i < 3; i++) ball.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
  expect(counter()).toBe("● ● ●");
  expect(root.querySelector(".zm-finished")).not.toBeNull();
});

it("«Ещё раз» после победы сбрасывает очки и палец-подсказку, голос звучит заново", async () => {
  await openMode("build");
  for (let i = 0; i < 3; i++) target().click();
  say.mockClear();
  root.querySelector<HTMLButtonElement>(".btn--play")!.click();
  await vi.waitFor(() => expect(counter()).toBe("○ ○ ○"));
  expect(root.querySelector(".zm-finished")).toBeNull();
  expect(root.querySelector(".zm-finger")).not.toBeNull();
  expect(target().style.fontSize).toBe("");
  expect(root.querySelectorAll(".btn--play")).toHaveLength(0);
  expect(say).toHaveBeenCalledWith("v293", { after: true });
  target().click();
  expect(counter()).toBe("● ○ ○");
});

it("кнопка 🔊 повторяет подсказку голосом, «Назад» ведёт в меню режимов", async () => {
  await openMode("throw");
  say.mockClear();
  root.querySelector<HTMLButtonElement>('[aria-label="Повтори подсказку"]')!.click();
  expect(audio.unlock).toHaveBeenCalled();
  expect(say).toHaveBeenCalledWith("v294");
  root.querySelector<HTMLButtonElement>('[aria-label="Назад"]')!.click();
  await vi.waitFor(() => expect(root.querySelectorAll(".zm-card")).toHaveLength(2));
  expect(location.hash).toBe("#/zima/");
  expect(root.querySelector(".zm-field")).toBeNull();
});

it("быстрые повторные тапы не дают больше трёх очков и не ломают поле", async () => {
  await openMode("throw");
  const snowman = target();
  for (let i = 0; i < 10; i++) snowman.click();
  expect(counter()).toBe("● ● ●");
  expect(play).toHaveBeenCalledTimes(3);
  expect(root.querySelectorAll(".zm-finished")).toHaveLength(1);
  expect(root.querySelectorAll(".btn--play")).toHaveLength(1);
});

it("кнопки «↻ Ещё раз» и 🔊 — type=button, подсказка победы — aria-live=polite", async () => {
  await openMode("build");
  const prompt = root.querySelectorAll(".zm-note")[0]!;
  expect(prompt.getAttribute("aria-live")).toBe("polite");
  const sound = root.querySelector<HTMLButtonElement>('[aria-label="Повтори подсказку"]')!;
  expect(sound.getAttribute("type")).toBe("button");
  for (let i = 0; i < 3; i++) target().click();
  const next = root.querySelector<HTMLButtonElement>(".btn--play")!;
  expect(next.textContent).toContain("Ещё раз");
  expect(next.getAttribute("type")).toBe("button");
  expect(prompt.getAttribute("aria-live")).toBe("polite");
  expect(prompt.textContent).toBe("Получилось!");
});

it("удержание Enter/Space не даёт повторных тапов: repeat отменяется, свежее нажатие — нет", async () => {
  await openMode("build");
  const ball = target();
  for (const key of ["Enter", " "]) {
    const repeat = new KeyboardEvent("keydown", { key, repeat: true, bubbles: true, cancelable: true });
    ball.dispatchEvent(repeat);
    expect(repeat.defaultPrevented).toBe(true);
    const fresh = new KeyboardEvent("keydown", { key, repeat: false, bubbles: true, cancelable: true });
    ball.dispatchEvent(fresh);
    expect(fresh.defaultPrevented).toBe(false);
  }
  expect(counter()).toBe("○ ○ ○");
});

it("stop() снимает роутер: смена хэша после выхода не рисует игру и не звучит", async () => {
  await openMode("build");
  stop!();
  stop = undefined;
  expect(root.querySelector(".screen")).toBeNull();
  say.mockClear();
  play.mockClear();
  history.replaceState(null, "", "#/zima/throw");
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  await new Promise((r) => setTimeout(r, 20));
  expect(root.querySelector(".zm-field")).toBeNull();
  expect(root.children).toHaveLength(0);
  expect(say).not.toHaveBeenCalled();
  expect(play).not.toHaveBeenCalled();
});

it("поле игры тянется на весь экран, спокойное движение гасит бег снеговика", () => {
  const css = readFileSync("src/games/zima/style.css", "utf8");
  expect(css).toContain(".game--zima.screen--play");
  expect(css).toMatch(/\.zm-field \{[\s\S]*?flex: 1 1 auto/);
  expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.zm-runner/);
  expect(css).toMatch(/\.game--zima \.toolbar__title \{[\s\S]*?overflow: visible/);
  expect(css).toMatch(/\.game--zima\.screen--play \.toolbar \{[\s\S]*?grid-template-rows: auto auto/);
  expect(css).toMatch(/\.game--zima\.screen--play \.toolbar \{[\s\S]*?flex: none/);
  expect(css).toContain(".zm-note");
  expect(css).toMatch(/\.zm-note \{[\s\S]*?background: var\(--surface\);/);
});
