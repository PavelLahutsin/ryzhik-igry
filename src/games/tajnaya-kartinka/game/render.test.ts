/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Game } from "./engine";

/** A canvas context that only records fill colours; every method is a no-op. */
function recordingCtx(): { ctx: CanvasRenderingContext2D; fills: string[] } {
  const fills: string[] = [];
  const store: Record<string | symbol, unknown> = {};
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get(_t, prop) {
      if (prop in store) return store[prop];
      return () => undefined;
    },
    set(_t, prop, value) {
      if (prop === "fillStyle") fills.push(String(value));
      store[prop] = value;
      return true;
    },
  });
  return { ctx, fills };
}

const picture = { naturalWidth: 120, naturalHeight: 90 } as HTMLImageElement;

async function freshRender(): Promise<{ drawGame: typeof import("./render").drawGame; makeGame: () => Game }> {
  vi.resetModules();
  const { drawGame } = await import("./render");
  const { Game } = await import("./engine");
  return { drawGame, makeGame: () => new Game({ enemies: 1, winPercent: 0.7 }) };
}

afterEach(() => {
  delete document.documentElement.dataset.motion;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("calmMotion", () => {
  it("кеширует MediaQueryList: matchMedia вызывается один раз, а не каждый кадр", async () => {
    const mm = vi.fn(() => ({ matches: false }));
    vi.stubGlobal("matchMedia", mm);
    const { drawGame, makeGame } = await freshRender();
    const game = makeGame();
    const { ctx } = recordingCtx();
    for (let i = 0; i < 6; i++) drawGame(ctx, game, null, 16, i * 100);
    expect(mm).toHaveBeenCalledTimes(1);
    expect(mm).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
  });

  it("кешированный запрос остаётся живым: matches=true сразу успокаивает победные искры", async () => {
    const query = { matches: false };
    const mm = vi.fn(() => query);
    vi.stubGlobal("matchMedia", mm);
    const { drawGame, makeGame } = await freshRender();
    const game = makeGame();
    game.won = true;
    const { ctx, fills } = recordingCtx();
    drawGame(ctx, game, picture, 16, 1000);
    // Живой показ картинки рисует искры (цвет #fff6c8).
    expect(fills).toContain("#fff6c8");
    fills.length = 0;
    query.matches = true;
    drawGame(ctx, game, picture, 16, 1100);
    expect(fills).not.toContain("#fff6c8");
    expect(mm).toHaveBeenCalledTimes(1);
  });

  it("data-motion=reduced важнее системного запроса и не трогает matchMedia", async () => {
    const mm = vi.fn(() => ({ matches: false }));
    vi.stubGlobal("matchMedia", mm);
    document.documentElement.dataset.motion = "reduced";
    const { drawGame, makeGame } = await freshRender();
    const game = makeGame();
    game.won = true;
    const { ctx, fills } = recordingCtx();
    drawGame(ctx, game, picture, 16, 1000);
    expect(fills).not.toContain("#fff6c8");
    expect(mm).not.toHaveBeenCalled();
    delete document.documentElement.dataset.motion;
    drawGame(ctx, game, picture, 16, 1100);
    expect(mm).toHaveBeenCalledTimes(1);
    expect(fills).toContain("#fff6c8");
  });
});
