/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";

const { setFillOnly, setTool } = vi.hoisted(() => ({
  setFillOnly: vi.fn(),
  setTool: vi.fn(),
}));

vi.mock("./engine", () => ({
  ColoringBook: class {
    onSound: ((event: string) => void) | null = null;
    onHistory: (() => void) | null = null;
    onPaint: (() => void) | null = null;
    onZoom: ((zoomed: boolean) => void) | null = null;
    canUndo = false;
    canRedo = false;
    busy = false;
    setFillOnly = setFillOnly;
    setTool = setTool;
    setColor = vi.fn();
    setSize = vi.fn();
    setClip = vi.fn();
    load = vi.fn(async () => {});
    dispose = vi.fn();
    flush = vi.fn();
    hasPaint = (): boolean => false;
    resetZoom = vi.fn();
    undo = vi.fn();
    redo = vi.fn();
    clear = vi.fn();
    progress = (): { painted: number; total: number; ratio: number } => ({ painted: 0, total: 0, ratio: 0 });
    snapshot = (): null => null;
  },
}));

vi.mock("./sound", () => ({
  sound: new Proxy(
    {},
    {
      get: () => vi.fn(),
    },
  ),
}));

import { mountPicture } from "./screens/coloring";

let landscape = false;
let onChange: (() => void) | null = null;

function installMatchMedia(): void {
  onChange = null;
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return landscape;
    },
    addEventListener: (_type: string, fn: () => void) => {
      onChange = fn;
    },
    removeEventListener: () => {
      onChange = null;
    },
  }));
}

async function mount(fillOnly: boolean): Promise<{ root: HTMLElement; stop: () => void }> {
  localStorage.setItem("ryzhik:settings", JSON.stringify({ fillOnly }));
  const root = document.createElement("div");
  document.body.append(root);
  const stop = mountPicture(root, "ryzhik_stoit");
  await vi.waitFor(() => {
    expect(setFillOnly).toHaveBeenCalledWith(fillOnly);
  });
  return { root, stop };
}

function toolLabels(root: ParentNode): string[] {
  return [...root.querySelectorAll(".tools .tool")].map((node) => node.getAttribute("aria-label") ?? "");
}

describe("colouring screen", () => {
  afterEach(() => {
    document.body.replaceChildren();
    localStorage.clear();
    landscape = false;
    onChange = null;
    setFillOnly.mockClear();
    setTool.mockClear();
    vi.unstubAllGlobals();
  });

  it("keeps the palette under the picture in portrait, with brushes", async () => {
    installMatchMedia();
    landscape = false;
    const { root, stop } = await mount(false);
    try {
      expect(root.querySelector(".paint")?.classList.contains("paint--side")).toBe(false);
      expect(root.querySelector(".palette")?.parentElement?.classList.contains("dock")).toBe(true);
      expect(root.querySelector(".dock")?.parentElement?.classList.contains("paint")).toBe(true);
      expect(root.querySelector(".paint__side")?.hasAttribute("hidden")).toBe(true);
      expect(toolLabels(root)).toEqual(["Заливка", "Фломастер", "Карандаш", "Мелки", "Ластик"]);
      expect(root.querySelector(".sizes")?.hasAttribute("hidden")).toBe(false);
      expect(root.querySelectorAll(".palette .swatch")).toHaveLength(9);
      expect(setFillOnly).toHaveBeenCalledWith(false);
    } finally {
      stop();
    }
  });

  it("moves the palette beside the picture on a landscape phone", async () => {
    installMatchMedia();
    landscape = true;
    const { root, stop } = await mount(false);
    try {
      expect(root.querySelector(".paint")?.classList.contains("paint--side")).toBe(true);
      expect(root.querySelector(".palette")?.parentElement?.classList.contains("paint__side")).toBe(true);
      expect(root.querySelector(".dock")?.parentElement?.classList.contains("paint__main")).toBe(true);
      expect(root.querySelector(".paint__side")?.hasAttribute("hidden")).toBe(false);
      expect(toolLabels(root)).toEqual(["Заливка", "Фломастер", "Карандаш", "Мелки", "Ластик"]);
    } finally {
      stop();
    }
  });

  it("follows a turn of the phone", async () => {
    installMatchMedia();
    landscape = false;
    const { root, stop } = await mount(false);
    try {
      expect(root.querySelector(".palette")?.parentElement?.classList.contains("dock")).toBe(true);
      landscape = true;
      onChange?.();
      expect(root.querySelector(".paint")?.classList.contains("paint--side")).toBe(true);
      expect(root.querySelector(".palette")?.parentElement?.classList.contains("paint__side")).toBe(true);
      expect(root.querySelector(".dock")?.parentElement?.classList.contains("paint__main")).toBe(true);
      landscape = false;
      onChange?.();
      expect(root.querySelector(".palette")?.parentElement?.classList.contains("dock")).toBe(true);
      expect(root.querySelector(".dock")?.parentElement?.classList.contains("paint")).toBe(true);
      expect(root.querySelector(".paint__side")?.hasAttribute("hidden")).toBe(true);
    } finally {
      stop();
    }
  });

  it("fill-only shows the bucket and the colours, and locks the book", async () => {
    installMatchMedia();
    landscape = false;
    const { root, stop } = await mount(true);
    try {
      expect(toolLabels(root)).toEqual(["Заливка"]);
      expect(root.querySelector(".sizes")?.hasAttribute("hidden")).toBe(true);
      expect(root.querySelector(".magnet")?.hasAttribute("hidden")).toBe(true);
      expect(root.querySelectorAll(".palette .swatch")).toHaveLength(9);
      expect(setFillOnly).toHaveBeenCalledWith(true);
      expect(setTool).toHaveBeenCalledWith("fill");
      expect(setTool.mock.calls.some((call) => call[0] !== "fill")).toBe(false);
    } finally {
      stop();
    }
  });
});
