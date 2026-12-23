/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ColoringBook, type Tool } from "./engine";

/**
 * A real-pixel Canvas 2D stand-in: every layer keeps a Uint8ClampedArray, so
 * fills, strokes, clipping and undo are verified against actual pixels.
 */
type Pixels = { width: number; height: number; data: Uint8ClampedArray };
type Rgba = [number, number, number, number];

const imageRegistry = new Map<string, Pixels>();
const buffers = new WeakMap<HTMLCanvasElement, Uint8ClampedArray>();
const contexts = new WeakMap<HTMLCanvasElement, FakeCtx>();

function bufferOf(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const size = canvas.width * canvas.height * 4;
  let buffer = buffers.get(canvas);
  if (!buffer || buffer.length !== size) {
    buffer = new Uint8ClampedArray(size);
    buffers.set(canvas, buffer);
  }
  return buffer;
}

function parseColor(style: string): Rgba {
  if (style.startsWith("#")) {
    const n = Number.parseInt(style.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const match = /rgba?\(([^)]+)\)/.exec(style);
  if (!match) return [0, 0, 0, 1];
  const parts = match[1].split(",").map((part) => Number.parseFloat(part.trim()));
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, parts[3] ?? 1];
}

class FakeGradient {
  private stops: Array<{ at: number; rgba: Rgba }> = [];

  constructor(
    _x0: number,
    _y0: number,
    private r0: number,
    private x1: number,
    private y1: number,
    private r1: number,
  ) {}

  addColorStop(at: number, color: string): void {
    this.stops.push({ at, rgba: parseColor(color) });
    this.stops.sort((a, b) => a.at - b.at);
  }

  at(px: number, py: number): Rgba {
    if (this.stops.length === 0) return [0, 0, 0, 0];
    const d = Math.hypot(px - this.x1, py - this.y1);
    const t = this.r1 > this.r0
      ? Math.min(1, Math.max(0, (d - this.r0) / (this.r1 - this.r0)))
      : d <= this.r0 ? 0 : 1;
    if (t <= this.stops[0].at) return this.stops[0].rgba;
    for (let i = 1; i < this.stops.length; i++) {
      const a = this.stops[i - 1];
      const b = this.stops[i];
      if (t <= b.at) {
        const k = (t - a.at) / (b.at - a.at || 1);
        return a.rgba.map((v, c) => v + (b.rgba[c] - v) * k) as Rgba;
      }
    }
    return this.stops[this.stops.length - 1].rgba;
  }
}

class FakePattern {
  constructor(private source: HTMLCanvasElement) {}

  at(px: number, py: number): Rgba {
    const w = this.source.width;
    const h = this.source.height;
    const data = bufferOf(this.source);
    const x = ((Math.floor(px) % w) + w) % w;
    const y = ((Math.floor(py) % h) + h) % h;
    const i = (y * w + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3] / 255];
  }
}

class FakeCtx {
  globalAlpha = 1;
  globalCompositeOperation = "source-over";
  fillStyle: string | FakeGradient | FakePattern = "#000000";
  imageSmoothingEnabled = true;
  imageSmoothingQuality = "low";
  private circle: { x: number; y: number; r: number } | null = null;

  constructor(private canvas: HTMLCanvasElement) {}

  private get w(): number {
    return this.canvas.width;
  }

  private get h(): number {
    return this.canvas.height;
  }

  setTransform(): void {}

  beginPath(): void {
    this.circle = null;
  }

  arc(x: number, y: number, r: number): void {
    this.circle = { x, y, r };
  }

  fill(): void {
    const circle = this.circle;
    if (!circle) return;
    this.paintArea(
      Math.floor(circle.x - circle.r),
      Math.floor(circle.y - circle.r),
      Math.ceil(circle.x + circle.r),
      Math.ceil(circle.y + circle.r),
      (px, py) => Math.hypot(px + 0.5 - circle.x, py + 0.5 - circle.y) <= circle.r,
    );
  }

  fillRect(x: number, y: number, w: number, h: number): void {
    this.paintArea(Math.floor(x), Math.floor(y), Math.ceil(x + w), Math.ceil(y + h));
  }

