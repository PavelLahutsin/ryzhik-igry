/** @vitest-environment jsdom */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { releases } from "./releases";
import { offerNews, showNews } from "./whats-new";

const key = "ryzhik-igry:whats-new";
const current = String(releases[0].version);
const view = document.createElement("div");
const offer = () => offerNews(view, () => {});

beforeEach(() => {
  localStorage.clear();
  view.replaceChildren();
  document.body.append(view);
});
afterEach(() => { view.remove(); vi.restoreAllMocks(); });

it("does not interrupt a newcomer, even after the first win", () => {
  localStorage.setItem("ryzhik-igry:music", "true");
  localStorage.setItem("ryzhik-igry:played", JSON.stringify({ opened: ["bukvy"] }));
  localStorage.setItem("ryzhik-igry:bukvy:progress", '{"stars":{},"completed":[]}');
  localStorage.setItem("ryzhik-igry:domik:found", "[]");
  expect(offer()).toBe(false);
  expect(localStorage.getItem(key)).toBe(current);
  localStorage.setItem("ryzhik-igry:bukvy:progress", '{"stars":{"d1":3}}');
  expect(offer()).toBe(false);
  expect(view.childElementCount).toBe(0);
});

it.each([
  ["ryzhik-igry:bukvy:progress", { completed: ["d1"] }],
  ["ryzhik-igry:mozaika:progress", { stars: { m1: 2 } }],
  ["ryzhik-kartinka:progress", { completed: ["1"] }],
  ["ryzhik-igry:domik:found", ["lamp"]],
  ["ryzhik:progress", { pictures: { fox: { status: "done" } } }],
  ["ryzhik-igry:stikery:picture", { items: [{ id: "sun" }] }],
] as const)("recognises existing progress in %s before writing a version", (name, value) => {
  localStorage.setItem("ryzhik-igry:other:progress", "bad json");
  localStorage.setItem(name, JSON.stringify(value));
  expect(offer()).toBe(true);
  expect(view.querySelector("dialog[open] h2")?.textContent).toBe("Что нового");
  expect(localStorage.getItem(key)).toBeNull();
});

it.each(["header button", ".btn--play"])("acknowledges via %s once, even with no remaining game saves", (selector) => {
  localStorage.setItem(key, String(Number(current) - 1));
  const done = vi.fn();
  expect(offerNews(view, done)).toBe(true);
  expect(view.querySelectorAll("section")).toHaveLength(1);
  view.querySelector<HTMLButtonElement>(selector)!.click();
  expect(done).toHaveBeenCalledOnce();
  expect(localStorage.getItem(key)).toBe(current);
  expect(offer()).toBe(false);
  expect(view.querySelector("dialog")).toBeNull();
});

it("does not acknowledge on navigation, allows manual review and never downgrades", () => {
  localStorage.setItem(key, "0");
  expect(offer()).toBe(true);
  view.remove();
  expect(document.querySelector("dialog")).toBeNull();
  expect(localStorage.getItem(key)).toBe("0");
  document.body.append(view);
  view.replaceChildren();
  expect(offer()).toBe(true);
  view.querySelector("dialog")!.dispatchEvent(new Event("cancel"));
  expect(offer()).toBe(false);
  localStorage.setItem(key, "9999");
  showNews(view);
  expect(view.querySelectorAll("section")).toHaveLength(releases.length);
  view.querySelector("button")!.click();
  expect(localStorage.getItem(key)).toBe("9999");
});

it("tells about the kitchen plate and the continue button in the newest release", () => {
  const newest = releases.find((r) => r.version === 2)!;
  expect(newest.version).toBeGreaterThan(releases.find((r) => r.version === 1)!.version);
  const text = newest.items.join(" ");
  expect(text).toMatch(/тарелк/);
  expect(text).toMatch(/Продолжить/);
  expect(newest.items.slice(0, 2).join(" ")).toMatch(/Размере и форме/);
});

it("stays usable without localStorage", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(offer()).toBe(false);
  showNews(view);
  view.querySelector("button")!.click();
  expect(view.childElementCount).toBe(0);
});

