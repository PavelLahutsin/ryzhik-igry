/**
 * «Домик Рыжика» — задания на сцене: панель, подсветка цели, посадка и
 * угощение нажатием, радость Рыжика, праздник в конце комнаты, переход
 * в следующую комнату, свободная игра и уборка таймеров при уходе.
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Настоящий setTimeout: динамические импорты комнат требуют реальных уступок.
const realSetTimeout = globalThis.setTimeout;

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
import { allFinds, SCENE_META } from "./meta";
import { questFindId } from "./quests";

async function microtasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

/** Даёт загрузиться комнате и полностью отработать таймерам приложения. */
async function flush(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await new Promise<void>((r) => realSetTimeout(r, 10));
    await microtasks();
    await vi.advanceTimersByTimeAsync(50);
  }
}

const pe = (type: string, pointerId: number, x = 0, y = 0): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), { pointerId, clientX: x, clientY: y }) as unknown as PointerEvent;

const RECT = { left: 0, top: 0, right: 1600, bottom: 1000, width: 1600, height: 1000, x: 0, y: 0, toJSON: () => RECT };
const FINDS_KEY = "ryzhik-igry:domik:found";
const TOTAL = allFinds().length;
const NAMES: Record<string, string> = { ryzhik: "Рыжик", mama: "Мама", papa: "Папа", belka: "Белочка", ezhik: "Ёжик", mishka: "Мишка" };

