/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
  }
});

// Gates hold a picture's pack "in flight" until the test lets it arrive;
// fail ids simulate a pack that could not be downloaded at all.
const ctl = vi.hoisted(() => {
  const gates = new Map<string, { promise: Promise<unknown>; resolve: (v: unknown) => void }>();
  const fail = new Set<string>();
  return {
    gates,
    fail,
    gate(id: string) {
      let resolve!: (v: unknown) => void;
      const promise = new Promise<unknown>((res) => {
        resolve = res;
      });
      const g = { promise, resolve };
      gates.set(id, g);
      return g;
    },
  };
});

vi.mock("./load", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./load")>();
  return {
    ...actual,
    loadPicture: (id: string): ReturnType<typeof actual.loadPicture> => {
      if (ctl.fail.has(id)) return Promise.reject(new Error(`offline: ${id}`));
      const g = ctl.gates.get(id);
      if (g) return g.promise as ReturnType<typeof actual.loadPicture>;
      return actual.loadPicture(id);
    },
  };
});

import { mount } from "./index";
import { pictures } from "./pictures";
import { thumbArt } from "./trace";

async function realPicture(id: string) {
  const actual = await vi.importActual<typeof import("./load")>("./load");
  return actual.loadPicture(id);
}

let stop: (() => void) | null = null;

const canvasCtx = {
  fillRect: vi.fn(), drawImage: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(),
  moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
};

function mountGame(): HTMLElement {
  const root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  return root;
}

const tick = (): Promise<void> => new Promise((res) => setTimeout(res, 30));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  document.body.replaceChildren();
  window.location.hash = "#/risovalka";
  ctl.gates.clear();
  ctl.fail.clear();
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  // jsdom has no SVG geometry, animation or canvas: stub what play/free need.
  const proto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
  proto.getTotalLength = function getTotalLength() {
    return 100;
  };
  proto.getPointAtLength = function getPointAtLength(s: number) {
    return { x: s, y: 0 } as DOMPoint;
  };
  SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() {
    return { inverse() { return this; } } as unknown as DOMMatrix;
  };
  SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
    const pt = { x: 0, y: 0, matrixTransform() { return { x: pt.x, y: pt.y }; } };
    return pt as unknown as SVGPoint;
  };
  Element.prototype.animate = function animate() {
    return { onfinish: null, cancel() {} } as unknown as Animation;
  };
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(canvasCtx as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect,
  );
});