it("tells about the tap-to-cook kitchen, the domik quests and the home groups in v22", () => {
  const newest = releases[0]!;
  expect(newest.version).toBe(22);
  expect(newest.date).toBe("02.01.2027");
  const text = [newest.title, ...newest.items].join(" ");
  // «Кухня Рыжика»: посуда и еда нажатием, готовка, угощение, строка-подсказка.
  expect(text).toContain("Кухне");
  expect(text).toContain("без перетаскивания");
  expect(text).toContain("крупно");
  expect(text).toContain("Угостить!");
  expect(text).toContain("подсказка");
  expect(text).toContain("Как играть");
  expect(text).toContain("всё");
  // «Домик Рыжика»: задания во всех девяти комнатах и переход дальше.
  expect(text).toContain("Домике");
  expect(text).toContain("девяти комнат");
  expect(text).toContain("задания");
  expect(text).toContain("подсветится");
  expect(text).toContain("Следующая комната");
  // Главная: все пять групп разделов.
  expect(text).toContain("группам");
  for (const name of ["Зимние игры", "Домашние дела", "Умницы и умники", "Творчество", "Музыка и звуки"]) {
    expect(text).toContain(name);
  }
  expect(text).not.toMatch(/3[DdдД]/);
  // «Умницы и умники» — точное название раздела, а не похвала ребёнку.
  const clean = text.replace(/умницы и умники/giu, " ").toLowerCase();
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(clean).not.toContain(word);
  }
});

