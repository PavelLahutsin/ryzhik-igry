/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "./storage";
import type { SoundEvent } from "./sound";

type Sound = (typeof import("./sound"))["sound"];

const ALL_EVENTS: SoundEvent[] = [
  "tap", "fill", "stroke", "miss", "tool", "magnet", "undo",
  "clear", "done", "star", "color", "album", "sticker", "locked",
];
/** Mirrors VOICE_GAIN in sound.ts: phrase sources are recognised by it. */
const VOICE_GAIN = 0.85;

class FakeParam {
  setValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
}

class FakeGain {
  gain = new FakeParam();
  connect = vi.fn();
  disconnect = vi.fn();
}

class FakeSource {
  buffer: unknown = null;
  onended: (() => void) | null = null;
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn(() => {
    this.onended?.();
  });
}

class FakeOscillator {
  type = "sine";
  frequency = new FakeParam();
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
  onended: (() => void) | null = null;
}

const instances: FakeAudioContext[] = [];

class FakeAudioContext {
  state = "running";
  currentTime = 0;
  sampleRate = 44100;
  destination = {};
  sources: FakeSource[] = [];
  gains: FakeGain[] = [];
  createBuffer = vi.fn((_channels: number, length: number, rate: number) => ({
    sampleRate: rate,
    length,
    getChannelData: () => new Float32Array(length),
  }));
  createBufferSource = vi.fn(() => {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  });
  createGain = vi.fn(() => {
    const gain = new FakeGain();
    this.gains.push(gain);
    return gain;
  });
  createOscillator = vi.fn(() => new FakeOscillator());
  decodeAudioData = vi.fn(async () => ({ duration: 1 }));
  resume = vi.fn(async () => {});
  suspend = vi.fn(async () => {});

  constructor() {
    instances.push(this);
  }
}

function started(audio: FakeAudioContext): number {
  return audio.sources.filter((source) => source.start.mock.calls.length > 0).length;
}

function gainOf(audio: FakeAudioContext, source: FakeSource): FakeGain | undefined {
  const target = source.connect.mock.calls[0]?.[0];
  return audio.gains.find((gain) => gain === target);
}

function phraseSources(audio: FakeAudioContext): FakeSource[] {
  return audio.sources.filter((source) =>
    source.start.mock.calls.length > 0
    && gainOf(audio, source)?.gain.setValueAtTime.mock.calls.some((call) => call[0] === VOICE_GAIN));
}

function lastPhrase(audio: FakeAudioContext): FakeSource {
  const phrases = phraseSources(audio);
  return phrases[phrases.length - 1];
}

async function importSound(): Promise<Sound> {
  return (await import("./sound")).sound;
}

/** Unlocks and waits until a probe effect actually starts, then settles. */
async function ready(sound: Sound): Promise<FakeAudioContext> {
  sound.unlock();
  const audio = instances[0];
  await vi.waitFor(() => {
    const before = started(audio);
    sound.play("fill");
    expect(started(audio)).toBeGreaterThan(before);
  });
  await new Promise((resolve) => setTimeout(resolve, 0));
  return audio;
}

beforeEach(() => {
  vi.resetModules();
  instances.length = 0;
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
  // Keep occasional phrases quiet unless a test opts in.
  vi.spyOn(Math, "random").mockReturnValue(0.99);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("without an AudioContext", () => {
  it("every method is a safe no-op", async () => {
    vi.stubGlobal("AudioContext", undefined);
    vi.stubGlobal("webkitAudioContext", undefined);
    const sound = await importSound();
    expect(() => {
      sound.unlock();
      for (const event of ALL_EVENTS) sound.play(event);
      sound.praise();
      sound.noteFill();
      sound.noteUndo();
      sound.noteColor();
      sound.enterColoring(false);
      sound.enterColoring(true);
      sound.goodbye();
      sound.silence(true);
      sound.silence(false);
      sound.stop();
      sound.configure({ ...DEFAULT_SETTINGS });
    }).not.toThrow();
    expect(sound.context()).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(sound.context()).toBeNull();
  });
});

describe("mute flags", () => {
  it("sounds: false suppresses every effect, sounds: true restores them", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    const before = started(audio);
    sound.configure({ ...DEFAULT_SETTINGS, sounds: false });
    for (const event of ALL_EVENTS) sound.play(event);
    expect(started(audio)).toBe(before);
    sound.configure({ ...DEFAULT_SETTINGS, sounds: true });
    sound.play("fill");
    expect(started(audio)).toBe(before + 1);
  });

  it("voice: false suppresses phrases and stops the one already speaking", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    sound.praise();
    const speaking = lastPhrase(audio);
    sound.configure({ ...DEFAULT_SETTINGS, voice: false });
    expect(speaking.stop).toHaveBeenCalled();
    expect(speaking.disconnect).toHaveBeenCalled();
    const before = phraseSources(audio).length;
    sound.praise();
    sound.noteFill();
    sound.noteUndo();
    sound.enterColoring(false);
    expect(phraseSources(audio)).toHaveLength(before);
  });

  it("silence blocks effects and phrases until released", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    sound.silence(true);
    const before = started(audio);
    sound.play("fill");
    sound.play("tap");
    sound.praise();
    expect(started(audio)).toBe(before);
    sound.silence(false);
    sound.play("fill");
    expect(started(audio)).toBe(before + 1);
  });
});

