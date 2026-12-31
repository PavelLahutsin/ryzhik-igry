/** @vitest-environment jsdom */
import { afterEach, expect, it, vi } from "vitest";

class FakeParam {
  value = 1;
  setValueAtTime(): void {}
  exponentialRampToValueAtTime(): void {}
  setTargetAtTime(): void {}
  cancelScheduledValues(): void {}
}
class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  threshold = new FakeParam();
  ratio = new FakeParam();
  Q = new FakeParam();
  type = "";
  connect<T>(n: T): T {
    return n;
  }
  disconnect(): void {}
  start(): void {}
  stop(): void {}
}
class FakeContext {
  static last: FakeContext | null = null;
  state: "running" | "suspended" = "suspended";
  currentTime = 1;
  sampleRate = 8000;
  destination = new FakeNode();
  suspends = 0;
  resumes = 0;
  constructor() {
    FakeContext.last = this;
  }
  resume(): Promise<void> {
    this.resumes++;
    this.state = "running";
    return Promise.resolve();
  }
  suspend(): Promise<void> {
    this.suspends++;
    this.state = "suspended";
    return Promise.resolve();
  }
  createDynamicsCompressor(): FakeNode {
    return new FakeNode();
  }
  createGain(): FakeNode {
    return new FakeNode();
  }
  createOscillator(): FakeNode {
    return new FakeNode();
  }
  createBiquadFilter(): FakeNode {
    return new FakeNode();
  }
  createBufferSource(): FakeNode {
    return new FakeNode();
  }
  createBuffer(_c: number, n: number): { getChannelData: () => Float32Array } {
    return { getChannelData: () => new Float32Array(n) };
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("в фоне звук замолкает, после возвращения снова можно играть", async () => {
  vi.stubGlobal("AudioContext", FakeContext);
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  HTMLMediaElement.prototype.pause = () => {};
  const { audio } = await import("./audio");
  audio.unlock();
  await Promise.resolve();
  const ctx = FakeContext.last!;
  expect(ctx.state).toBe("running");

  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  await Promise.resolve();
  expect(ctx.suspends).toBe(1);
  expect(ctx.state).toBe("suspended");
  audio.xyloNote(523.25);
  audio.play("tap");
  expect(ctx.state).toBe("suspended");

  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  await Promise.resolve();
  expect(ctx.resumes).toBeGreaterThan(0);
  expect(ctx.state).toBe("running");
  hidden.mockRestore();
});
