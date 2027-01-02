/**
 * «Домик Рыжика»: экран выбора сцен, тапы и клавиатура, день/ночь,
 * перетаскивание героев и вещей, уборка таймеров при уходе.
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

vi.mock("../../shared/audio", () => ({
  NOTES: [523, 587, 659, 698, 784, 880, 988, 1046],
  audio: {
    play: vi.fn(),
    unlock: vi.fn(),
    say: vi.fn(),
    tone: vi.fn(),
    setTheme: vi.fn(),
    star: vi.fn(),
    hasVoice: vi.fn(() => false),
    saidRecently: vi.fn(() => false),
    readLocal: vi.fn(() => false),
    playObject: vi.fn(),
    setEnabled: vi.fn(),
    setMusic: vi.fn(),
    get enabled() {
      return true;
    },
    get music() {
      return false;
    },
    get theme() {
      return "domik";
    },
  },
}));

import { audio } from "../../shared/audio";
import { unpick } from "../../shared/drag";
import { gameFinds } from "../../shared/finds";
import { createRng } from "../../shared/rng";
import { resetSeen } from "../../shared/seen";
import { clearTips } from "../../shared/tips";
import { mount } from "./index";
import { CHAR_ASPECT, CHAR_HEIGHT } from "./logic";
import { allFinds, PHRASES, SCENES } from "./scenes";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

const pe = (type: string, pointerId: number, x = 0, y = 0): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    pointerId,
    clientX: x,
    clientY: y,
  }) as unknown as PointerEvent;

/** Все элементы получают один и тот же прямоугольник 1600×1000 (мир сцены). */
const RECT = { left: 0, top: 0, right: 1600, bottom: 1000, width: 1600, height: 1000, x: 0, y: 0, toJSON: () => RECT };

const FINDS_KEY = "ryzhik-igry:domik:found";
const TOTAL = allFinds().length;

