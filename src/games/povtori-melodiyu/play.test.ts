/** @vitest-environment jsdom */
import { afterEach, beforeEach, expect, it, vi } from "vitest";

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    tone: vi.fn(),
    xyloNote: vi.fn(),
    xyloChord: vi.fn(),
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
import { KEYS, LEVELS, playNote } from "./melodies";
import { mount } from "./index";

/** Must mirror BEAT_MS and the separating pause in index.ts. */
const BEAT = 560;
const GAP = 60;

/** The sounding length of a note of `beat` beats, in seconds. */
const ring = (beat: number): number => Math.max(120, beat * BEAT - GAP) / 1000;
/** The whole show of a melody: its beats plus the 150 ms tail. */
const showMs = (beats: number[]): number => beats.reduce((s, b) => s + b * BEAT, 0) + 150;

async function microtasks(): Promise<void> {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}

beforeEach(() => {
  Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
  Element.prototype.scrollIntoView = () => {};
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function openLevel(n: number, completed: string[] = []): Promise<{ root: HTMLElement; stop: () => void }> {
  localStorage.clear();
  if (completed.length) {
    localStorage.setItem("ryzhik-igry:povtori-melodiyu:progress", JSON.stringify({ stars: {}, completed }));
  }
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

function xyloFreqs(): number[] {
  return vi.mocked(audio.xyloNote).mock.calls.map((c) => c[0] as number);
}

const freqs = (notes: number[]): number[] => notes.map((n) => KEYS[n]!.freq);

/** The whole automatic show of a round: 500 ms pause, the beats, +150 ms tail. */
async function showDone(beats: number[]): Promise<void> {
  await vi.advanceTimersByTimeAsync(500 + showMs(beats));
}

function doneDots(root: HTMLElement): number {
  return root.querySelectorAll(".pm-dots i.is-done").length;
}

it("the melody plays by itself; presses during the show count for nothing", async () => {
  const { root, stop } = await openLevel(1);
  try {
    expect(audio.xyloNote).not.toHaveBeenCalled();
    // +10 ms: the first note sits in a nested 0 ms timer right at the 500 ms mark.
    await vi.advanceTimersByTimeAsync(510);
    expect(xyloFreqs()).toEqual([659.25]);
    expect(key(root, 2).classList.contains("is-playing")).toBe(true);

    // Both a "correct" and a "wrong" plate during the show are ignored.
    key(root, 2).click();
    key(root, 3).click();
    expect(doneDots(root)).toBe(0);
    expect(root.querySelector(".hint")).toBeNull();
    expect(key(root, 3).classList.contains("is-wrong")).toBe(false);

    // pm1 round 1: [2,0] with beats [2,2] — the second note starts 1120 ms in.
    await vi.advanceTimersByTimeAsync(1120);
    expect(xyloFreqs()).toEqual([659.25, 523.25]);
    expect(key(root, 2).classList.contains("is-playing")).toBe(false);
    expect(key(root, 0).classList.contains("is-playing")).toBe(true);

    await vi.advanceTimersByTimeAsync(1300);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");
    expect(root.querySelector(".pm-xylo")?.classList.contains("is-demo")).toBe(false);

    key(root, 2).click();
    expect(doneDots(root)).toBe(1);
  } finally {
    close(root, stop);
  }
});

it("«Послушать ещё» replays from the start; repeated clicks never overlap notes", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    key(root, 2).click();
    expect(doneDots(root)).toBe(1);

    const listen = root.querySelector<HTMLButtonElement>(".pm-listen")!;
    vi.mocked(audio.xyloNote).mockClear();
    listen.click();
    expect(doneDots(root)).toBe(0);
    await vi.advanceTimersByTimeAsync(10);
    expect(xyloFreqs()).toEqual([659.25]);

    // Clicks mid-show and in a row: only the last restart may sound.
    listen.click();
    listen.click();
    listen.click();
    vi.mocked(audio.xyloNote).mockClear();
    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    expect(xyloFreqs()).toEqual(freqs([2, 0]));
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    key(root, 2).click();
    expect(doneDots(root)).toBe(1);
  } finally {
    close(root, stop);
  }
});

it("a wrong note resets progress, shows the hint and replays; a second miss adds no parallel show", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    key(root, 2).click();
    key(root, 1).click();
    expect(key(root, 1).classList.contains("is-wrong")).toBe(true);
    expect(root.querySelector(".hint")?.textContent).toBe("Послушай ещё разок!");
    expect(doneDots(root)).toBe(0);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Слушай ещё раз…");

    // A second wrong press before the replay starts is ignored entirely.
    key(root, 3).click();
    expect(key(root, 3).classList.contains("is-wrong")).toBe(false);

    vi.mocked(audio.xyloNote).mockClear();
    await vi.advanceTimersByTimeAsync(600 + showMs([2, 2]));
    expect(xyloFreqs()).toEqual(freqs([2, 0]));
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    playMelody(root, [2, 0]);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("a finished melody moves exactly one round ahead and rings a warm chord; spam does not skip rounds", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    playMelody(root, [2, 0]);
    expect(audio.xyloChord).toHaveBeenCalledTimes(1);
    expect(audio.xyloChord).toHaveBeenCalledWith([523.25, 659.25, 783.99], 1.2);
    key(root, 0).click();
    key(root, 2).click();
    key(root, 1).click();
    vi.mocked(audio.xyloNote).mockClear();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    expect(audio.xyloNote).not.toHaveBeenCalled();
    expect(audio.xyloChord).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
    await showDone([1, 2]);
    expect(xyloFreqs()).toEqual(freqs([0, 2]));

    playMelody(root, [0, 2]);
    expect(audio.xyloChord).toHaveBeenCalledTimes(2);
    key(root, 0).click();
    key(root, 2).click();
    root.querySelector<HTMLButtonElement>(".pm-listen")!.click();
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("the rhythm is alive: a long note starts later and glows longer than a short one", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    playMelody(root, [2, 0]);
    await vi.advanceTimersByTimeAsync(1400);
    // Round 2: [0,2] with beats [1,2] — a quarter, then a half note.
    vi.mocked(audio.xyloNote).mockClear();
    await vi.advanceTimersByTimeAsync(510);
    expect(vi.mocked(audio.xyloNote).mock.calls).toHaveLength(1);
    expect(vi.mocked(audio.xyloNote).mock.calls[0]![0]).toBe(523.25);
    expect(vi.mocked(audio.xyloNote).mock.calls[0]![1] as number).toBeCloseTo(ring(1), 5);
    expect(key(root, 0).classList.contains("is-playing")).toBe(true);

    // The short note's glow ends after its own 500 ms; the next note waits a full beat.
    await vi.advanceTimersByTimeAsync(500);
    expect(key(root, 0).classList.contains("is-playing")).toBe(false);
    expect(vi.mocked(audio.xyloNote).mock.calls).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(60);
    expect(vi.mocked(audio.xyloNote).mock.calls).toHaveLength(2);
    expect(vi.mocked(audio.xyloNote).mock.calls[1]![0]).toBe(659.25);
    expect(vi.mocked(audio.xyloNote).mock.calls[1]![1] as number).toBeCloseTo(ring(2), 5);
    expect(key(root, 2).classList.contains("is-playing")).toBe(true);

    // The half note still glows when a quarter would already be dark.
    await vi.advanceTimersByTimeAsync(1000);
    expect(key(root, 2).classList.contains("is-playing")).toBe(true);
    await vi.advanceTimersByTimeAsync(60);
    expect(key(root, 2).classList.contains("is-playing")).toBe(false);
  } finally {
    close(root, stop);
  }
});

it("eighth notes run twice as fast as quarters, and the tune's name is shown", async () => {
  const { root, stop } = await openLevel(7, ["pm1", "pm2", "pm3", "pm4", "pm5", "pm6"]);
  try {
    // «Два весёлых гуся»: [3,2,1,0,4,4] with beats [0.5,0.5,0.5,0.5,1,1].
    expect(root.querySelector(".pm-song")?.textContent).toBe("♪ «Два весёлых гуся»");
    await vi.advanceTimersByTimeAsync(510);
    expect(xyloFreqs()).toEqual([698.46]);
    expect(vi.mocked(audio.xyloNote).mock.calls[0]![1] as number).toBeCloseTo(ring(0.5), 5);
    for (const f of [659.25, 587.33, 523.25, 783.99]) {
      await vi.advanceTimersByTimeAsync(BEAT / 2);
      expect(xyloFreqs().at(-1)).toBe(f);
    }
    // The fifth plate sounds for a full beat, then repeats — separated, not merged.
    expect(vi.mocked(audio.xyloNote).mock.calls[4]![1] as number).toBeCloseTo(ring(1), 5);
    await vi.advanceTimersByTimeAsync(BEAT);
    expect(xyloFreqs()).toEqual(freqs([3, 2, 1, 0, 4, 4]));
    await vi.advanceTimersByTimeAsync(BEAT + 150);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");
  } finally {
    close(root, stop);
  }
});

it("untitled melodies keep the name line empty without shifting the layout", async () => {
  const { root, stop } = await openLevel(1);
  try {
    const song = root.querySelector(".pm-song");
    expect(song).not.toBeNull();
    expect(song!.textContent).toBe("");
  } finally {
    close(root, stop);
  }
});

it("a perfect level wins 3 stars and saves progress; demo-time presses cost nothing", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await vi.advanceTimersByTimeAsync(500);
    key(root, 1).click();
    key(root, 3).click();
    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    playMelody(root, [2, 0]);
    await vi.advanceTimersByTimeAsync(1400);
    await showDone([1, 2]);
    playMelody(root, [0, 2]);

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
    await showDone([2, 2]);
    key(root, 1).click();
    await vi.advanceTimersByTimeAsync(600 + showMs([2, 2]));
    playMelody(root, [2, 0]);
    await vi.advanceTimersByTimeAsync(1400);
    await showDone([1, 2]);
    key(root, 3).click();
    await vi.advanceTimersByTimeAsync(600 + showMs([1, 2]));
    playMelody(root, [0, 2]);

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

    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "5" }));
    expect(root.querySelector(".hint")).toBeNull();
    expect(doneDots(root)).toBe(0);

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    expect(doneDots(root)).toBe(1);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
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
  vi.mocked(audio.xyloNote).mockClear();
  vi.mocked(audio.xyloChord).mockClear();
  vi.mocked(audio.play).mockClear();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  expect(vi.getTimerCount()).toBe(0);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(audio.xyloNote).not.toHaveBeenCalled();
  expect(audio.xyloChord).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  close(root, stop);
});

