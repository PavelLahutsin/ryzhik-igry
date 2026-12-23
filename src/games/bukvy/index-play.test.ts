/**
 * «Цифры и буквы»: настоящие play-рендереры монтируются через lazyPlay начисто
 * (trace цифра/буква, skolko, quiz «Азбука» и «На какую букву?»), картинки азбуки
 * доезжают лениво, после ухода экран убран и отложенных звуков нет.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  if (typeof HTMLMediaElement !== "undefined") {
    HTMLMediaElement.prototype.play = function play() {
      return Promise.resolve();
    } as unknown as typeof HTMLMediaElement.prototype.play;
  }
});

const h = vi.hoisted(() => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(), unlock: vi.fn(), say: vi.fn(), tone: vi.fn(), setTheme: vi.fn(), star: vi.fn(),
    hasVoice: vi.fn(() => false), saidRecently: vi.fn(() => false), readLocal: vi.fn(() => false),
    playObject: vi.fn(), setEnabled: vi.fn(), setMusic: vi.fn(),
    get enabled() { return true; }, get music() { return false; }, get theme() { return "bukvy"; },
  },
}));
vi.mock("../../shared/audio", () => ({ audio: h.audio, NOTES: h.NOTES }));

import { resetSeen, markSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { allLevels } from "./all";
import { mount } from "./index";

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function until(cond: () => boolean, timeout = 5000): Promise<void> {
  const start = Date.now();
  while (!cond()) {
    if (Date.now() - start > timeout) throw new Error("until: условие не выполнилось");
    await wait(15);
  }
}

let root: HTMLElement;
let stop: (() => void) | undefined;

async function openPlay(id: string): Promise<void> {
  const index = allLevels.findIndex((l) => l.id === id);
  history.replaceState(null, "", `#/bukvy/play/${index + 1}`);
  root = document.body.appendChild(document.createElement("div"));
  stop = mount(root);
  await until(() => root.querySelector(".stage") != null);
}

beforeEach(async () => {
  localStorage.clear();
  await resetSeen();
  await markSeen("tips", "tutorial:bukvy");
  await markSeen("tips", "hint-lamp");
  await markSeen("tips", "task-navigation");
  await markSeen("tips", "bukvy:b1");
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.animate = () => ({ cancel() {}, finish() {}, onfinish: null }) as unknown as Animation;
  HTMLElement.prototype.scrollIntoView = function scrollIntoView() {};
  // jsdom без SVG-геометрии и canvas: стабы для trace.
  const proto = (typeof SVGPathElement !== "undefined" ? SVGPathElement : SVGElement).prototype as SVGPathElement;
  proto.getTotalLength = function getTotalLength() { return 100; };
  proto.getPointAtLength = function getPointAtLength(s: number) { return { x: s, y: 0 } as DOMPoint; };
  SVGSVGElement.prototype.getScreenCTM = function getScreenCTM() { return { inverse() { return this; } } as unknown as DOMMatrix; };
  SVGSVGElement.prototype.createSVGPoint = function createSVGPoint() {
    const pt = { x: 0, y: 0, matrixTransform() { return { x: pt.x, y: pt.y }; } };
    return pt as unknown as SVGPoint;
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    fillRect: vi.fn(), drawImage: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    () => ({ left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect,
  );
  history.replaceState(null, "", "#/bukvy/");
});

afterEach(() => {
  stop?.();
  stop = undefined;
  root?.remove();
  document.body.replaceChildren();
  document.head.querySelectorAll("#screen-style").forEach((n) => n.remove());
  clearTips();
  localStorage.clear();
  history.replaceState(null, "", "#/");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("настоящие игроки монтируются через lazyPlay", () => {
  it("trace цифра d1: доска обводки на месте", async () => {
    await openPlay("d1");
    await until(() => root.querySelector(".rv-board") != null);
    expect(root.querySelector(".rv-svg")).not.toBeNull();
    expect(root.querySelector(".boot")).toBeNull();
  });

  it("trace буква b1: доска и подпись «Обведи: Буква А»", async () => {
    await openPlay("b1");
    await until(() => root.querySelector(".rv-board") != null);
    expect(root.querySelector(".rv-svg")?.getAttribute("aria-label")).toContain("Буква А");
  });

  it("skolko sc1: поле и кнопки-ответы", async () => {
    await openPlay("sc1");
    await until(() => root.querySelector(".sk-layout") != null);
    expect(root.querySelector(".sk-opts")).not.toBeNull();
    expect(root.querySelectorAll(".sk-opts button").length).toBeGreaterThan(0);
  });

  it("quiz «Азбука» az1: три карточки, картинки слов доезжают лениво", async () => {
    await openPlay("az1");
    await until(() => root.querySelectorAll(".bq-card").length === 3);
    const cardA = [...root.querySelectorAll<HTMLButtonElement>(".bq-card")].find((c) => c.querySelector(".bq-card__l")?.textContent === "А")!;
    cardA.click();
    expect([...root.querySelectorAll(".bq-word__name")].map((n) => n.textContent)).toEqual(["Аист", "Арбуз", "Акула"]);
    await until(() => root.querySelectorAll(".bq-word__art").length === 3);
    expect(root.querySelectorAll(".bq-card__art").length).toBe(3);
  });

  it("quiz «На какую букву?» fl1: кнопки-буквы с aria-подписями", async () => {
    await openPlay("fl1");
    await until(() => root.querySelectorAll(".bq-letter").length > 0);
    const labels = [...root.querySelectorAll(".bq-letter")].map((b) => b.getAttribute("aria-label"));
    expect(labels).toContain("Буква а");
    expect(root.querySelector(".bq-pic__name")?.textContent).toBe("Арбуз");
  });

  it("уход после монтирования: экран убран, отложенных звуков нет", async () => {
    await openPlay("sc1");
    await until(() => root.querySelector(".sk-layout") != null);
    stop!();
    stop = undefined;
    expect(root.querySelector(".sk-layout")).toBeNull();
    vi.clearAllMocks();
    await wait(150);
    expect(h.audio.play).not.toHaveBeenCalled();
    expect(h.audio.say).not.toHaveBeenCalled();
    expect(h.audio.tone).not.toHaveBeenCalled();
  });
});