describe("«Домик Рыжика» — игра на сцене", () => {
  let root: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(async () => {
    localStorage.clear();
    await resetSeen();
    clearTips();
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame", "performance"],
    });
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.animate = () => ({ cancel() {}, finish() {} }) as unknown as Animation;
    Element.prototype.setPointerCapture = vi.fn();
    Element.prototype.releasePointerCapture = vi.fn();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(RECT as unknown as DOMRect);
    vi.spyOn(Math, "random").mockImplementation(createRng(7));
    history.replaceState(null, "", "#/");
  });

  afterEach(() => {
    stop?.();
    stop = undefined;
    root?.remove();
    document.body.replaceChildren();
    unpick();
    history.replaceState(null, "", "#/");
    localStorage.clear();
    clearTips();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  /** Открывает сцену по маршруту #/domik/<id>; found — уже найденные сюрпризы. */
  async function open(sceneId: string, found: string[] = ["night"]): Promise<void> {
    localStorage.setItem(FINDS_KEY, JSON.stringify(found));
    history.replaceState(null, "", `#/domik/${sceneId}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks();
    expect(root.querySelector(`.dm-world--${sceneId}`)).not.toBeNull();
  }

  async function openList(): Promise<void> {
    history.replaceState(null, "", "#/domik/");
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await microtasks();
  }

  /** Переход по маршруту без ожидания асинхронного hashchange от jsdom. */
  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  const scoreText = (): string => root.querySelector(".dm-score")!.textContent!;
  const NAMES: Record<string, string> = { ryzhik: "Рыжик", mama: "Мама", papa: "Папа", belka: "Белочка", ezhik: "Ёжик", mishka: "Мишка" };
  const charNode = (id: string): HTMLElement =>
    [...root.querySelectorAll<HTMLElement>(".dm-char")].find((n) => n.getAttribute("aria-label") === NAMES[id])!;

  it("экран выбора: девять вкладок с названиями сцен; тап открывает сцену по маршруту", async () => {
    await openList();
    const tabs = [...root.querySelectorAll<HTMLButtonElement>(".dm-tab")];
    expect(tabs.map((t) => t.getAttribute("aria-label"))).toEqual(SCENES.map((s) => s.title));
    expect(root.querySelector(".dm-world")).toBeNull();
    tabs[1]!.click(); // «Сад просыпается»
    expect(location.hash).toBe("#/domik/sad");
    await vi.advanceTimersByTimeAsync(1);
    await microtasks();
    expect(root.querySelector(".dm-world--sad")).not.toBeNull();
    expect(root.querySelector(".toolbar__title")?.textContent).toBe("Сад просыпается");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("tap");
  });

  it("каждая сцена открывается по своему маршруту и рисует свой мир и героев", async () => {
    for (const scene of SCENES) {
      await open(scene.id);
      expect(root.querySelector(`.dm-world--${scene.id}`)).not.toBeNull();
      expect(root.querySelectorAll(".dm-char")).toHaveLength(scene.cast.length);
      expect(root.querySelectorAll(".dm-prop")).toHaveLength(scene.props.length);
      stop!();
      stop = undefined;
      root.remove();
      await microtasks();
    }
  });

  it("тап по предмету даёт реакцию и новую находку; повторный тап счётчик не растит", async () => {
    await open("dom");
    expect(scoreText()).toBe(`✦ 1/${TOTAL}`);
    const book = root.querySelector<HTMLElement>(".dm-prop--storybook")!;
    book.click();
    await microtasks();
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("flip");
    expect(root.querySelector(".dm-bubble--free")?.textContent).toBe("Листаем!");
    expect(scoreText()).toBe(`✦ 2/${TOTAL}`);
    expect(await gameFinds("domik").load()).toContain("dom:storybook");
    book.click();
    await microtasks();
    expect(scoreText()).toBe(`✦ 2/${TOTAL}`);
  });

  it("предмет отвечает и с клавиатуры: Enter и Space вызывают реакцию, другая клавиша — нет", async () => {
    await open("dom");
    const clock = root.querySelector<HTMLElement>(".dm-prop--clock")!;
    clock.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true, cancelable: true }));
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("ding");
    clock.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("ding");
    expect(root.querySelector(".dm-bubble--free")?.textContent).toBe("Тик-так!");
    vi.mocked(audio.play).mockClear();
    clock.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("ding");
  });

  it("герой — кнопка: Enter и Space дают реплику и звук, другая клавиша молчит", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    expect(ryzhik.getAttribute("role")).toBe("button");
    expect(ryzhik.getAttribute("tabindex")).toBe("0");
    const other = new KeyboardEvent("keydown", { key: "x", bubbles: true, cancelable: true });
    ryzhik.dispatchEvent(other);
    expect(other.defaultPrevented).toBe(false);
    expect(ryzhik.querySelector(".dm-bubble")).toBeNull();
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("boing");

    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    ryzhik.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(PHRASES.ryzhik).toContain(ryzhik.querySelector(".dm-bubble")!.textContent!);

    vi.mocked(audio.play).mockClear();
    ryzhik.querySelector(".dm-bubble")!.remove();
    const space = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    ryzhik.dispatchEvent(space);
    expect(space.defaultPrevented).toBe(true);
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(PHRASES.ryzhik).toContain(ryzhik.querySelector(".dm-bubble")!.textContent!);
  });

  it("кнопка дня/ночи переключает is-night, aria-label и темноту; ночник её убирает", async () => {
    await open("dom", []);
    const btn = root.querySelector<HTMLButtonElement>(".dm-night-btn")!;
    const view = root.querySelector<HTMLElement>(".game--domik")!;
    expect(btn.getAttribute("aria-label")).toBe("Сделать ночь");
    expect(view.classList.contains("is-night")).toBe(false);
    btn.click();
    await microtasks();
    expect(view.classList.contains("is-night")).toBe(true);
    expect(btn.getAttribute("aria-label")).toBe("Сделать день");
    expect(root.querySelector(".dm-dark")!.classList.contains("is-dark")).toBe(true);
    expect(scoreText()).toBe(`✦ 1/${TOTAL}`); // находка «ночь»
    root.querySelector<HTMLElement>(".dm-prop--lamp")!.click();
    expect(root.querySelector(".dm-dark")!.classList.contains("is-lamp")).toBe(true);
    btn.click();
    expect(view.classList.contains("is-night")).toBe(false);
    expect(btn.getAttribute("aria-label")).toBe("Сделать ночь");
    expect(root.querySelector(".dm-dark")!.className).toBe("dm-dark");
  });

  it("перетаскивание героя сажает его на место; freeDrag ведёт узел за пальцем", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    const w = CHAR_HEIGHT.ryzhik * CHAR_ASPECT.ryzhik;
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 40, 0));
    expect(ryzhik.classList.contains("is-dragging")).toBe(true);
    expect(ryzhik.style.transform).toBe("translate(40px, 0px) scale(1.06)");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("pick");
    // Рыжик (330, 900) → (1330, 700): кровать в сцене «dom».
    ryzhik.dispatchEvent(pe("pointermove", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("pointerup", 1, 1000, -200));
    expect(ryzhik.classList.contains("is-dragging")).toBe(false);
    expect(ryzhik.style.transform).toBe("");
    expect(ryzhik.dataset.pose).toBe("sleep");
    expect(ryzhik.style.left).toBe(`${((1330 - w / 2) / 1600) * 100}%`);
    expect(ryzhik.style.top).toBe("43%");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("snap");
    expect(ryzhik.querySelector(".dm-bubble")?.textContent).toBe("Баю-бай…");
    expect(await gameFinds("domik").load()).toContain("seat:bed");
  });

  it("pointercancel во время перетаскивания: герой не залипает и остаётся на месте", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    const leftBefore = ryzhik.style.left;
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 300, -100));
    expect(ryzhik.classList.contains("is-dragging")).toBe(true);
    ryzhik.dispatchEvent(pe("pointercancel", 1, 300, -100));
    expect(ryzhik.classList.contains("is-dragging")).toBe(false);
    expect(ryzhik.style.transform).toBe("");
    expect(ryzhik.dataset.pose).toBe("stand");
    expect(ryzhik.style.left).toBe(leftBefore);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("snap");
    // После отмены герой снова слушает палец.
    ryzhik.dispatchEvent(pe("pointerdown", 2, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 2, 20, 0));
    expect(ryzhik.classList.contains("is-dragging")).toBe(true);
    ryzhik.dispatchEvent(pe("pointerup", 2, 20, 0));
  });

  it("lostpointercapture без pointerup/pointercancel: герой не залипает и снова слушает палец", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    const leftBefore = ryzhik.style.left;
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 300, -100));
    expect(ryzhik.classList.contains("is-dragging")).toBe(true);
    // Окно потеряло фокус: захват снят, но ни pointerup, ни pointercancel не пришли.
    ryzhik.dispatchEvent(pe("lostpointercapture", 1, 300, -100));
    expect(ryzhik.classList.contains("is-dragging")).toBe(false);
    expect(ryzhik.style.transform).toBe("");
    expect(ryzhik.style.left).toBe(leftBefore);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("snap");
    // Следующее касание другим пальцем снова ведёт героя.
    ryzhik.dispatchEvent(pe("pointerdown", 2, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 2, 40, 0));
    expect(ryzhik.classList.contains("is-dragging")).toBe(true);
    ryzhik.dispatchEvent(pe("pointerup", 2, 40, 0));
    expect(ryzhik.classList.contains("is-dragging")).toBe(false);
  });

  it("lostpointercapture после нажатия без движения: следующее нажатие не игнорируется", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("lostpointercapture", 1, 0, 0));
    vi.mocked(audio.play).mockClear();
    ryzhik.dispatchEvent(pe("pointerdown", 2, 0, 0));
    ryzhik.dispatchEvent(pe("pointerup", 2, 0, 0));
    // Нажатие без движения — тап: герой отвечает репликой.
    expect(ryzhik.querySelector(".dm-bubble")).not.toBeNull();
  });

  it("обычный pointerup с последующим lostpointercapture не отменяет посадку героя", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("pointerup", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("lostpointercapture", 1, 1000, -200));
    expect(ryzhik.dataset.pose).toBe("sleep");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("snap");
  });

  it("переносимая вещь: lostpointercapture снимает перетаскивание, вещь остаётся на месте", async () => {
    await open("dom");
    root.querySelector<HTMLElement>(".dm-prop--toybox")!.click();
    await vi.advanceTimersByTimeAsync(60);
    const toy = root.querySelector<HTMLElement>(".dm-carry")!;
    const leftBefore = toy.style.left;
    toy.dispatchEvent(pe("pointerdown", 1, 0, 0));
    toy.dispatchEvent(pe("pointermove", 1, 120, -60));
    expect(toy.classList.contains("is-dragging")).toBe(true);
    toy.dispatchEvent(pe("lostpointercapture", 1, 120, -60));
    expect(toy.classList.contains("is-dragging")).toBe(false);
    expect(toy.style.transform).toBe("");
    expect(toy.style.left).toBe(leftBefore);
    toy.dispatchEvent(pe("pointerdown", 2, 0, 0));
    toy.dispatchEvent(pe("pointermove", 2, 30, 0));
    expect(toy.classList.contains("is-dragging")).toBe(true);
    toy.dispatchEvent(pe("pointerup", 2, 30, 0));
  });

  it("спящий герой пускает zzz каждые 1400 мс, даже при reduced motion", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await open("dom");
    const ryzhik = charNode("ryzhik");
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("pointerup", 1, 1000, -200));
    expect(root.querySelectorAll(".dm-fx")).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelectorAll(".dm-fx").length).toBeGreaterThanOrEqual(1);
    await vi.advanceTimersByTimeAsync(1400);
    expect(root.querySelectorAll(".dm-fx").length).toBeGreaterThanOrEqual(1);
  });

  it("ящик с игрушками выдаёт переносимые вещи; больше MAX_CARRY = 8 не бывает", async () => {
    await open("dom");
    const toybox = root.querySelector<HTMLElement>(".dm-prop--toybox")!;
    for (let i = 0; i < 9; i++) {
      toybox.click();
      await vi.advanceTimersByTimeAsync(40);
    }
    const carries = [...root.querySelectorAll(".dm-carry")];
    expect(carries).toHaveLength(8);
    // Порядок игрушек: кубик, машинка, мячик… — первая (кубик) вытеснена девятой.
    expect(carries.map((c) => c.getAttribute("aria-label"))).toEqual([
      "Машинка", "Мячик", "Кубик", "Машинка", "Мячик", "Кубик", "Машинка", "Мячик",
    ]);
  });

  it("яблоко, брошенное Рыжику, съедается с сердечками и новой находкой", async () => {
    await open("sad");
    root.querySelector<HTMLElement>(".dm-prop--appletree")!.click();
    await vi.advanceTimersByTimeAsync(60);
    const apple = root.querySelector<HTMLElement>(".dm-carry")!;
    expect(apple.getAttribute("aria-label")).toBe("Яблоко");
    const x = (parseFloat(apple.style.left) / 100) * 1600 + 55;
    const y = (parseFloat(apple.style.top) / 100) * 1000 + 110;
    // Рыжик стоит в (980, 930): цель — (980, 900), внутри его силуэта.
    const dx = 980 - x;
    const dy = 955 - y;
    apple.dispatchEvent(pe("pointerdown", 1, 0, 0));
    apple.dispatchEvent(pe("pointermove", 1, dx, dy));
    apple.dispatchEvent(pe("pointerup", 1, dx, dy));
    await microtasks();
    expect(root.querySelectorAll(".dm-carry")).toHaveLength(0);
    expect(charNode("ryzhik").querySelector(".dm-bubble")?.textContent).toBe("Моё любимое!");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("yum");
    expect(await gameFinds("domik").load()).toContain("fav:ryzhik");
  });

  it("позиции героев запоминаются при возврате в сцену", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("pointerup", 1, 1000, -200));
    go("#/domik/");
    expect(root.querySelector(".dm-world")).toBeNull();
    go("#/domik/dom");
    await microtasks();
    const back = charNode("ryzhik");
    expect(back.dataset.pose).toBe("sleep");
    expect(back.style.top).toBe("43%");
  });

  it("после паузы в 7 с незакрытый предмет зовёт подсветкой is-calling", async () => {
    await open("dom");
    expect(root.querySelector(".is-calling")).toBeNull();
    await vi.advanceTimersByTimeAsync(7000);
    await microtasks();
    const calling = root.querySelectorAll<HTMLElement>(".dm-prop.is-calling");
    expect(calling.length).toBe(1);
    // Тап по зовущему предмету снимает подсветку.
    calling[0]!.click();
    expect(calling[0]!.classList.contains("is-calling")).toBe(false);
  });

  it("уход со сцены, пока читалось хранилище, не ставит is-calling и не бросает ошибок", async () => {
    await open("dom");
    const props = [...root.querySelectorAll<HTMLElement>(".dm-prop")];
    // Таймер паузы срабатывает, finds.load() ещё в промисе — и тут сцена уходит.
    vi.advanceTimersByTime(7000);
    go("#/domik/");
    await microtasks();
    expect(root.querySelector(".dm-world")).toBeNull();
    for (const p of props) expect(p.classList.contains("is-calling")).toBe(false);
    expect(root.querySelectorAll(".is-calling")).toHaveLength(0);
    // И через 30 с ничего не оживает.
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    for (const p of props) expect(p.classList.contains("is-calling")).toBe(false);
  });

  it("смена сцены убирает прежний мир и его таймеры", async () => {
    await open("dom");
    const oldWorld = root.querySelector<HTMLElement>(".dm-world--dom")!;
    const oldProps = [...oldWorld.querySelectorAll<HTMLElement>(".dm-prop")];
    // У часов есть отложенный «динь» через 400 мс — он не должен догнать новую сцену.
    root.querySelector<HTMLElement>(".dm-prop--clock")!.click();
    go("#/domik/sad");
    await microtasks();
    expect(oldWorld.isConnected).toBe(false);
    expect(root.querySelectorAll(".dm-world")).toHaveLength(1);
    expect(root.querySelector(".dm-world--sad")).not.toBeNull();
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.tone).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalledWith("ding");
    for (const p of oldProps) expect(p.classList.contains("is-calling")).toBe(false);
    expect(oldWorld.querySelectorAll(".dm-fx")).toHaveLength(0);
  });

  it("уход сразу после первой комнаты снимает таймер подсказки", async () => {
    localStorage.removeItem(FINDS_KEY);
    await openList();
    go("#/domik/dom");
    await microtasks();
    expect(root.querySelector(".hint")?.textContent).toContain("Вверху ждёт задание");
    stop!();
    stop = undefined;
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(5000);
    expect(vi.getTimerCount()).toBe(0);
    expect(root.querySelector(".hint")).toBeNull();
  });

  it("dispose из mount: сцена удалена, таймеры очищены, через 30 с нет активности", async () => {
    await open("dom");
    root.querySelector<HTMLElement>(".dm-prop--clock")!.click(); // отложенные «динь» и эффекты
    await vi.advanceTimersByTimeAsync(100);
    stop!();
    stop = undefined;
    expect(root.querySelector(".dm-world")).toBeNull();
    expect(root.querySelector(".game--domik")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    vi.mocked(audio.tone).mockClear();
    vi.mocked(audio.say).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.mocked(audio.tone)).not.toHaveBeenCalled();
    expect(vi.mocked(audio.say)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion: эффекты .dm-fx не появляются, сцена играется", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await open("sad");
    root.querySelector<HTMLElement>(".dm-prop--appletree")!.click();
    root.querySelector<HTMLElement>(".dm-prop--flowerbed")!.click();
    root.querySelector<HTMLElement>(".dm-prop--birdhouse")!.click();
    // Реакции и находки при этом работают.
    const bubbles = [...root.querySelectorAll(".dm-bubble--free")].map((n) => n.textContent);
    expect(bubbles).toContain("Цветы!");
    expect(bubbles).toContain("Чик-чирик!");
    await vi.advanceTimersByTimeAsync(2000);
    expect(root.querySelectorAll(".dm-fx")).toHaveLength(0);
    expect(root.querySelectorAll(".dm-firefly")).toHaveLength(0);
    expect(await gameFinds("domik").load()).toContain("sad:appletree");
  });
});