  clearRect(x: number, y: number, w: number, h: number): void {
    const data = bufferOf(this.canvas);
    for (let py = Math.max(0, Math.floor(y)); py < Math.min(this.h, Math.ceil(y + h)); py++) {
      for (let px = Math.max(0, Math.floor(x)); px < Math.min(this.w, Math.ceil(x + w)); px++) {
        const i = (py * this.w + px) * 4;
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      }
    }
  }

  createImageData(w: number, h: number): ImageData {
    return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4), colorSpace: "srgb" } as ImageData;
  }

  getImageData(sx: number, sy: number, sw: number, sh: number): ImageData {
    const out = new Uint8ClampedArray(sw * sh * 4);
    const data = bufferOf(this.canvas);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const px = sx + x;
        const py = sy + y;
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
        const from = (py * this.w + px) * 4;
        const to = (y * sw + x) * 4;
        out[to] = data[from];
        out[to + 1] = data[from + 1];
        out[to + 2] = data[from + 2];
        out[to + 3] = data[from + 3];
      }
    }
    return { width: sw, height: sh, data: out, colorSpace: "srgb" } as ImageData;
  }

  putImageData(image: ImageData, dx: number, dy: number): void {
    const data = bufferOf(this.canvas);
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const px = dx + x;
        const py = dy + y;
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
        const from = (y * image.width + x) * 4;
        const to = (py * this.w + px) * 4;
        data[to] = image.data[from];
        data[to + 1] = image.data[from + 1];
        data[to + 2] = image.data[from + 2];
        data[to + 3] = image.data[from + 3];
      }
    }
  }

  drawImage(src: CanvasImageSource, dx: number, dy: number, dw?: number, dh?: number): void {
    const pixels = sourcePixels(src);
    if (!pixels || !pixels.width || !pixels.height) return;
    const sw = pixels.width;
    const sh = pixels.height;
    const W = dw ?? sw;
    const H = dh ?? sh;
    if (W <= 0 || H <= 0) return;
    const data = bufferOf(this.canvas);
    for (let py = Math.max(0, Math.floor(dy)); py < Math.min(this.h, Math.ceil(dy + H)); py++) {
      const sy = Math.min(sh - 1, Math.max(0, Math.floor(((py + 0.5 - dy) * sh) / H)));
      for (let px = Math.max(0, Math.floor(dx)); px < Math.min(this.w, Math.ceil(dx + W)); px++) {
        const sx = Math.min(sw - 1, Math.max(0, Math.floor(((px + 0.5 - dx) * sw) / W)));
        const i = (sy * sw + sx) * 4;
        this.blend(data, px, py, pixels.data[i], pixels.data[i + 1], pixels.data[i + 2], pixels.data[i + 3] / 255);
      }
    }
  }

  createRadialGradient(x0: number, y0: number, r0: number, x1: number, y1: number, r1: number): CanvasGradient {
    return new FakeGradient(x0, y0, r0, x1, y1, r1) as unknown as CanvasGradient;
  }

  createPattern(source: CanvasImageSource): CanvasPattern | null {
    if (!(source instanceof HTMLCanvasElement)) return null;
    return new FakePattern(source) as unknown as CanvasPattern;
  }

  private sample(px: number, py: number): Rgba {
    const style = this.fillStyle;
    if (typeof style === "string") return parseColor(style);
    return style.at(px, py);
  }

  private paintArea(x0: number, y0: number, x1: number, y1: number, inside?: (px: number, py: number) => boolean): void {
    const solid = typeof this.fillStyle === "string" ? parseColor(this.fillStyle) : null;
    const data = bufferOf(this.canvas);
    for (let py = Math.max(0, y0); py < Math.min(this.h, y1); py++) {
      for (let px = Math.max(0, x0); px < Math.min(this.w, x1); px++) {
        if (inside && !inside(px, py)) continue;
        const [r, g, b, a] = solid ?? this.sample(px + 0.5, py + 0.5);
        this.blend(data, px, py, r, g, b, a);
      }
    }
  }

  private blend(data: Uint8ClampedArray, px: number, py: number, r: number, g: number, b: number, alpha: number): void {
    const i = (py * this.w + px) * 4;
    const sa = alpha * this.globalAlpha;
    if (sa === 1 && this.globalCompositeOperation === "source-over") {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
      return;
    }
    const da = data[i + 3] / 255;
    switch (this.globalCompositeOperation) {
      case "destination-in":
        data[i + 3] = data[i + 3] * sa;
        break;
      case "destination-out":
        data[i + 3] = data[i + 3] * (1 - sa);
        break;
      case "source-in":
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255 * sa * da;
        break;
      default: {
        const outA = sa + da * (1 - sa);
        if (outA === 0) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          data[i + 3] = 0;
        } else {
          data[i] = (r * sa + data[i] * da * (1 - sa)) / outA;
          data[i + 1] = (g * sa + data[i + 1] * da * (1 - sa)) / outA;
          data[i + 2] = (b * sa + data[i + 2] * da * (1 - sa)) / outA;
          data[i + 3] = outA * 255;
        }
      }
    }
  }
}

