/**
 * «Размер и форма»: разбиение на чанки. index.ts (меню) не тянет рендереры и
 * gameplay CSS; play-pick и play-drag каждый тянет общий play-common и thumbs,
 * но не друг друга. Проверяем статический граф импортов (node, реальные таймеры).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ req: [] as string[] }));

const LAZY: [string, string][] = [
  ["./play-drag", "play-drag"],
  ["./play-pick", "play-pick"],
  ["./thumbs", "thumbs"],
  ["./play-common", "play-common"],
  ["./play.css?inline", "css"],
];

beforeEach(() => {
  vi.resetModules();
  h.req.length = 0;
  for (const [path, name] of LAZY) {
    vi.doMock(path, async (importOriginal) => {
      h.req.push(name);
      return importOriginal();
    });
  }
});

describe("formy: статический граф чанков", () => {
  it("index.ts не тянет ни рендереры, ни thumbs, ни play-common, ни play.css", async () => {
    await import("./index");
    expect(h.req).toEqual([]);
  });

  it("play-pick тянет play-common и thumbs, но не play-drag", async () => {
    await import("./play-pick");
    expect(h.req).toContain("play-pick");
    expect(h.req).toContain("play-common");
    expect(h.req).toContain("thumbs");
    expect(h.req).not.toContain("play-drag");
  });

  it("play-drag тянет play-common и thumbs, но не play-pick", async () => {
    await import("./play-drag");
    expect(h.req).toContain("play-drag");
    expect(h.req).toContain("play-common");
    expect(h.req).toContain("thumbs");
    expect(h.req).not.toContain("play-pick");
  });

  it("thumbs не тянет рендереры и play-common", async () => {
    await import("./thumbs");
    expect(h.req).toContain("thumbs");
    expect(h.req).not.toContain("play-drag");
    expect(h.req).not.toContain("play-pick");
    expect(h.req).not.toContain("play-common");
    expect(h.req).not.toContain("css");
  });
});
