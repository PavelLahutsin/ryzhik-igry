/** @vitest-environment jsdom */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    tone: vi.fn(),
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    playObject: vi.fn(),
    get theme() {
      return "povtori-melodiyu";
    },
  },
}));

import { audio } from "../../shared/audio";
import { clearTips } from "../../shared/tips";
import { resetSeen } from "../../shared/seen";
import { gameProgress } from "../../shared/progress";
import { KEYS, playNote } from "./melodies";
import { mount } from "./index";

const STEP = 650;

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

beforeEach(() => {
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function openLevel(n: number): Promise<{ root: HTMLElement; stop: () => void }> {
  localStorage.clear();
  await resetSeen();
  clearTips();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  history.replaceState(null, "", `#/povtori-melodiyu/play/${n}`);
  const root = document.body.appendChild(document.createElement("div"));
  const stop = mount(root);
  await microtasks();
  expect(root.querySelector(".pm-xylo")).not.toBeNull();
  return { root, stop };
}

function close(root: HTMLElement, stop: () => void): void {
  stop();
  root.remove();
  clearTips();
  history.replaceState(null, "", "#/");
  vi.useRealTimers();
}

function key(root: HTMLElement, n: number): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>(`.pm-key[data-note="${n}"]`)!;
}

function playMelody(root: HTMLElement, notes: number[]): void {
  for (const n of notes) key(root, n).click();
}

function toneFreqs(): number[] {
  return vi.mocked(audio.tone).mock.calls.map((c) => c[0] as number);
}

const freqs = (notes: number[]): number[] => notes.map((n) => KEYS[n]!.freq);

/** The whole automatic show of a round: 500 ms pause, notes every 650 ms, +150 ms tail. */
async function showDone(len: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(500 + len * STEP + 150);
}

function doneDots(root: HTMLElement): number {
  return root.querySelectorAll(".pm-dots i.is-done").length;
}

it("the melody plays by itself; presses during the show count for nothing", async () => {
  const { root, stop } = await openLevel(1);
  try {
    expect(audio.tone).not.toHaveBeenCalled();
    // +10 ms: the first note sits in a nested 0 ms timer right at the 500 ms mark.
    await vi.advanceTimersByTimeAsync(510);
    expect(toneFreqs()).toEqual([523.25]);
    expect(key(root, 0).classList.contains("is-playing")).toBe(true);

    // Both a "correct" and a "wrong" plate during the show are ignored.
    key(root, 0).click();
    key(root, 3).click();
    expect(doneDots(root)).toBe(0);
    expect(root.querySelector(".hint")).toBeNull();
    expect(key(root, 3).classList.contains("is-wrong")).toBe(false);

    await vi.advanceTimersByTimeAsync(650);
    expect(toneFreqs()).toEqual([523.25, 587.33]);
    expect(key(root, 0).classList.contains("is-playing")).toBe(false);
    expect(key(root, 1).classList.contains("is-playing")).toBe(true);

    await vi.advanceTimersByTimeAsync(800);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");
    expect(root.querySelector(".pm-xylo")?.classList.contains("is-demo")).toBe(false);

    key(root, 0).click();
    expect(doneDots(root)).toBe(1);
  } finally {
    close(root, stop);
  }
});

it("«Послушать ещё» replays from the start; repeated clicks never overlap notes", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone(2);
    key(root, 0).click();
    expect(doneDots(root)).toBe(1);

    const listen = root.querySelector<HTMLButtonElement>(".pm-listen")!;
    vi.mocked(audio.tone).mockClear();
    listen.click();
    expect(doneDots(root)).toBe(0);
    await vi.advanceTimersByTimeAsync(300);
    expect(toneFreqs()).toEqual([523.25]);

    // Clicks mid-show and in a row: only the last restart may sound.
    listen.click();
    listen.click();
    listen.click();
    vi.mocked(audio.tone).mockClear();
    await vi.advanceTimersByTimeAsync(2 * STEP + 150);
    expect(toneFreqs()).toEqual(freqs([0, 1]));
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    key(root, 0).click();
    expect(doneDots(root)).toBe(1);
  } finally {
    close(root, stop);
  }
});