function sourcePixels(src: CanvasImageSource): Pixels | null {
  if (src instanceof HTMLCanvasElement) {
    return { width: src.width, height: src.height, data: bufferOf(src) };
  }
  return (src as unknown as FakeImage).pixels ?? null;
}

function encodePixels(pixels: Pixels): string {
  let binary = "";
  for (let i = 0; i < pixels.data.length; i += 8192) {
    binary += String.fromCharCode(...pixels.data.subarray(i, i + 8192));
  }
  return `data:image/x-fake;w=${pixels.width};h=${pixels.height},${btoa(binary)}`;
}

function decodePixels(url: string): Pixels | null {
  const match = /^data:image\/x-fake;w=(\d+);h=(\d+),(.*)$/.exec(url);
  if (!match) return null;
  const binary = atob(match[3]);
  const data = new Uint8ClampedArray(binary.length);
  for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
  return { width: Number(match[1]), height: Number(match[2]), data };
}

class FakeImage {
  naturalWidth = 0;
  naturalHeight = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  pixels: Pixels | null = null;

  set src(url: string) {
    const pixels = imageRegistry.get(url) ?? decodePixels(url);
    queueMicrotask(() => {
      if (pixels) {
        this.pixels = pixels;
        this.naturalWidth = pixels.width;
        this.naturalHeight = pixels.height;
        this.onload?.();
      } else {
        this.onerror?.();
      }
    });
  }
}

/**
 * Line art: 128x2, scaled by the engine to 1280x20. A 160px ink band at
 * x 560..719 splits the sheet into two 560x20 regions (11200 px each).
 */
const SVG_URL = "fake://lineart.svg";
const PNG_URL = "fake://lineart.png";
const LEFT_AREA = 11200;
const TOTAL_AREA = 22400;

function registerSource(): void {
  const w = 128;
  const h = 2;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 56; x <= 71; x++) {
      const i = (y * w + x) * 4;
      data[i + 3] = 255;
    }
  }
  imageRegistry.set(SVG_URL, { width: w, height: h, data });
  imageRegistry.set(PNG_URL, { width: w, height: h, data: data.slice() });
}

const books: ColoringBook[] = [];
const dimensionOriginals: Array<[string, PropertyDescriptor]> = [];

beforeEach(() => {
  registerSource();
  vi.stubGlobal("ResizeObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
  vi.stubGlobal("Image", FakeImage);
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 0;
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
    kind: string,
  ) {
    if (kind !== "2d") return null;
    let ctx = contexts.get(this);
    if (!ctx) {
      ctx = new FakeCtx(this);
      contexts.set(this, ctx);
    }
    return ctx as unknown as CanvasRenderingContext2D;
  } as unknown as typeof HTMLCanvasElement.prototype.getContext);
  vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockImplementation(function (this: HTMLCanvasElement) {
    return encodePixels({ width: this.width, height: this.height, data: bufferOf(this) });
  });
  // Setting width/height must clear the backing store even to the same value,
  // exactly like a real canvas (the engine reuses its clip canvas this way).
  for (const dim of ["width", "height"] as const) {
    const original = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, dim)!;
    dimensionOriginals.push([dim, original]);
    Object.defineProperty(HTMLCanvasElement.prototype, dim, {
      configurable: true,
      get() {
        return original.get!.call(this);
      },
      set(value: number) {
        original.set!.call(this, value);
        buffers.delete(this);
      },
    });
  }
});