afterEach(() => {
  stop?.();
  stop = null;
  document.body.replaceChildren();
  window.location.hash = "";
  ctl.gates.clear();
  ctl.fail.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("risovalka mount with lazy packs", () => {
  it("renders the level list; thumbs start as empty holders and fill once the pack arrives", async () => {
    const gate = ctl.gate("r2");
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector('[data-id="r2"]')).toBeTruthy());
    expect(root.querySelector(".world__title")!.textContent).toBe("Первые рисунки");
    const holder = root.querySelector('[data-id="r2"] .rv-thumb')!;
    expect(holder.getAttribute("aria-hidden")).toBe("true");
    expect(holder.querySelector("svg")).toBeNull();
    // The locked preview card shows a lock, not a thumb.
    expect(root.querySelector('[data-id="r3"] .rv-thumb')).toBeNull();
    expect(root.querySelector('[data-id="r3"] .lock-icon')).toBeTruthy();
    const pic = await realPicture("r2");
    gate.resolve(pic);
    await vi.waitFor(() => expect(holder.querySelector("svg")).toBeTruthy());
    // Exactly svgNode(thumbArt(picture)): compare parsed markup, since the
    // browser re-serializes self-closing SVG tags.
    const probe = document.createElement("span");
    probe.innerHTML = thumbArt(pic);
    expect(holder.innerHTML).toBe(probe.innerHTML);
    expect(holder.querySelector("svg")!.getAttribute("viewBox")).toBe("0 0 200 200");
  });

  it("unmounting before a pack resolves paints nothing and throws nothing", async () => {
    const gate = ctl.gate("r2");
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector('[data-id="r2"]')).toBeTruthy());
    const holder = root.querySelector('[data-id="r2"] .rv-thumb')!;
    stop!();
    stop = null;
    gate.resolve(await realPicture("r2"));
    await tick();
    expect(holder.querySelector("svg")).toBeNull();
    expect(root.querySelector("svg")).toBeNull();
    expect(document.body.querySelector(".rv-thumb svg")).toBeNull();
  });

  it("opening a level loads its picture and mounts the tracing screen", async () => {
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector<HTMLButtonElement>('[data-id="r2"]')).toBeTruthy());
    root.querySelector<HTMLButtonElement>('[data-id="r2"]')!.click();
    await vi.waitFor(() => expect(root.querySelector(".rv-board")).toBeTruthy());
    expect(window.location.hash).toBe("#/risovalka/play/2");
    expect(root.querySelector(".rv-svg")!.getAttribute("aria-label")).toBe("Обведи: Мячик");
    expect(root.querySelectorAll(".rv-guide")).toHaveLength(pictures.find((p) => p.id === "r2")!.strokeCount);
    expect(root.querySelector(".rv-marker__dot")).toBeTruthy();
    expect(root.querySelector(".boot")).toBeNull();
  });

  it("a slow pack shows «Секундочку…» until the picture is here", async () => {
    const gate = ctl.gate("r2");
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector<HTMLButtonElement>('[data-id="r2"]')).toBeTruthy());
    root.querySelector<HTMLButtonElement>('[data-id="r2"]')!.click();
    await vi.waitFor(() => expect(root.querySelector(".boot")).toBeTruthy());
    expect(root.querySelector(".boot__text")!.textContent).toBe("Секундочку…");
    expect(root.querySelector(".rv-board")).toBeNull();
    gate.resolve(await realPicture("r2"));
    await vi.waitFor(() => expect(root.querySelector(".rv-board")).toBeTruthy());
    expect(root.querySelector(".boot")).toBeNull();
  });

  it("a failed pack load returns to the level list instead of a stuck screen", async () => {
    ctl.fail.add("r2");
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector<HTMLButtonElement>('[data-id="r2"]')).toBeTruthy());
    // The failed thumb stays an empty holder; the card still opens.
    expect(root.querySelector('[data-id="r2"] .rv-thumb')!.querySelector("svg")).toBeNull();
    root.querySelector<HTMLButtonElement>('[data-id="r2"]')!.click();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/risovalka/"));
    await vi.waitFor(() => expect(root.querySelector('[data-id="r2"]')).toBeTruthy());
    expect(root.querySelector(".rv-board")).toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
    expect(root.querySelector(".rv-svg")).toBeNull();
  });

  it("leaving the play screen while the pack loads cancels the mount: no trace appears afterwards", async () => {
    const gate = ctl.gate("r2");
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector<HTMLButtonElement>('[data-id="r2"]')).toBeTruthy());
    root.querySelector<HTMLButtonElement>('[data-id="r2"]')!.click();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/risovalka/play/2"));
    await vi.waitFor(() => expect(root.querySelector(".stage")).toBeTruthy());
    window.location.hash = "#/risovalka/";
    await vi.waitFor(() => expect(root.querySelector('[data-id="r2"]')).toBeTruthy());
    gate.resolve(await realPicture("r2"));
    await tick();
    expect(root.querySelector(".rv-board")).toBeNull();
    expect(root.querySelector(".rv-svg")).toBeNull();
    expect(document.body.querySelector(".rv-board")).toBeNull();
  });

  it("the free card opens «Свободное рисование», and unmount releases the canvas", async () => {
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector(".rv-freecard")).toBeTruthy());
    root.querySelector<HTMLButtonElement>(".rv-freecard")!.click();
    await vi.waitFor(() => expect(root.querySelector(".rv-free")).toBeTruthy());
    expect(window.location.hash).toBe("#/risovalka/free");
    const canvas = root.querySelector("canvas")!;
    expect(canvas.width).toBe(400);
    expect(canvas.height).toBe(200);
    canvas.dispatchEvent(Object.assign(new Event("pointerdown", { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 30, clientY: 30 }));
    expect(canvasCtx.arc).toHaveBeenCalledTimes(1);
    stop!();
    stop = null;
    // The backing store is released and the sheet no longer reacts to touch.
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    canvas.dispatchEvent(Object.assign(new Event("pointerdown", { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 30, clientY: 30 }));
    expect(canvasCtx.arc).toHaveBeenCalledTimes(1);
  });

  it("the free route also mounts directly by hash and unmounts cleanly", async () => {
    window.location.hash = "#/risovalka/free";
    const root = mountGame();
    await vi.waitFor(() => expect(root.querySelector(".rv-free")).toBeTruthy());
    expect(root.querySelector(".rv-free__canvas")).toBeTruthy();
    expect(root.querySelectorAll(".rv-free__color")).toHaveLength(8);
    const canvas = root.querySelector("canvas")!;
    stop!();
    stop = null;
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    canvas.dispatchEvent(Object.assign(new Event("pointerdown", { bubbles: true, cancelable: true }), { pointerId: 1, clientX: 30, clientY: 30 }));
    expect(canvasCtx.arc).not.toHaveBeenCalled();
  });
});
