/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    };
  }
});

import { curriculum } from "./pictures";
import { mount } from "./index";

describe("risovalka list opens the tracing field", () => {
  beforeEach(() => {
    localStorage.clear();
    document.body.replaceChildren();
    window.location.hash = "#/risovalka";
    HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
    // jsdom has no SVG geometry; play() samples the guide with these.
    const proto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
    proto.getTotalLength = function getTotalLength() {
      return 100;
    };
    proto.getPointAtLength = function getPointAtLength(s: number) {
      return { x: s, y: 0 } as DOMPoint;
    };
  });

  afterEach(() => {
    document.body.replaceChildren();
    window.location.hash = "";
  });

  it("starts with Мячик and tapping its card opens the tracing board", async () => {
    expect(curriculum.slice(0, 4).map((p) => p.id)).toEqual(["r2", "r3", "r4", "r1"]);
    expect(curriculum[0]!.title).toBe("Мячик");

    const root = document.createElement("div");
    document.body.append(root);
    const stop = mount(root);

    await vi.waitFor(() => {
      expect(root.querySelector('[data-id="r2"]'), "open card for Мячик should be on the list").toBeTruthy();
    });
    const card = root.querySelector<HTMLButtonElement>('[data-id="r2"]');
    expect(card!.disabled).toBe(false);
    expect(card!.textContent).toContain("Мячик");

    // Only the nearest locked picture of this world is previewed.
    const firstWorldCards = [...root.querySelectorAll<HTMLButtonElement>(".level-card")].filter((el) =>
      /^r[1-4]$/.test(el.dataset.id ?? ""),
    );
    expect(firstWorldCards.map((el) => el.dataset.id)).toEqual(["r2", "r3"]);
    expect(root.querySelector('[data-id="r4"]')).toBeNull();
    expect(root.querySelector('[data-id="r1"]')).toBeNull();

    card!.click();

    await vi.waitFor(() => {
      expect(root.querySelector(".rv-board"), "tracing field .rv-board").toBeTruthy();
    });
    const svg = root.querySelector<SVGElement>(".rv-svg");
    expect(svg).toBeTruthy();
    expect(svg!.getAttribute("aria-label")).toBe("Обведи: Мячик");
    expect(root.querySelector(".rv-guide"), "dotted guide line").toBeTruthy();
    expect(root.querySelector(".rv-marker__dot"), "green start dot").toBeTruthy();
    expect(window.location.hash).toBe("#/risovalka/play/2");

    stop();
  });
});
