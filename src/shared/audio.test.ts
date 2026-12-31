import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * v22: «Нажми и послушай» — with the music on the animals were drowned out,
 * with the music off (menu button) they were silent. Effects must play
 * whatever the music does, and the music must step back under them.
 * A tiny fake AudioContext records what the mixer does.
 */
type Call = [string, ...unknown[]];
class FakeParam {
  value = 1;
  calls: Call[] = [];
  setValueAtTime(...a: unknown[]): void {
    this.calls.push(["setValueAtTime", ...a]);
  }
  exponentialRampToValueAtTime(...a: unknown[]): void {
    this.calls.push(["exp", ...a]);
  }
  setTargetAtTime(...a: unknown[]): void {
    this.calls.push(["target", ...a]);
  }
  cancelScheduledValues(): void {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  threshold = new FakeParam();
  ratio = new FakeParam();
  Q = new FakeParam();
  type = "";
  buffer: unknown = null;
  loop = false;
  out: unknown[] = [];
  connect<T>(n: T): T {
    this.out.push(n);
    return n;
  }
  disconnect(): void {}
  start(): void {}
  stop(): void {}
}
const made = { osc: 0, gains: [] as FakeNode[] };
class FakeContext {
  static last: FakeContext | null = null;
  state: "running" | "suspended" = "suspended";
  currentTime = 1;
  sampleRate = 8000;
  destination = new FakeNode();
  /** Появляется только в тесте маршрутизации: без него дорожка живёт своим volume. */
  createMediaElementSource?: (el: unknown) => FakeNode;
  constructor() {
    FakeContext.last = this;
  }
  resume(): Promise<void> {
    this.state = "running";
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.state = "suspended";
    return Promise.resolve();
  }
  createDynamicsCompressor(): FakeNode {
    return new FakeNode();
  }
  createGain(): FakeNode {
    const g = new FakeNode();
    made.gains.push(g);
    return g;
  }
  createOscillator(): FakeNode {
    made.osc++;
    return new FakeNode();
  }
  createBiquadFilter(): FakeNode {
    return new FakeNode();
  }
  createBufferSource(): FakeNode {
    return new FakeNode();
  }
  createBuffer(_c: number, n: number): { getChannelData: () => Float32Array } {
    const d = new Float32Array(n);
    return { getChannelData: () => d };
  }
}

let audio: typeof import("./audio").audio;
let fileUrl: typeof import("./audio").fileUrl;
let DUCK_FX: number;

beforeAll(async () => {
  vi.stubGlobal("window", { AudioContext: FakeContext, location: { search: "", hash: "" }, setInterval: () => 0 });
  const mod = await import("./audio");
  audio = mod.audio;
  fileUrl = mod.fileUrl;
  DUCK_FX = mod.DUCK_FX;
});

const flush = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

describe("sound effects and music (v22)", () => {
  it("the very first tap wakes the context and its sound still plays", async () => {
    audio.play("meow", "toy");
    expect(made.osc).toBe(0);
    await flush();
    expect(FakeContext.last!.state).toBe("running");
    expect(made.osc).toBeGreaterThan(0);
  });

  it("an animal sounds with the music switched off", () => {
    audio.setMusic(false);
    const before = made.osc;
    audio.play("woof", "toy");
    expect(made.osc).toBeGreaterThan(before);
    audio.setMusic(true);
  });

  it("the music ducks under a touched toy or animal and comes back", () => {
    // fx, musicOut, musicBus, voiceBus are the first four gains.
    const musicOut = made.gains[1]!;
    musicOut.gain.calls = [];
    audio.play("frog", "toy");
    const targets = musicOut.gain.calls.filter((c) => c[0] === "target").map((c) => c[1]);
    expect(targets[0]).toBe(DUCK_FX);
    expect(targets.at(-1)).toBe(1);
  });

  it("a touched thing is louder than a plain click (its channel gain)", () => {
    audio.play("meow", "toy");
    const channel = made.gains.at(-1)!;
    expect(channel.gain.value).toBeGreaterThan(1);
  });

  it("only the grown-ups' switch («Звуки» in «Родителям») silences effects", () => {
    audio.setEnabled(false);
    const before = made.osc;
    audio.play("meow", "toy");
    expect(made.osc).toBe(before);
    audio.setEnabled(true);
    audio.play("meow", "toy");
    expect(made.osc).toBeGreaterThan(before);
  });

  it("the menu button turns only the music off, and turns sounds back on if they were off", () => {
    audio.setEnabled(true);
    audio.setMusic(true);
    expect(audio.audible).toBe(true);
    audio.toggleMenuMusic();
    expect(audio.music).toBe(false);
    expect(audio.enabled).toBe(true);
    expect(audio.audible).toBe(false);

    audio.setEnabled(false);
    audio.setMusic(true);
    expect(audio.audible).toBe(false);
    audio.toggleMenuMusic();
    expect(audio.enabled).toBe(true);
    expect(audio.music).toBe(true);
    expect(audio.audible).toBe(true);
  });
});

/**
 * v19: «Повтори мелодию» — тёплый деревянный ксилофон. Мягкая атака молоточка,
 * основной тон громче обертонов, обертоны затухают раньше, всё идёт через fx
 * (лимитер и родительский выключатель), а спящий контекст молчит без ошибок.
 */
describe("xylophone plates (v19)", () => {
  const peak = (g: FakeNode): number => g.gain.calls.find((c) => c[0] === "exp")![1] as number;
  const end = (g: FakeNode): number => g.gain.calls.filter((c) => c[0] === "exp").at(-1)![2] as number;

  it("xyloNote: a soft mallet attack, a warm fundamental and quieter, faster overtones through fx", () => {
    FakeContext.last!.state = "running";
    const fx = made.gains[0]!;
    const at = made.gains.length;
    const before = made.osc;
    audio.xyloNote(523.25, 0.5);
    expect(made.osc - before).toBe(3);
    const gains = made.gains.slice(at);
    expect(gains).toHaveLength(3);
    for (const g of gains) expect(g.out).toContain(fx);
    expect(peak(gains[0]!)).toBeGreaterThanOrEqual(0.18);
    expect(peak(gains[0]!)).toBeLessThanOrEqual(0.22);
    expect(peak(gains[1]!)).toBeLessThan(peak(gains[0]!));
    expect(peak(gains[2]!)).toBeLessThan(peak(gains[1]!));
    expect(end(gains[1]!)).toBeLessThan(end(gains[0]!));
    expect(end(gains[2]!)).toBeLessThan(end(gains[1]!));
    // The attack is a short ramp (6–10 ms), not a click.
    const start = gains[0]!.gain.calls[0]!;
    const attack = gains[0]!.gain.calls[1]!;
    expect(start[0]).toBe("setValueAtTime");
    expect(attack[0]).toBe("exp");
    expect((attack[2] as number) - (start[2] as number)).toBeGreaterThanOrEqual(0.006);
    expect((attack[2] as number) - (start[2] as number)).toBeLessThanOrEqual(0.01);
  });

  it("a longer plate rings longer", () => {
    const at = made.gains.length;
    audio.xyloNote(523.25, 0.3);
    audio.xyloNote(523.25, 1.1);
    expect(end(made.gains[at + 3]!)).toBeGreaterThan(end(made.gains[at]!) + 0.5);
  });

  it("xyloChord spreads the plates like a gentle arpeggio, each quieter than a solo note", () => {
    const at = made.gains.length;
    const before = made.osc;
    audio.xyloChord([523.25, 659.25, 783.99], 1.2);
    expect(made.osc - before).toBe(9);
    const fundamentals = [made.gains[at]!, made.gains[at + 3]!, made.gains[at + 6]!];
    const starts = fundamentals.map((g) => g.gain.calls[0]![2] as number);
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(0.04);
    expect(starts[1]! - starts[0]!).toBeLessThanOrEqual(0.06);
    expect(starts[2]! - starts[1]!).toBeCloseTo(starts[1]! - starts[0]!, 5);
    for (const g of fundamentals) expect(peak(g)).toBeLessThan(0.18);
    audio.xyloChord([]);
    expect(made.osc - before).toBe(9);
  });

  it("a sleeping context or the grown-ups' mute keeps the xylophone silent, without throwing", () => {
    const before = made.osc;
    FakeContext.last!.state = "suspended";
    expect(() => {
      audio.xyloNote(523.25);
      audio.xyloChord([523.25, 659.25]);
    }).not.toThrow();
    expect(made.osc).toBe(before);
    FakeContext.last!.state = "running";
    audio.setEnabled(false);
    audio.xyloNote(523.25);
    audio.xyloChord([523.25]);
    expect(made.osc).toBe(before);
    audio.setEnabled(true);
    audio.xyloNote(523.25);
    expect(made.osc).toBeGreaterThan(before);
  });
});

describe("recorded object sounds (sfx)", () => {
  it("names files under public/audio/sfx/<id>.mp3", () => {
    expect(fileUrl("sfx", "frog")).toMatch(/audio\/sfx\/frog\.mp3$/);
  });

  it("knows a shipped recording and falls back to synth when there is none", () => {
    expect(audio.hasSfx("frog")).toBe(true);
    expect(audio.hasSfx("plane")).toBe(true);
    expect(audio.hasSfx("no-such-object")).toBe(false);
    const before = made.osc;
    audio.playObject("no-such-object", "meow", "toy");
    expect(made.osc).toBeGreaterThan(before);
  });

  it("playObject still accepts the old arguments and can report when a synth fallback ends", () => {
    vi.useFakeTimers();
    let done = false;
    audio.playObject("no-such-object", "meow", "toy", () => {
      done = true;
    });
    vi.advanceTimersByTime(500);
    expect(done).toBe(false);
    vi.advanceTimersByTime(700);
    expect(done).toBe(true);
    vi.useRealTimers();
  });

  it("playObject calls back at once when sounds are off", () => {
    audio.setEnabled(false);
    let done = false;
    audio.playObject("frog", "meow", "toy", () => {
      done = true;
    });
    expect(done).toBe(true);
    audio.setEnabled(true);
  });

  it("the music still ducks under a toy that has no recording", () => {
    const musicOut = made.gains[1]!;
    musicOut.gain.calls = [];
    audio.playObject("no-such-object", "whoosh", "toy");
    const targets = musicOut.gain.calls.filter((c) => c[0] === "target").map((c) => c[1]);
    expect(targets[0]).toBe(DUCK_FX);
    expect(targets.at(-1)).toBe(1);
  });
});

/**
 * Дорожка вне WebAudio (нет маршрутизации): её громкость приглушается и
 * возвращается по таймеру. Новый duck отменяет старый таймер, а маршрутизированная
 * дорожка (громкость в WebAudio) не трогается вовсе.
 */
class FakeAudio {
  static all: FakeAudio[] = [];
  volume = 1;
  loop = false;
  paused = true;
  constructor(public src: string) {
    FakeAudio.all.push(this);
  }
  setAttribute(): void {}
  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
  pause(): void {
    this.paused = true;
  }
  addEventListener(): void {}
}

const TRACK_VOLUME = 0.22;
const musicTrack = (): FakeAudio => FakeAudio.all.find((a) => a.src.includes("audio/music"))!;

describe("duck: таймер громкости дорожки вне WebAudio", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("window", {
      AudioContext: FakeContext,
      location: { search: "", hash: "" },
      setInterval: () => 0,
      setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
      clearTimeout: (id: number) => clearTimeout(id),
    });
    vi.stubGlobal("document", { hidden: false });
    vi.stubGlobal("Audio", FakeAudio);
    // Записанная музыка есть (m03), контекст уже бежит: дорожка создаётся, но не маршрутизируется.
    audio.setTheme("teni");
    audio.unlock();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("более поздний долгий duck отменяет ранний короткий таймер", () => {
    const t = musicTrack();
    expect(t.volume).toBeCloseTo(TRACK_VOLUME);
    audio.play("meow", "toy"); // duck на 1.1 с
    expect(t.volume).toBeCloseTo(TRACK_VOLUME * DUCK_FX);
    vi.advanceTimersByTime(500);
    audio.play("woof", "toy"); // новый duck на 1.1 с от текущего момента
    vi.advanceTimersByTime(700); // 1200 мс: первый таймер (1100 мс) уже сгорел бы
    expect(t.volume).toBeLessThan(TRACK_VOLUME * 0.9); // всё ещё приглушена
    vi.advanceTimersByTime(500); // 1700 мс: второй таймер (500 + 1100) сгорел
    expect(t.volume).toBeCloseTo(TRACK_VOLUME);
  });

  it("маршрутизированная дорожка не трогается ни таймером, ни новым duck", () => {
    const t = musicTrack();
    audio.play("frog", "toy"); // duck: громкость вниз, таймер восстановления висит
    expect(t.volume).toBeCloseTo(TRACK_VOLUME * DUCK_FX);
    // WebAudio забирает дорожку себе: её громкость живёт в gain, элемент держит 1.
    FakeContext.last!.createMediaElementSource = () => new FakeNode();
    audio.unlock(); // syncMusic → routeTrack
    expect(t.volume).toBe(1);
    vi.advanceTimersByTime(1200); // старый таймер сгорает — громкость не трогает
    expect(t.volume).toBe(1);
    audio.play("meow", "toy"); // duck при маршрутизированной дорожке
    expect(t.volume).toBe(1);
    vi.advanceTimersByTime(1500);
    expect(t.volume).toBe(1);
  });
});

