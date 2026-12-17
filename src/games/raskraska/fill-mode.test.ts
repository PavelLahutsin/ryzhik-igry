/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ColoringBook } from "./engine";
import { pointerAction } from "./fill-mode";
import { DEFAULT_SETTINGS, store } from "./storage";

describe("fill-only gestures", () => {
  it("fills a region on a tap and does not draw a brush stroke on a drag", () => {
    expect(pointerAction({ fillOnly: true, tool: "marker", dragged: false, pinched: false })).toBe("fill");
    expect(pointerAction({ fillOnly: true, tool: "pencil", dragged: true, pinched: false })).toBe("ignore");
    expect(pointerAction({ fillOnly: true, tool: "crayon", dragged: true, pinched: false })).toBe("ignore");
    expect(pointerAction({ fillOnly: true, tool: "eraser", dragged: false, pinched: false })).toBe("fill");
    expect(pointerAction({ fillOnly: true, tool: "fill", dragged: false, pinched: false })).toBe("fill");
    expect(pointerAction({ fillOnly: true, tool: "fill", dragged: true, pinched: false })).toBe("ignore");
  });

  it("ignores a pinch in fill-only mode", () => {
    expect(pointerAction({ fillOnly: true, tool: "fill", dragged: false, pinched: true })).toBe("ignore");
    expect(pointerAction({ fillOnly: true, tool: "marker", dragged: true, pinched: true })).toBe("ignore");
  });

  it("keeps brushes when fill-only is off (the default)", () => {
    expect(DEFAULT_SETTINGS.fillOnly).toBe(false);
    expect(pointerAction({ fillOnly: false, tool: "marker", dragged: true, pinched: false })).toBe("stroke");
    expect(pointerAction({ fillOnly: false, tool: "pencil", dragged: false, pinched: false })).toBe("stroke");
    expect(pointerAction({ fillOnly: false, tool: "eraser", dragged: true, pinched: false })).toBe("stroke");
    expect(pointerAction({ fillOnly: false, tool: "fill", dragged: false, pinched: false })).toBe("fill");
    expect(pointerAction({ fillOnly: false, tool: "fill", dragged: true, pinched: false })).toBe("ignore");
    expect(pointerAction({ fillOnly: false, tool: "marker", dragged: false, pinched: true })).toBe("ignore");
  });
});

describe("fill-only is remembered", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("defaults to brushes when nothing is saved", async () => {
    expect((await store.settings()).fillOnly).toBe(false);
  });

  it("writes the parent choice to localStorage and reads it back", async () => {
    const saved = await store.saveSettings({ fillOnly: true });
    expect(saved.fillOnly).toBe(true);
    const raw = localStorage.getItem("ryzhik:settings");
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!).fillOnly).toBe(true);
    expect((await store.settings()).fillOnly).toBe(true);

    await store.saveSettings({ fillOnly: false });
    expect(JSON.parse(localStorage.getItem("ryzhik:settings")!).fillOnly).toBe(false);
    expect((await store.settings()).fillOnly).toBe(false);
  });
});

describe("ColoringBook fill-only lock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  function makeBook(): ColoringBook {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe(): void {}
        disconnect(): void {}
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as CanvasRenderingContext2D);
    const canvas = document.createElement("canvas");
    const stage = document.createElement("div");
    const frame = document.createElement("div");
    frame.append(stage);
    document.body.append(frame);
    return new ColoringBook(canvas, stage);
  }

  it("forces the bucket and refuses brushes while fill-only is on", () => {
    const book = makeBook();
    try {
      book.setTool("marker");
      expect(book.activeTool).toBe("marker");
      book.setFillOnly(true);
      expect(book.activeTool).toBe("fill");
      book.setTool("crayon");
      book.setTool("eraser");
      book.setTool("pencil");
      expect(book.activeTool).toBe("fill");
      book.setTool("fill");
      expect(book.activeTool).toBe("fill");
      book.setFillOnly(false);
      book.setTool("pencil");
      expect(book.activeTool).toBe("pencil");
    } finally {
      book.dispose();
    }
  });
});