afterEach(() => {
  for (const book of books.splice(0)) book.dispose();
  for (const [dim, original] of dimensionOriginals.splice(0)) {
    Object.defineProperty(HTMLCanvasElement.prototype, dim, original);
  }
  imageRegistry.clear();
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface Kit {
  book: ColoringBook;
  frame: HTMLDivElement;
  stage: HTMLDivElement;
  view: HTMLCanvasElement;
}

function makeBook(): Kit {
  const frame = document.createElement("div");
  const stage = document.createElement("div");
  const view = document.createElement("canvas");
  stage.append(view);
  frame.append(stage);
  document.body.append(frame);
  frame.setPointerCapture = vi.fn();
  frame.releasePointerCapture = vi.fn();
  vi.spyOn(view, "getBoundingClientRect").mockReturnValue({
    left: 0, top: 0, right: 1280, bottom: 20, width: 1280, height: 20, x: 0, y: 0, toJSON: () => ({}),
  } as DOMRect);
  const book = new ColoringBook(view, stage);
  books.push(book);
  return { book, frame, stage, view };
}

async function loadedBook(): Promise<Kit> {
  const kit = makeBook();
  await kit.book.load(SVG_URL, PNG_URL);
  return kit;
}

function pointer(type: string, id: number, x: number, y: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: id, clientX: x, clientY: y, pointerType: "touch", button: 0 });
  return event;
}

function tap(frame: HTMLElement, id: number, x: number, y: number): void {
  frame.dispatchEvent(pointer("pointerdown", id, x, y));
  frame.dispatchEvent(pointer("pointerup", id, x, y));
}

function drag(frame: HTMLElement, id: number, x0: number, y0: number, x1: number, y1: number): void {
  frame.dispatchEvent(pointer("pointerdown", id, x0, y0));
  frame.dispatchEvent(pointer("pointermove", id, x1, y1));
  frame.dispatchEvent(pointer("pointerup", id, x1, y1));
}

function viewPixel(view: HTMLCanvasElement, x: number, y: number): Rgba {
  const pixels = decodePixels(view.toDataURL("image/png"))!;
  const i = (y * pixels.width + x) * 4;
  return [pixels.data[i], pixels.data[i + 1], pixels.data[i + 2], pixels.data[i + 3]];
}

describe("undo and redo", () => {
  it("restores exact pixels on undo and re-applies them on redo", async () => {
    const { book, frame, view } = await loadedBook();
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    expect(book.progress()).toEqual({ painted: LEFT_AREA, total: TOTAL_AREA, ratio: 0.5 });
    expect(viewPixel(view, 100, 10)).toEqual([255, 0, 0, 255]);
    book.setColor("#0000ff");
    tap(frame, 1, 1200, 10);
    expect(book.progress().painted).toBe(TOTAL_AREA);
    expect(viewPixel(view, 1200, 10)).toEqual([0, 0, 255, 255]);

    book.undo();
    expect(book.progress().painted).toBe(LEFT_AREA);
    expect(viewPixel(view, 1200, 10)).toEqual([255, 255, 255, 255]);
    expect(book.canRedo).toBe(true);
    book.undo();
    expect(book.progress().painted).toBe(0);
    expect(viewPixel(view, 100, 10)).toEqual([255, 255, 255, 255]);
    expect(book.canUndo).toBe(false);

    book.redo();
    expect(book.progress().painted).toBe(LEFT_AREA);
    book.redo();
    expect(book.progress().painted).toBe(TOTAL_AREA);
    expect(book.canRedo).toBe(false);

    book.undo();
    book.setColor("#00ff00");
    tap(frame, 1, 100, 10);
    expect(book.canRedo).toBe(false);
  });

  it("caps the undo stack at 30 steps", async () => {
    const { book, frame } = await loadedBook();
    const colors = ["#ff0000", "#00ff00", "#0000ff", "#ffff00"];
    for (let i = 0; i < 35; i++) {
      book.setColor(colors[i % colors.length]);
      tap(frame, 1, i % 2 ? 1200 : 100, 10);
    }
    for (let i = 0; i < 30; i++) {
      expect(book.canUndo).toBe(true);
      book.undo();
    }
    expect(book.canUndo).toBe(false);
    const painted = book.progress().painted;
    book.undo();
    expect(book.progress().painted).toBe(painted);
    for (let i = 0; i < 30; i++) {
      expect(book.canRedo).toBe(true);
      book.redo();
    }
    expect(book.canRedo).toBe(false);
    expect(book.progress().painted).toBe(TOTAL_AREA);
  });
});