it("stop() after a finished melody leaves no notes, hints or confetti behind", async () => {
  const { root, stop } = await openLevel(1);
  await showDone([2, 2]);
  playMelody(root, [2, 0]);
  await vi.advanceTimersByTimeAsync(300);
  stop();
  vi.mocked(audio.xyloNote).mockClear();
  vi.mocked(audio.xyloChord).mockClear();
  vi.mocked(audio.play).mockClear();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  expect(root.querySelector(".hint")).toBeNull();
  expect(root.querySelector(".confetti")).toBeNull();
  // The hint toast owns one plain timeout; nothing of the game itself remains.
  expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(audio.xyloNote).not.toHaveBeenCalled();
  expect(audio.xyloChord).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  close(root, stop);
});

it("the board shows whose turn it is: listen, play with the next bead ringed, then done", async () => {
  const { root, stop } = await openLevel(1);
  try {
    const board = root.querySelector<HTMLElement>(".pm-board")!;
    const beads = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(".pm-dots i")];
    const ringed = (): number[] => beads().flatMap((b, i) => (b.classList.contains("is-next") ? [i] : []));
    expect(board.dataset.phase).toBe("listen");
    await vi.advanceTimersByTimeAsync(510);
    // The bead of the sounding note lights up; nothing is ringed while listening.
    expect(beads().map((b) => b.classList.contains("is-now"))).toEqual([true, false]);
    expect(ringed()).toEqual([]);
    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    expect(board.dataset.phase).toBe("play");
    expect(root.querySelector(".pm-dots .is-now")).toBeNull();
    expect(ringed()).toEqual([0]);

    key(root, 2).click();
    expect(ringed()).toEqual([1]);
    // A miss hands the turn back to Ryzhik and clears the ring.
    key(root, 1).click();
    expect(board.dataset.phase).toBe("listen");
    expect(ringed()).toEqual([]);
    await vi.advanceTimersByTimeAsync(600 + showMs([2, 2]));
    expect(ringed()).toEqual([0]);

    playMelody(root, [2, 0]);
    expect(board.dataset.phase).toBe("done");
    expect(root.querySelector(".pm-note")?.textContent).toBe("Получилось!");
    expect(ringed()).toEqual([]);
    await vi.advanceTimersByTimeAsync(1400);
    expect(board.dataset.phase).toBe("listen");
  } finally {
    close(root, stop);
  }
});