it("a wrong note resets progress, shows the hint and replays; a second miss adds no parallel show", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone(2);
    key(root, 0).click();
    key(root, 2).click();
    expect(key(root, 2).classList.contains("is-wrong")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Послушай ещё разок!");
    expect(doneDots(root)).toBe(0);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Слушай ещё раз…");

    // A second wrong press before the replay starts is ignored entirely.
    key(root, 3).click();
    expect(key(root, 3).classList.contains("is-wrong")).toBe(false);

    vi.mocked(audio.tone).mockClear();
    await vi.advanceTimersByTimeAsync(600 + 2 * STEP + 150);
    expect(toneFreqs()).toEqual(freqs([0, 1]));
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    playMelody(root, [0, 1]);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("a finished melody moves exactly one round ahead; spam does not skip rounds", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone(2);
    playMelody(root, [0, 1]);
    key(root, 1).click();
    key(root, 0).click();
    key(root, 1).click();
    vi.mocked(audio.tone).mockClear();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    expect(audio.tone).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
    await showDone(2);
    expect(toneFreqs()).toEqual(freqs([1, 0]));

    playMelody(root, [1, 0]);
    key(root, 0).click();
    key(root, 1).click();
    root.querySelector<HTMLButtonElement>(".pm-listen")!.click();
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("a perfect level wins 3 stars and saves progress; demo-time presses cost nothing", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await vi.advanceTimersByTimeAsync(500);
    key(root, 2).click();
    key(root, 3).click();
    await vi.advanceTimersByTimeAsync(2 * STEP + 150);
    playMelody(root, [0, 1]);
    await vi.advanceTimersByTimeAsync(1400);
    await showDone(2);
    playMelody(root, [1, 0]);

    expect(root.querySelector(".praise__card")).toBeNull();
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    const card = root.querySelector(".praise__card");
    expect(card).not.toBeNull();
    expect(card!.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(3);
    expect(card!.querySelector(".praise__stars .stars")?.getAttribute("aria-label")).toBe("Звёзд: 3 из 3");
    await vi.advanceTimersByTimeAsync(1300);

    const progress = await gameProgress("povtori-melodiyu").load();
    expect(progress.stars.pm1).toBe(3);
    expect(progress.completed).toContain("pm1");
  } finally {
    close(root, stop);
  }
});

it("two mistakes leave exactly 2 stars", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone(2);
    key(root, 2).click();
    await vi.advanceTimersByTimeAsync(600 + 2 * STEP + 150);
    playMelody(root, [0, 1]);
    await vi.advanceTimersByTimeAsync(1400);
    await showDone(2);
    key(root, 3).click();
    await vi.advanceTimersByTimeAsync(600 + 2 * STEP + 150);
    playMelody(root, [1, 0]);

    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    const card = root.querySelector(".praise__card");
    expect(card).not.toBeNull();
    expect(card!.querySelectorAll(".praise__stars .star.is-on")).toHaveLength(2);
    expect(card!.querySelector(".praise__stars .stars")?.getAttribute("aria-label")).toBe("Звёзд: 2 из 3");
    await vi.advanceTimersByTimeAsync(1300);

    const progress = await gameProgress("povtori-melodiyu").load();
    expect(progress.stars.pm1).toBe(2);
  } finally {
    close(root, stop);
  }
});

it("keyboard keys 1–N play the plates; keys beyond the level do nothing", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await vi.advanceTimersByTimeAsync(500);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(doneDots(root)).toBe(0);

    await vi.advanceTimersByTimeAsync(2 * STEP + 150);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "5" }));
    expect(root.querySelector(".hint")).toBeNull();
    expect(doneDots(root)).toBe(0);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(doneDots(root)).toBe(1);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("stop() during the show cancels every game timer and sound", async () => {
  const { root, stop } = await openLevel(1);
  await vi.advanceTimersByTimeAsync(700);
  stop();
  vi.mocked(audio.tone).mockClear();
  vi.mocked(audio.play).mockClear();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(audio.tone).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  close(root, stop);
});

it("stop() after a finished melody leaves no notes, hints or confetti behind", async () => {
  const { root, stop } = await openLevel(1);
  await showDone(2);
  playMelody(root, [0, 1]);
  await vi.advanceTimersByTimeAsync(300);
  stop();
  vi.mocked(audio.tone).mockClear();
  vi.mocked(audio.play).mockClear();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  expect(root.querySelector(".hint")).toBeNull();
  expect(root.querySelector(".confetti")).toBeNull();
  // The hint toast owns one plain timeout; nothing of the game itself remains.
  expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(audio.tone).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  close(root, stop);
});

it("playNote ignores indices outside the plates", () => {
  playNote(-1);
  playNote(99);
  expect(audio.tone).not.toHaveBeenCalled();
  playNote(0);
  expect(audio.tone).toHaveBeenCalledWith(523.25, 0.45);
});

it("a held key (auto-repeat) neither plays a plate nor counts a wrong note", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone(2);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    expect(doneDots(root)).toBe(1);

    // Holding «1» repeats the key: it must not press the plate again (a false miss),
    // and holding a wrong plate must not count either.
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.play).mockClear();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", repeat: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", repeat: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", repeat: true }));
    expect(audio.tone).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(doneDots(root)).toBe(1);
    expect(root.querySelector(".hint")).toBeNull();
    expect(root.querySelector(".pm-key.is-wrong")).toBeNull();
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    // A fresh press still finishes the melody; its auto-repeat does not skip a round.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    vi.mocked(audio.tone).mockClear();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2", repeat: true }));
    expect(audio.tone).not.toHaveBeenCalled();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("stop() removes the keyboard listener: keys after leaving play nothing", async () => {
  const { root, stop } = await openLevel(1);
  await showDone(2);
  stop();
  vi.mocked(audio.tone).mockClear();
  vi.mocked(audio.play).mockClear();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
  expect(audio.tone).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  close(root, stop);
});

it("playNote never throws without AudioContext or with sound off (real audio module)", async () => {
  vi.resetModules();
  vi.doUnmock("../../shared/audio");
  const real = await import("./melodies");
  const { audio: realAudio } = await import("../../shared/audio");
  expect(typeof window.AudioContext).toBe("undefined");
  expect(() => real.playNote(0)).not.toThrow();
  realAudio.setEnabled(false);
  expect(() => real.playNote(6)).not.toThrow();
  expect(() => {
    real.playNote(-1);
    real.playNote(99);
  }).not.toThrow();
});