describe("«Домик Рыжика» — задания на сцене", () => {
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

  async function open(sceneId: string, found: string[] = ["night"]): Promise<void> {
    localStorage.setItem(FINDS_KEY, JSON.stringify(found));
    history.replaceState(null, "", `#/domik/${sceneId}`);
    root = document.body.appendChild(document.createElement("div"));
    stop = mount(root);
    await flush();
    expect(root.querySelector(`.dm-world--${sceneId}`)).not.toBeNull();
  }

  function go(hash: string): void {
    history.replaceState(null, "", hash);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }

  const panel = (): HTMLButtonElement => root.querySelector<HTMLButtonElement>(".dm-quest")!;
  const step = (): string => panel().querySelector(".dm-quest__step")!.textContent!;
  const text = (): string => panel().querySelector(".dm-quest__text")!.textContent!;
  const goLabel = (): string => panel().querySelector(".dm-quest__go")!.textContent!;
  const dots = (): number => panel().querySelectorAll(".dm-quest__dot.is-on").length;
  const prop = (id: string): HTMLElement => root.querySelector<HTMLElement>(`.dm-prop--${id}`)!;
  const charNode = (id: string): HTMLElement =>
    [...root.querySelectorAll<HTMLElement>(".dm-char")].find((n) => n.getAttribute("aria-label") === NAMES[id])!;
  const scoreText = (): string => root.querySelector(".dm-score")!.textContent!;
  const card = (): HTMLElement | null => root.querySelector(".dm-done");
  const cardButton = (label: string): HTMLButtonElement =>
    [...root.querySelectorAll<HTMLButtonElement>(".dm-done button")].find((b) => b.textContent === label)!;

  /** Нажатие на место: Рыжик подбегает (420 мс) и задание празднуется (1600 мс). */
  async function tapSeat(id: string): Promise<void> {
    prop(id).click();
    await vi.advanceTimersByTimeAsync(420);
  }
  async function nextQuest(): Promise<void> {
    await vi.advanceTimersByTimeAsync(1600);
  }
  const dragToBed = async (): Promise<void> => {
    const ryzhik = charNode("ryzhik");
    ryzhik.dispatchEvent(pe("pointerdown", 1, 0, 0));
    ryzhik.dispatchEvent(pe("pointermove", 1, 1000, -200));
    ryzhik.dispatchEvent(pe("pointerup", 1, 1000, -200));
    await microtasks();
  };
  /** Короткое касание героя: freeDrag отличает его от перетаскивания. */
  const tapChar = async (id: string): Promise<void> => {
    const node = charNode(id);
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointerup", 1, 0, 0));
    await microtasks();
  };

  /** Вся цепочка «Дома тепло»: кровать, игрушка, торшер и радио. */
  async function finishDom(): Promise<void> {
    await tapSeat("bed");
    await nextQuest();
    prop("toybox").click();
    await vi.advanceTimersByTimeAsync(60);
    await tapChar("ryzhik");
    await nextQuest();
    prop("lamp").click();
    prop("radio").click();
    await nextQuest();
  }

  it("панель показывает номер шага, звёздочки, текст задания и кнопку цели", async () => {
    await open("dom");
    expect(step()).toBe("1/3");
    expect(text()).toContain("кровать");
    expect(goLabel()).toBe("Где?");
    expect(dots()).toBe(0);
    expect(panel().getAttribute("aria-label")).toContain("Задание 1 из 3");
    // Панель стоит над миром, а не поверх героев.
    expect(panel().parentElement).toBe(root.querySelector(".dm-stage"));
    expect(root.querySelector(".dm-scroll")!.previousElementSibling).toBe(panel());
  });

  it("нажатие на панель подсвечивает цель и показывает подсказку", async () => {
    await open("dom");
    expect(root.querySelector(".is-target")).toBeNull();
    panel().click();
    expect(prop("bed").classList.contains("is-target")).toBe(true);
    expect(root.querySelector(".dm-bubble--free")?.textContent).toBe("Кровать");
    await vi.advanceTimersByTimeAsync(2600);
    expect(prop("bed").classList.contains("is-target")).toBe(false);
  });

  it("нажатие на кровать: Рыжик подбегает, засыпает, радуется и задание выполнено", async () => {
    await open("dom");
    const ryzhik = charNode("ryzhik");
    prop("bed").click();
    expect(ryzhik.classList.contains("is-moving")).toBe(true);
    expect(ryzhik.dataset.pose).toBe("stand");
    await vi.advanceTimersByTimeAsync(420);
    expect(ryzhik.classList.contains("is-moving")).toBe(false);
    expect(ryzhik.dataset.pose).toBe("sleep");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("snap");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("note");
    expect(ryzhik.querySelector(".dm-bubble")?.textContent).toBe("Баю-бай…");
    expect(root.querySelectorAll(".dm-fx").length).toBeGreaterThan(0);
    expect(text()).toBe("Баю-бай…");
    expect(dots()).toBe(1);
    expect(await gameFinds("domik").load()).toContain(questFindId("dom-1"));
    // Задания не входят в счёт сюрпризов.
    expect(scoreText()).toBe(`✦ 2/${TOTAL}`); // ночь и seat:bed
    await nextQuest();
    expect(step()).toBe("2/3");
    expect(text()).toContain("ящик с игрушками");
  });

  it("перетаскивание Рыжика на кровать выполняет то же задание", async () => {
    await open("dom");
    await dragToBed();
    expect(charNode("ryzhik").dataset.pose).toBe("sleep");
    expect(await gameFinds("domik").load()).toContain(questFindId("dom-1"));
    await nextQuest();
    expect(step()).toBe("2/3");
  });

  it("игрушка достаётся Рыжику нажатием на него, и вечер наступает после торшера и радио", async () => {
    await open("dom");
    await tapSeat("bed");
    await nextQuest();
    prop("toybox").click();
    await vi.advanceTimersByTimeAsync(60);
    expect(text()).toContain("Дай игрушку Рыжику");
    expect(root.querySelectorAll(".dm-carry")).toHaveLength(1);
    await tapChar("ryzhik");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("boing");
    expect(text()).toBe("Ура! Играем!");
    expect(charNode("ryzhik").querySelector(".dm-char__body")!.classList.contains("is-hop")).toBe(true);
    await nextQuest();
    expect(step()).toBe("3/3");
    expect(text()).toContain("торшер");
    prop("lamp").click();
    expect(text()).toContain("радио");
    prop("radio").click();
    expect(text()).toBe("Получилось! Уютный вечер!");
    expect(charNode("ryzhik").querySelector(".dm-char__body")!.classList.contains("is-dancing")).toBe(true);
    await nextQuest();
    expect(card()).not.toBeNull();
  });

  it("все три задания комнаты: праздник, три кнопки и переход в следующую комнату", async () => {
    await open("dom");
    await finishDom();
    expect(card()).not.toBeNull();
    expect(root.querySelector(".dm-done .praise__title")?.textContent).toBe("Все задания в комнате выполнены!");
    expect([...root.querySelectorAll(".dm-done button")].map((b) => b.textContent)).toEqual([
      "Следующая комната →",
      "Играть свободно",
      "Ещё раз",
    ]);
    expect(dots()).toBe(3);
    expect(text()).toBe("Все задания выполнены!");
    expect(goLabel()).toBe("Ещё раз");
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("win");
    const list = await gameFinds("domik").load();
    for (const id of ["dom-1", "dom-2", "dom-3"]) expect(list).toContain(questFindId(id));

    cardButton("Следующая комната →").click();
    expect(location.hash).toBe("#/domik/sad");
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    await flush();
    expect(root.querySelector(".dm-world--sad")).not.toBeNull();
    expect(root.querySelector(".dm-done")).toBeNull();
    expect(step()).toBe("1/3");
    expect(text()).toContain("качели");
  });

  it("«Играть свободно» закрывает праздник, и комната остаётся играбельной", async () => {
    await open("dom");
    await finishDom();
    cardButton("Играть свободно").click();
    expect(card()).toBeNull();
    expect(panel().classList.contains("is-free")).toBe(true);
    expect(text()).toContain("Играй свободно");
    expect(goLabel()).toBe("Задания");
    prop("storybook").click();
    const bubbles = [...root.querySelectorAll(".dm-bubble--free")].map((n) => n.textContent);
    expect(bubbles).toContain("Листаем!");
    // Задания больше не считаются, но вернуться к ним можно.
    panel().click();
    expect(panel().classList.contains("is-free")).toBe(false);
    expect(text()).toBe("Все задания выполнены!");
  });

  it("«Ещё раз» начинает цепочку заново и убирает только задания этой комнаты", async () => {
    await open("dom");
    prop("storybook").click();
    await finishDom();
    cardButton("Ещё раз").click();
    await microtasks();
    expect(card()).toBeNull();
    expect(step()).toBe("1/3");
    expect(dots()).toBe(0);
    expect(text()).toContain("кровать");
    const list = await gameFinds("domik").load();
    expect(list).not.toContain(questFindId("dom-1"));
    expect(list).toContain("dom:storybook");
    expect(list).toContain("seat:bed");
    // Игру заново можно пройти.
    await tapSeat("bed");
    expect(await gameFinds("domik").load()).toContain(questFindId("dom-1"));
  });

  it("выполненные задания сохраняются: при возврате в комнату панель показывает 3/3", async () => {
    await open("dom");
    await finishDom();
    go("#/domik/");
    await microtasks();
    go("#/domik/dom");
    await flush();
    expect(step()).toBe("3/3");
    expect(dots()).toBe(3);
    expect(text()).toBe("Все задания выполнены!");
    expect(card()).toBeNull();
    // Ночь, кровать, ящик, торшер и радио — сюрпризы, найденные по пути.
    expect(scoreText()).toBe(`✦ 5/${TOTAL}`);
  });

  it("старые находки не мешают: сюрпризы считаются отдельно от заданий", async () => {
    await open("dom", ["night", "dom:lamp", "seat:bed", "fav:ryzhik"]);
    expect(scoreText()).toBe(`✦ 4/${TOTAL}`);
    expect(step()).toBe("1/3");
    await open("dom", ["night", questFindId("dom-1"), questFindId("dom-2"), questFindId("dom-3")]);
    expect(scoreText()).toBe(`✦ 1/${TOTAL}`);
    expect(text()).toBe("Все задания выполнены!");
  });

  it("сад: качели, яблочко для Рыжика и клумба — три задания до конца", async () => {
    await open("sad");
    expect(text()).toContain("качели");
    await tapSeat("swing");
    expect(charNode("ryzhik").dataset.pose).toBe("swing");
    expect(text()).toBe("Ух ты-ы! Кач-кач!");
    await nextQuest();
    expect(step()).toBe("2/3");
    // Пока яблока нет, подсказка ведёт к яблоне.
    panel().click();
    expect(prop("appletree").classList.contains("is-target")).toBe(true);
    prop("appletree").click();
    await vi.advanceTimersByTimeAsync(60);
    expect(text()).toContain("Угости Рыжика");
    panel().click();
    expect(charNode("ryzhik").classList.contains("is-target")).toBe(true);
    await tapChar("ryzhik");
    expect(root.querySelectorAll(".dm-carry")).toHaveLength(0);
    expect(vi.mocked(audio.play)).toHaveBeenCalledWith("yum");
    expect(text()).toBe("Ням-ням! Спасибо!");
    expect(charNode("ryzhik").querySelector(".dm-char__body")!.classList.contains("is-chew")).toBe(true);
    await nextQuest();
    expect(step()).toBe("3/3");
    prop("can").click();
    expect(text()).toContain("клумбу");
    prop("flowerbed").click();
    await nextQuest();
    expect(card()).not.toBeNull();
    const list = await gameFinds("domik").load();
    for (const id of ["sad-1", "sad-2", "sad-3"]) expect(list).toContain(questFindId(id));
  });

  it("лес: пенёк, черника для Мишки, дуб и лягушка — три задания до конца", async () => {
    await open("les");
    await tapSeat("stump");
    expect(charNode("ryzhik").dataset.pose).toBe("sit");
    await nextQuest();
    prop("bush").click();
    await vi.advanceTimersByTimeAsync(60);
    expect(text()).toContain("Мишку");
    await tapChar("mishka");
    expect(root.querySelectorAll(".dm-carry")).toHaveLength(0);
    // Черника — любимая еда Мишки, а радуется за задание Рыжик.
    expect(charNode("mishka").querySelector(".dm-bubble")?.textContent).toBe("Моё любимое!");
    expect(charNode("ryzhik").querySelector(".dm-bubble")?.textContent).toBe("Ням-ням! Спасибо!");
    await nextQuest();
    expect(step()).toBe("3/3");
    prop("oak").click();
    expect(text()).toContain("лягушку");
    prop("frog").click();
    await nextQuest();
    expect(card()).not.toBeNull();
    cardButton("Следующая комната →").click();
    expect(location.hash).toBe("#/domik/rechka");
  });

  it("чердак: ночь кнопкой сверху, лампа и подзорная труба", async () => {
    await open("cherdak");
    await tapSeat("atticCase");
    await nextQuest();
    expect(step()).toBe("2/3");
    expect(text()).toContain("ночь");
    panel().click();
    expect(root.querySelector(".dm-night-btn")!.classList.contains("is-target")).toBe(true);
    root.querySelector<HTMLButtonElement>(".dm-night-btn")!.click();
    await microtasks();
    expect(text()).toContain("лампу");
    prop("atticLamp").click();
    expect(text()).toContain("трубу");
    prop("atticScope").click();
    expect(text()).toBe("Светло! Всё видно!");
    await nextQuest();
    expect(step()).toBe("3/3");
    await vi.advanceTimersByTimeAsync(2600);
    expect(root.querySelector(".dm-night-btn")!.classList.contains("is-target")).toBe(false);
  });

  it("веранда: плетёное кресло нажимается, хотя нарисовано на фоне", async () => {
    await open("veranda");
    expect(text()).toContain("кресло");
    const wicker = prop("wicker");
    expect(wicker.getAttribute("role")).toBe("button");
    expect(wicker.getAttribute("aria-label")).toBe("Плетёное кресло");
    await tapSeat("wicker");
    expect(charNode("ryzhik").dataset.pose).toBe("sit");
    expect(await gameFinds("domik").load()).toContain(questFindId("veranda-1"));
    await nextQuest();
    expect(text()).toContain("зёрнышки");
    prop("seedtray").click();
    expect(text()).toContain("(1/2)");
    prop("seedtray").click();
    await nextQuest();
    expect(step()).toBe("3/3");
  });

  it("уход во время задания убирает панель, таймеры и звук", async () => {
    await open("dom");
    prop("bed").click();
    await vi.advanceTimersByTimeAsync(100);
    panel().click();
    stop!();
    stop = undefined;
    expect(root.querySelector(".dm-quest")).toBeNull();
    expect(root.querySelector(".dm-world")).toBeNull();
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

  it("уход сразу после праздника не оставляет таймеров и карточки", async () => {
    await open("dom");
    await finishDom();
    expect(card()).not.toBeNull();
    stop!();
    stop = undefined;
    expect(root.querySelector(".dm-done")).toBeNull();
    expect(root.querySelector(".dm-quest")).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
    vi.mocked(audio.play).mockClear();
    await vi.advanceTimersByTimeAsync(30_000);
    expect(vi.mocked(audio.play)).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("смена комнаты убирает прежнюю панель и подсветку цели", async () => {
    await open("dom");
    panel().click();
    expect(prop("bed").classList.contains("is-target")).toBe(true);
    go("#/domik/sad");
    await flush();
    expect(root.querySelectorAll(".dm-quest")).toHaveLength(1);
    expect(root.querySelector(".dm-prop--bed")).toBeNull();
    expect(step()).toBe("1/3");
    expect(text()).toContain("качели");
  });

  it("во всех девяти комнатах нажатие на место сажает Рыжика и выполняет первое задание", async () => {
    for (const scene of SCENE_META) {
      const seat = scene.seats[0]!;
      await open(scene.id);
      expect(text(), scene.id).toContain("Рыжика");
      const target = prop(seat.id);
      expect(target.getAttribute("role"), `${scene.id}:${seat.id}`).toBe("button");
      await tapSeat(seat.id);
      expect(charNode("ryzhik").dataset.pose, `${scene.id}:${seat.id}`).toBe(seat.pose);
      expect(await gameFinds("domik").load(), scene.id).toContain(questFindId(`${scene.id}-1`));
      stop!();
      stop = undefined;
      root.remove();
      await microtasks();
    }
  });

  it("при reduced motion задания играются: реакции и находки есть, искр нет", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    await open("dom");
    await tapSeat("bed");
    expect(root.querySelectorAll(".dm-fx")).toHaveLength(0);
    expect(charNode("ryzhik").dataset.pose).toBe("sleep");
    expect(await gameFinds("domik").load()).toContain(questFindId("dom-1"));
    await nextQuest();
    expect(step()).toBe("2/3");
  });
});