it("«Послушать ещё» in the middle of a note leaves no lit bead behind", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await vi.advanceTimersByTimeAsync(510 + 1120);
    expect(root.querySelectorAll(".pm-dots .is-now")).toHaveLength(1);
    root.querySelector<HTMLButtonElement>(".pm-listen")!.click();
    expect(root.querySelector(".pm-dots .is-now")).toBeNull();
    await vi.advanceTimersByTimeAsync(10 + showMs([2, 2]));
    expect(root.querySelector(".pm-dots .is-now")).toBeNull();
  } finally {
    close(root, stop);
  }
});

it("notes fly off a right plate and clean up after themselves; a wrong plate throws none", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    await vi.advanceTimersByTimeAsync(1200);
    expect(root.querySelector(".pm-fly")).toBeNull();
    key(root, 2).click();
    expect(key(root, 2).querySelectorAll(".pm-fly__note")).toHaveLength(3);
    expect(key(root, 2).textContent).toBe("Ми");
    await vi.advanceTimersByTimeAsync(1150);
    expect(root.querySelector(".pm-fly")).toBeNull();
    key(root, 1).click();
    expect(root.querySelector(".pm-fly")).toBeNull();
  } finally {
    close(root, stop);
  }
});

it("prefers-reduced-motion: no flying notes, the melody is played and won as usual", async () => {
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
  const { root, stop } = await openLevel(1);
  try {
    await vi.advanceTimersByTimeAsync(510);
    expect(key(root, 2).classList.contains("is-playing")).toBe(true);
    expect(root.querySelector(".pm-fly")).toBeNull();
    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    playMelody(root, [2, 0]);
    expect(root.querySelector(".pm-fly")).toBeNull();
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("pm13 shows the folk-song title and seven plates", async () => {
  const { root, stop } = await openLevel(13, LEVELS.slice(0, 12).map((l) => l.id));
  try {
    expect(root.querySelector(".pm-song")?.textContent).toBe("♪ «Ладушки»");
    expect([...root.querySelectorAll(".pm-key")]).toHaveLength(7);
    await showDone([1, 1, 1, 2]);
    playMelody(root, [2, 2, 1, 0]);
    expect(root.querySelector(".pm-note")?.textContent).toBe("Получилось!");
  } finally {
    close(root, stop);
  }
});

it("pm20 is winnable: three titled concert tunes, then the praise card", async () => {
  const { root, stop } = await openLevel(20, LEVELS.slice(0, 19).map((l) => l.id));
  try {
    const level = LEVELS[19]!;
    expect(level.id).toBe("pm20");
    for (const melody of level.melodies) {
      expect(root.querySelector(".pm-song")?.textContent).toBe(`♪ «${melody.title}»`);
      await showDone(melody.beats);
      playMelody(root, melody.notes);
      expect(root.querySelector(".pm-note")?.textContent).toBe("Получилось!");
      await vi.advanceTimersByTimeAsync(1400);
    }
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    const progress = await gameProgress("povtori-melodiyu").load();
    expect(progress.completed).toContain("pm20");
  } finally {
    close(root, stop);
  }
});

it("pm25 is winnable: Shchedryk stays last in the New Year world", async () => {
  const { root, stop } = await openLevel(25, LEVELS.slice(0, 24).map((l) => l.id));
  try {
    const level = LEVELS[24]!;
    expect(level.id).toBe("pm25");
    for (const melody of level.melodies) {
      expect(root.querySelector(".pm-song")?.textContent).toBe(`♪ «${melody.title}»`);
      await showDone(melody.beats);
      playMelody(root, melody.notes);
      expect(root.querySelector(".pm-note")?.textContent).toBe("Получилось!");
      await vi.advanceTimersByTimeAsync(1400);
    }
    await vi.advanceTimersByTimeAsync(900 + 700);
    await microtasks();
    expect(root.querySelector(".praise__card")).not.toBeNull();
    const progress = await gameProgress("povtori-melodiyu").load();
    expect(progress.completed).toContain("pm25");
  } finally {
    close(root, stop);
  }
});

it.each([
  [1, 4, [2, 2]],
  [5, 5, [3, 2]],
  [9, 7, [4, 3]],
  [13, 7, [4, 3]],
])("level %i: %i plates keep the До–Си order over two decks, low notes on the longer plates", async (level, count, sizes) => {
  const { root, stop } = await openLevel(level, LEVELS.slice(0, level - 1).map((l) => l.id));
  try {
    const keys = [...root.querySelectorAll<HTMLElement>(".pm-key")];
    expect(keys.map((k) => k.dataset.note)).toEqual(Array.from({ length: count }, (_, i) => String(i)));
    expect([...root.querySelectorAll(".pm-deck")].map((d) => d.childElementCount)).toEqual(sizes);
    const lengths = keys.map((k) => parseFloat(k.style.getPropertyValue("--h")));
    expect(lengths).toEqual([...lengths].sort((a, b) => b - a));
    expect(new Set(lengths).size).toBe(count);
  } finally {
    close(root, stop);
  }
});

it("playNote ignores indices outside the plates and passes the ringing length", () => {
  playNote(-1);
  playNote(99);
  expect(audio.xyloNote).not.toHaveBeenCalled();
  playNote(0);
  expect(audio.xyloNote).toHaveBeenCalledWith(523.25, 0.6);
  playNote(2, 0.25);
  expect(audio.xyloNote).toHaveBeenCalledWith(659.25, 0.25);
});

it("a held key (auto-repeat) neither plays a plate nor counts a wrong note", async () => {
  const { root, stop } = await openLevel(1);
  try {
    await showDone([2, 2]);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3" }));
    expect(doneDots(root)).toBe(1);

    // Holding «3» repeats the key: it must not press the plate again (a false miss),
    // and holding a wrong plate must not count either.
    vi.mocked(audio.xyloNote).mockClear();
    vi.mocked(audio.play).mockClear();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", repeat: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "3", repeat: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", repeat: true }));
    expect(audio.xyloNote).not.toHaveBeenCalled();
    expect(audio.play).not.toHaveBeenCalled();
    expect(doneDots(root)).toBe(1);
    expect(root.querySelector(".hint")).toBeNull();
    expect(root.querySelector(".pm-key.is-wrong")).toBeNull();
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");

    // A fresh press still finishes the melody; its auto-repeat does not skip a round.
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
    vi.mocked(audio.xyloNote).mockClear();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "1", repeat: true }));
    expect(audio.xyloNote).not.toHaveBeenCalled();
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("1");
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelector(".pm-round__num")?.textContent).toBe("2");
  } finally {
    close(root, stop);
  }
});