describe("interrupted phrases", () => {
  it("a new praise disconnects the old source and gain and cancels its then", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    sound.praise();
    const first = lastPhrase(audio);
    const firstGain = gainOf(audio, first)!;
    sound.praise();
    expect(first.stop).toHaveBeenCalled();
    expect(first.disconnect).toHaveBeenCalled();
    expect(firstGain.disconnect).toHaveBeenCalled();
    // The cancelled `then` would have spoken phrase 6 as a third source.
    expect(phraseSources(audio)).toHaveLength(2);
    sound.silence(true);
    const second = lastPhrase(audio);
    expect(second.stop).toHaveBeenCalled();
    expect(second.disconnect).toHaveBeenCalled();
    expect(phraseSources(audio)).toHaveLength(2);
  });

  it("goodbye interrupts the current phrase and cleans it up", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    sound.praise();
    const first = lastPhrase(audio);
    sound.noteFill();
    sound.goodbye();
    expect(first.stop).toHaveBeenCalled();
    expect(first.disconnect).toHaveBeenCalled();
    expect(gainOf(audio, first)!.disconnect).toHaveBeenCalled();
    expect(phraseSources(audio)).toHaveLength(2);
  });
});

describe("occasional phrase cooldown", () => {
  it("noteFill and noteUndo share a 20s gap", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    vi.spyOn(Math, "random").mockReturnValue(0);
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    vi.advanceTimersByTime(25_000);
    sound.noteFill();
    expect(phraseSources(audio)).toHaveLength(1);
    sound.noteFill();
    expect(phraseSources(audio)).toHaveLength(1);
    sound.stop();
    vi.advanceTimersByTime(5_000);
    sound.noteUndo();
    expect(phraseSources(audio)).toHaveLength(1);
    vi.advanceTimersByTime(15_001);
    sound.noteUndo();
    expect(phraseSources(audio)).toHaveLength(2);
  });
});

describe("silenced mode and deferred clips", () => {
  it("blocks clip playback that finishes decoding after silence began", async () => {
    let openGate!: () => void;
    const gate = new Promise<void>((resolve) => {
      openGate = resolve;
    });
    vi.stubGlobal("fetch", vi.fn(async () => {
      await gate;
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
    }));
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    sound.unlock();
    const audio = instances[0];
    sound.play("fill");
    sound.silence(true);
    openGate();
    await vi.waitFor(() => expect(audio.decodeAudioData).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    // Only the silent unlock buffer ever started.
    expect(started(audio)).toBe(1);
    expect(phraseSources(audio)).toHaveLength(0);
  });
});

describe("unlock", () => {
  it("disconnects the silent buffer source on ended and resumes a suspended context", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    sound.unlock();
    const audio = instances[0];
    const silent = audio.sources[0];
    expect(silent.connect).toHaveBeenCalledWith(audio.destination);
    expect(silent.start).toHaveBeenCalled();
    expect(silent.disconnect).not.toHaveBeenCalled();
    silent.stop();
    expect(silent.disconnect).toHaveBeenCalled();
    audio.state = "suspended";
    sound.unlock();
    expect(audio.resume).toHaveBeenCalled();
  });
});

describe("lifecycle listeners", () => {
  it("does not listen at import, and drops visibilitychange after unbind", async () => {
    const added: string[] = [];
    const removed: string[] = [];
    const rawAdd = document.addEventListener.bind(document);
    const rawRemove = document.removeEventListener.bind(document);
    document.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) => {
      added.push(type);
      return rawAdd(type, listener, options);
    }) as typeof document.addEventListener;
    document.removeEventListener = ((type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) => {
      removed.push(type);
      return rawRemove(type, listener, options);
    }) as typeof document.removeEventListener;
    try {
      const mod = await import("./sound");
      expect(added).not.toContain("visibilitychange");
      mod.bindSoundLifecycle();
      expect(added).toContain("visibilitychange");
      mod.unbindSoundLifecycle();
      expect(removed).toContain("visibilitychange");
    } finally {
      document.addEventListener = rawAdd;
      document.removeEventListener = rawRemove;
    }
  });
});

describe("enterColoring", () => {
  it("greets once per session", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const sound = await importSound();
    const audio = await ready(sound);
    sound.enterColoring(false);
    expect(phraseSources(audio)).toHaveLength(1);
    sound.stop();
    sound.enterColoring(false);
    expect(phraseSources(audio)).toHaveLength(1);
  });
});