it("tells about new levels, winter coloring and a faster home in v21", () => {
  const newest = releases.find((r) => r.version === 21)!;
  expect(newest.version).toBe(21);
  expect(newest.date).toBe("31.12.2026");
  const text = [newest.title, ...newest.items].join(" ");
  expect(text).toContain("С Новым годом");
  expect(text).toContain("Повтори мелодию");
  expect(text).toContain("Раскраске");
  expect(text).toContain("ёлочку");
  expect(text).toContain("двадцать восемь новых");
  expect(text).toContain("без сети");
  expect(text).not.toMatch(/3[DdдД]/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells about the visual polish of games and shared screens in v20", () => {
  const newest = releases.find((r) => r.version === 20)!;
  expect(newest.version).toBe(20);
  expect(newest.date).toBe("24.12.2026");
  const text = [newest.title, ...newest.items].join(" ");
  for (const name of [
    "Кто так говорит?",
    "Повтори мелодию",
    "Лопни пузырики",
    "Лабиринте",
    "Мозаике",
    "Найди пару",
    "Разложи по корзинкам",
    "Одень Рыжика",
    "Размере и форме",
    "Картинке из наклеек",
    "Мире звуков",
    "Кто что ест?",
    "Кухне",
    "Домике",
    "Профессиях",
    "Зимних играх",
    "Стройке",
  ]) {
    expect(text).toContain(name);
  }
  expect(text).toContain("два ряда");
  expect(text).toContain("медальками");
  expect(text).toContain("Продолжить");
  expect(text).not.toMatch(/3[DdдД]/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells about the warm xylophone, real rhythm and familiar tunes in v19", () => {
  const newest = releases.find((r) => r.version === 19)!;
  expect(newest.version).toBe(19);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Повтори мелодию");
  expect(text).toContain("ксилофон");
  expect(text).toContain("ритм");
  for (const name of ["Звёздочка", "Два весёлых гуся", "Ода к радости"]) {
    expect(text).toContain(name);
  }
  expect(text).toMatch(/малыш/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells about faster loading of ten games, keyboard professii and kitchen retry in v18", () => {
  const newest = releases.find((r) => r.version === 18)!;
  expect(newest.version).toBe(18);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  for (const name of ["Мозаика", "Найди пару", "Одень Рыжика", "Рисовалка", "Тайная картинка", "Звери", "Тапни", "Стикеры", "Буквы", "Сортировка"]) {
    expect(text).toContain(name);
  }
  expect(text).toContain("быстрее");
  expect(text).toContain("клавиатуры");
  expect(text).toContain("Профессиях");
  expect(text).toContain("магазине");
  expect(text).toContain("Кухне");
  expect(text).toContain("Ещё раз");
  expect(text).toContain("чёткой");
});

it("tells about faster loading of six games, keyboard play and reliable sound in v17", () => {
  const newest = releases.find((r) => r.version === 17)!;
  expect(newest.version).toBe(17);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Профессии");
  expect(text).toContain("Тайной картинке");
  expect(text).toContain("Стройке");
  expect(text).toContain("клавиатуры");
  expect(text).toContain("Ещё раз");
});

it("tells about faster chunk loading, landscape raskraska and fixes in v16", () => {
  const newest = releases.find((r) => r.version === 16)!;
  expect(newest.version).toBe(16);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Раскраске");
  expect(text).toContain("Домике");
  expect(text).toContain("Рисуем по точкам");
});

it("tells about faster startup and fixes in five games and professii in v15", () => {
  const newest = releases.find((r) => r.version === 15)!;
  expect(newest.version).toBe(15);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Тайной картинке");
  expect(text).toContain("Профессиях");
});

it("tells about shared hardening, zveri and seven small games in v14", () => {
  const newest = releases.find((r) => r.version === 14)!;
  expect(newest.version).toBe(14);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Зверях");
  expect(text).toContain("Точках");
});

it("tells about the fixes across eight games in v13", () => {
  const newest = releases.find((r) => r.version === 13)!;
  expect(newest.version).toBe(13);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Сколько?");
  expect(text).toContain("Стройке");
});

it("tells about faster loading and fixes in risovalka", () => {
  const newest = releases.find((r) => r.version === 12)!;
  expect(newest.version).toBe(12);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Рисовалке");
  expect(text).toContain("быстрее");
});

it("tells about the smoother and safer raskraska", () => {
  const newest = releases.find((r) => r.version === 11)!;
  expect(newest.version).toBe(11);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Раскраске");
  expect(text).toContain("сохраняется");
});

it("tells about offline mode and faster loading", () => {
  const newest = releases.find((r) => r.version === 10)!;
  expect(newest.version).toBe(10);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("без интернета");
  expect(text).toContain("быстрее");
});

it("tells about the new «Лопни пузырики» game", () => {
  const newest = releases.find((r) => r.version === 9)!;
  expect(newest.version).toBe(9);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toContain("Лопни пузырики");
  expect(text).toContain("Облачко пузырей");
  expect(text).toContain("Поймай цвет");
  expect(text).toContain("Считай по порядку");
  expect(text).toContain("Рыжиком");
});

it("tells about the new «Повтори мелодию» game and icons", () => {
  const newest = releases.find((r) => r.version === 8)!;
  expect(newest.version).toBe(8);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toMatch(/Повтори мелодию/);
  expect(text).toMatch(/Послушать ещё/);
  expect(text).toMatch(/картинки/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells about the new «Кто так говорит?» game", () => {
  const newest = releases.find((r) => r.version === 7)!;
  expect(newest.version).toBe(7);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toMatch(/Кто так говорит\?/);
  expect(text).toMatch(/Послушать ещё/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells about the touch fix and the «?» button of the previous game", () => {
  const newest = releases.find((r) => r.version === 6)!;
  expect(newest.version).toBe(6);
  expect(newest.date).toBe("23.12.2026");
  const text = newest.items.join(" ");
  expect(text).toMatch(/касание/);
  expect(text).toMatch(/«\?»/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("tells that the dressed fox stays until Продолжить and pictures load first", () => {
  const newest = releases.find((r) => r.version === 5)!;
  expect(newest.version).toBe(5);
  expect(newest.date).toBe("18.12.2026");
  const text = newest.items.join(" ");
  expect(text).toMatch(/Одень Рыжика/);
  expect(text).toMatch(/Продолжить/);
  expect(text).toMatch(/нажмёшь/);
  for (const word of ["молодец", "умница", "мастер", "сыщик", "сынок"]) {
    expect(text.toLowerCase()).not.toContain(word);
  }
});

it("dates the newest release as ДД.ММ.ГГГГ and keeps versions strictly decreasing", () => {
  const newest = releases[0]! as { version: number; date?: string; title: string; items: string[] };
  expect(newest.date).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
  const [day, month, year] = newest.date!.split(".").map(Number);
  const parsed = new Date(Date.UTC(year!, month! - 1, day!));
  expect([parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate()]).toEqual([year, month, day]);
  expect(newest.title.trim().length).toBeGreaterThan(0);
  expect(newest.items.length).toBeGreaterThan(0);
  for (let i = 1; i < releases.length; i++) expect(releases[i - 1]!.version).toBeGreaterThan(releases[i]!.version);
});