it("stop() removes the keyboard listener: keys after leaving play nothing", async () => {
  const { root, stop } = await openLevel(1);
  await showDone([2, 2]);
  stop();
  vi.mocked(audio.xyloNote).mockClear();
  vi.mocked(audio.play).mockClear();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "1" }));
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
  expect(audio.xyloNote).not.toHaveBeenCalled();
  expect(audio.play).not.toHaveBeenCalled();
  expect(root.querySelector(".pm-xylo")).toBeNull();
  close(root, stop);
});

it("уход в фон останавливает показ мелодии, возврат играет её сначала", async () => {
  const { root, stop } = await openLevel(1);
  const hidden = vi.spyOn(document, "hidden", "get");
  try {
    await vi.advanceTimersByTimeAsync(510);
    expect(xyloFreqs()).toEqual([659.25]);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    vi.mocked(audio.xyloNote).mockClear();
    await vi.advanceTimersByTimeAsync(2000);
    expect(audio.xyloNote).not.toHaveBeenCalled();
    expect(root.querySelector(".pm-note")?.textContent).toBe("Слушай мелодию…");

    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(xyloFreqs()).toEqual([659.25]);
    await vi.advanceTimersByTimeAsync(showMs([2, 2]));
    expect(root.querySelector(".pm-note")?.textContent).toBe("Теперь повтори!");
  } finally {
    hidden.mockRestore();
    close(root, stop);
  }
});

it("playNote and the xylophone never throw without AudioContext or with sound off (real audio module)", async () => {
  vi.resetModules();
  vi.doUnmock("../../shared/audio");
  const real = await import("./melodies");
  const { audio: realAudio } = await import("../../shared/audio");
  expect(typeof window.AudioContext).toBe("undefined");
  expect(() => real.playNote(0)).not.toThrow();
  expect(() => realAudio.xyloNote(523.25, 0.5)).not.toThrow();
  expect(() => realAudio.xyloChord([523.25, 659.25, 783.99])).not.toThrow();
  realAudio.setEnabled(false);
  expect(() => real.playNote(6)).not.toThrow();
  expect(() => {
    real.playNote(-1);
    real.playNote(99);
  }).not.toThrow();
});