describe("no-op edits stay out of history", () => {
  it("repainting the same colour and tapping ink push nothing", async () => {
    const { book, frame } = await loadedBook();
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    const history = vi.fn();
    book.onHistory = history;
    tap(frame, 1, 100, 10);
    tap(frame, 1, 640, 10);
    expect(history).not.toHaveBeenCalled();
    expect(book.progress().painted).toBe(LEFT_AREA);
  });

  it("a tap on ink with no region nearby fills nothing", async () => {
    const { book, frame } = await loadedBook();
    tap(frame, 1, 640, 10);
    expect(book.canUndo).toBe(false);
    expect(book.progress().painted).toBe(0);
  });

  it("a stroke fully clipped away by the magnet pushes nothing", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("brush");
    drag(frame, 1, 640, 10, 660, 10);
    expect(book.canUndo).toBe(false);
    expect(book.progress().painted).toBe(0);
    expect(book.busy).toBe(false);
  });

  it("an eraser stroke over clean paper pushes nothing, over paint it erases", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("eraser");
    drag(frame, 1, 100, 10, 150, 10);
    expect(book.canUndo).toBe(false);
    expect(book.progress().painted).toBe(0);

    book.setTool("fill");
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    book.setTool("eraser");
    drag(frame, 1, 100, 10, 150, 10);
    expect(book.canUndo).toBe(true);
    expect(book.progress().painted).toBeLessThan(LEFT_AREA);
  });
});

describe("lost pointers", () => {
  it("pointercancel commits the stroke and frees busy", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("brush");
    frame.dispatchEvent(pointer("pointerdown", 1, 100, 10));
    frame.dispatchEvent(pointer("pointermove", 1, 140, 10));
    expect(book.busy).toBe(true);
    frame.dispatchEvent(pointer("pointercancel", 1, 140, 10));
    expect(book.busy).toBe(false);
    expect(book.canUndo).toBe(true);
    expect(book.progress().painted).toBeGreaterThan(0);
  });

  it("window blur drops every finger", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("brush");
    frame.dispatchEvent(pointer("pointerdown", 1, 100, 10));
    expect(book.busy).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(book.busy).toBe(false);
  });

  it("a hidden document drops every finger", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("brush");
    frame.dispatchEvent(pointer("pointerdown", 1, 100, 10));
    expect(book.busy).toBe(true);
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    try {
      document.dispatchEvent(new Event("visibilitychange"));
    } finally {
      delete (document as unknown as Record<string, unknown>).visibilityState;
    }
    expect(book.busy).toBe(false);
  });
});