/**
 * v17: stop/mute must cancel everything that was still waiting — a queued
 * «after» line, the delayed «v05» cheer after a miss, and the 120 ms
 * disconnect of a replaced channel gain. A stale timer must never fire on a
 * graph that was already torn down, and a muted kitchen stays silent.
 */
class VoiceAudio {
  static all: VoiceAudio[] = [];
  volume = 1;
  paused = true;
  handlers: Record<string, (() => void)[]> = {};
  constructor(public src: string) {
    VoiceAudio.all.push(this);
  }
  setAttribute(): void {}
  play(): Promise<void> {
    this.paused = false;
    return Promise.resolve();
  }
  pause(): void {
    this.paused = true;
  }
  addEventListener(type: string, fn: () => void): void {
    (this.handlers[type] ??= []).push(fn);
  }
  fire(type: string): void {
    for (const fn of this.handlers[type] ?? []) fn();
  }
}
const voiceLines = (): VoiceAudio[] => VoiceAudio.all.filter((a) => a.src.includes("audio/voice"));
let missClock = 0;

describe("stop/mute cancels waiting voices and disconnects (v17)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Each test gets its own «day» so the 15 s miss-cheer gate never blocks it.
    vi.setSystemTime(new Date(2030, 0, 1, 0, missClock++ * 5, 0));
    vi.stubGlobal("window", {
      AudioContext: FakeContext,
      location: { search: "", hash: "" },
      setInterval: () => 0,
      setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms),
      clearTimeout: (id: number) => clearTimeout(id),
    });
    vi.stubGlobal("document", { hidden: false });
    vi.stubGlobal("Audio", VoiceAudio);
    // No fetch: say() takes the media-element path straight away (no WebAudio buffer wait).
    vi.stubGlobal("fetch", undefined);
    audio.setEnabled(true);
    audio.setTheme("teni");
    audio.unlock();
    VoiceAudio.all.length = 0;
  });
  afterEach(() => {
    audio.setEnabled(true);
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("a queued «after» line never plays after mute, and a fresh line still does", () => {
    expect(audio.hasVoice("v03")).toBe(true);
    expect(audio.hasVoice("v04")).toBe(true);
    audio.say("v03");
    expect(voiceLines()).toHaveLength(1);
    audio.say("v04", { after: true }); // waits for v03
    expect(voiceLines()).toHaveLength(1);
    audio.setEnabled(false); // stopVoice drops the queue
    audio.setEnabled(true);
    voiceLines()[0]!.fire("ended"); // the old line ends: nothing queued may start
    expect(voiceLines().map((a) => a.src)).toEqual([expect.stringContaining("v03")]);
    audio.say("v06");
    expect(voiceLines()).toHaveLength(2);
  });

  it("mute silences voice lines too (lullaby semantics intact)", () => {
    audio.setEnabled(false);
    audio.say("v03");
    expect(voiceLines()).toHaveLength(0);
    const before = made.osc;
    audio.play("meow", "toy");
    expect(made.osc).toBe(before);
    audio.setEnabled(true);
    audio.say("v03");
    expect(voiceLines()).toHaveLength(1);
  });

  it("the delayed «v05» cheer is cancelled by a mute inside its 300 ms wait", () => {
    audio.play("miss");
    audio.play("miss");
    audio.play("miss"); // third miss arms the cheer
    expect(voiceLines()).toHaveLength(0);
    audio.setEnabled(false);
    audio.setEnabled(true); // back on before the timer would fire
    vi.advanceTimersByTime(300);
    expect(voiceLines()).toHaveLength(0);
  });

  it("the «v05» cheer stays silent while the tab is hidden", () => {
    audio.play("miss");
    audio.play("miss");
    audio.play("miss");
    vi.stubGlobal("document", { hidden: true });
    vi.advanceTimersByTime(300);
    expect(voiceLines()).toHaveLength(0);
  });

  it("mute cancels the pending 120 ms disconnect of a replaced channel", () => {
    const at = made.gains.length;
    audio.play("meow", "toy");
    const prev = made.gains[at]!; // the channel gain is the first one play creates
    audio.play("woof", "toy"); // replaces the channel: prev fades, disconnect in 120 ms
    const disconnect = vi.spyOn(prev, "disconnect");
    audio.setEnabled(false);
    vi.advanceTimersByTime(120);
    expect(disconnect).not.toHaveBeenCalled();
  });

  it("without mute the replaced channel still disconnects after 120 ms", () => {
    const at = made.gains.length;
    audio.play("meow", "toy");
    const prev = made.gains[at]!;
    audio.play("woof", "toy");
    const disconnect = vi.spyOn(prev, "disconnect");
    vi.advanceTimersByTime(120);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("leave() stops the voice so the next screen stays quiet", () => {
    audio.say("v03");
    expect(voiceLines()).toHaveLength(1);
    audio.leave();
    expect(voiceLines()[0]!.paused).toBe(true);
    audio.say("v04", { after: true });
    expect(voiceLines()).toHaveLength(2);
  });

  it("leave() отключает канал игрушки, чтобы звук не доиграл на следующем экране", () => {
    const at = made.gains.length;
    audio.play("meow", "toy");
    const channel = made.gains[at]!;
    const disconnect = vi.spyOn(channel, "disconnect");
    audio.leave();
    expect(disconnect).toHaveBeenCalled();
  });
});
