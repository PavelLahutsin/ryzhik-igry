/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { pausePrefetch, prefetchAllowed, schedulePrefetch } from "./prefetch";

afterEach(() => {
  pausePrefetch();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("prefetchAllowed", () => {
  it("разрешает догрузку без сведений о сети и на 4g", () => {
    expect(prefetchAllowed(null)).toBe(true);
    expect(prefetchAllowed({ effectiveType: "4g" })).toBe(true);
  });

  it("не качает игры при saveData и на медленной сети", () => {
    expect(prefetchAllowed({ saveData: true, effectiveType: "4g" })).toBe(false);
    for (const effectiveType of ["slow-2g", "2g", "3g"]) {
      expect(prefetchAllowed({ effectiveType }), effectiveType).toBe(false);
    }
  });
});

describe("schedulePrefetch", () => {
  it("на медленной сети не просит worker качать игры", () => {
    vi.useFakeTimers();
    const postMessage = vi.fn();
    vi.stubGlobal("navigator", { serviceWorker: { controller: { postMessage } }, connection: { effectiveType: "3g" } });
    schedulePrefetch({ effectiveType: "2g" });
    vi.advanceTimersByTime(5000);
    expect(postMessage.mock.calls.some(([message]) => (message as { type: string }).type === "warm")).toBe(false);
  });

  it("после простоя просит worker качать, уже открытые игры можно передать следом", async () => {
    vi.useFakeTimers();
    const postMessage = vi.fn();
    vi.stubGlobal("navigator", { serviceWorker: { controller: { postMessage } } });
    schedulePrefetch({ effectiveType: "4g" });
    expect(postMessage.mock.calls.some(([message]) => (message as { type: string }).type === "warm")).toBe(false);
    await vi.advanceTimersByTimeAsync(1200);
    await Promise.resolve();
    await Promise.resolve();
    expect(postMessage).toHaveBeenCalledWith({ type: "warm", opened: expect.any(Array) });
  });
});