describe("dispose", () => {
  it("removes listeners, clears history and ignores later pointers", async () => {
    const { book, frame } = await loadedBook();
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    book.undo();
    expect(book.canRedo).toBe(true);
    const onPaint = vi.fn();
    book.onPaint = onPaint;
    book.dispose();
    expect(book.canUndo).toBe(false);
    expect(book.canRedo).toBe(false);
    onPaint.mockClear();
    frame.dispatchEvent(pointer("pointerdown", 9, 100, 10));
    frame.dispatchEvent(pointer("pointermove", 9, 140, 10));
    frame.dispatchEvent(pointer("pointerup", 9, 140, 10));
    window.dispatchEvent(new Event("blur"));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(book.busy).toBe(false);
    expect(onPaint).not.toHaveBeenCalled();
  });

  it("a load still in flight cannot ready a disposed book", async () => {
    const kit = makeBook();
    const loading = kit.book.load(SVG_URL, PNG_URL);
    kit.book.dispose();
    await loading;
    expect(kit.book.progress()).toEqual({ painted: 0, total: 0, ratio: 0 });
    expect(kit.book.hasPaint()).toBe(false);
  });

  it("restore after dispose neither paints nor fires callbacks", async () => {
    const { book, frame } = await loadedBook();
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    const snapshot = book.snapshot()!;
    const before = book.progress();
    const onPaint = vi.fn();
    book.onPaint = onPaint;
    book.dispose();
    onPaint.mockClear();
    await book.restore(snapshot);
    expect(book.progress()).toEqual(before);
    expect(onPaint).not.toHaveBeenCalled();
  });

  it("restore brings a snapshot back and resets history", async () => {
    const { book, frame } = await loadedBook();
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    const snapshot = book.snapshot()!;
    expect(book.clear()).toBe(true);
    expect(book.progress().painted).toBe(0);
    await book.restore(snapshot);
    expect(book.progress().painted).toBe(LEFT_AREA);
    expect(book.canUndo).toBe(false);
    expect(book.canRedo).toBe(false);
  });
});

describe("fill-only lock", () => {
  it("taps fill while brushes and the eraser refuse to draw", async () => {
    const { book, frame } = await loadedBook();
    book.setFillOnly(true);
    book.setTool("brush");
    book.setTool("eraser");
    book.setTool("marker");
    expect(book.activeTool).toBe("fill");
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    expect(book.progress().painted).toBe(LEFT_AREA);
    const history = vi.fn();
    book.onHistory = history;
    drag(frame, 1, 1200, 10, 1260, 10);
    expect(history).not.toHaveBeenCalled();
    expect(book.progress().painted).toBe(LEFT_AREA);
  });

  it("turning fill-only on mid-stroke throws the stroke away", async () => {
    const { book, frame } = await loadedBook();
    book.setTool("brush");
    frame.dispatchEvent(pointer("pointerdown", 1, 1200, 10));
    frame.dispatchEvent(pointer("pointermove", 1, 1230, 10));
    book.setFillOnly(true);
    frame.dispatchEvent(pointer("pointerup", 1, 1230, 10));
    expect(book.busy).toBe(false);
    expect(book.canUndo).toBe(false);
    expect(book.progress().painted).toBe(0);
    expect(book.activeTool).toBe("fill");
  });

  it("turning fill-only off brings brushes back", async () => {
    const { book, frame } = await loadedBook();
    book.setFillOnly(true);
    book.setFillOnly(false);
    book.setTool("brush");
    expect(book.activeTool).toBe("brush");
    drag(frame, 1, 1200, 10, 1260, 10);
    expect(book.canUndo).toBe(true);
    expect(book.progress().painted).toBeGreaterThan(0);
  });
});

describe("rapid tool switches", () => {
  it("never corrupts state and commits a stroke when the tool changes", async () => {
    const { book, frame } = await loadedBook();
    const tools: Tool[] = ["fill", "pencil", "brush", "marker", "crayon", "eraser"];
    for (let i = 0; i < 60; i++) book.setTool(tools[i % tools.length]);
    book.setTool("fill");
    book.setColor("#ff0000");
    tap(frame, 1, 100, 10);
    expect(book.progress().painted).toBe(LEFT_AREA);

    book.setTool("brush");
    frame.dispatchEvent(pointer("pointerdown", 1, 1200, 10));
    frame.dispatchEvent(pointer("pointermove", 1, 1230, 10));
    book.setTool("eraser");
    frame.dispatchEvent(pointer("pointerup", 1, 1230, 10));
    expect(book.busy).toBe(false);
    expect(book.canUndo).toBe(true);
    expect(book.progress().painted).toBeGreaterThan(LEFT_AREA);
    book.undo();
    expect(book.progress().painted).toBe(LEFT_AREA);
  });
});
