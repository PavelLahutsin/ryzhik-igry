import type { CountLevel, MoreLevel } from "./levels";

const C = (id: string, title: string, things: CountLevel["things"], min: number, max: number, options: 2 | 3 | 4, layout: CountLevel["layout"], rounds: number, ask: string, done: string): CountLevel => ({
  id: `s${id}`,
  world: "skolko",
  mode: "count",
  title,
  things,
  min,
  max,
  options,
  layout,
  mixKinds: things.length > 1,
  rounds,
  ask,
  done,
});

const M = (id: string, title: string, want: "more" | "less", pairs: [number, number][], things: MoreLevel["things"], bigFew: boolean, done: string): MoreLevel => ({
  id: `s${id}`,
  world: "bolshe",
  mode: "more",
  title,
  want,
  pairs,
  things,
  same: things.length === 1,
  bigFew,
  ask: want === "more" ? "Где больше? Нажми!" : "Где меньше? Нажми!",
  done,
});

/** Extra counting boards after the first «Сколько?» set. */
export const COUNT_EXTRA: CountLevel[] = [
  C("c19", "Носочки на верёвке", ["sock"], 5, 10, 4, "row", 6, "Посчитай носочки и нажми ответ.", "Получилось!"),
  C("c20", "Конфеты к празднику", ["candy"], 5, 10, 4, "dice", 6, "Сколько конфет? Нажми ответ.", "Ура!"),
  C("c21", "Черника и клубника", ["blueberry", "strawberry"], 6, 10, 4, "scatter", 6, "Сколько всего ягод? Нажми ответ.", "Здорово!"),
];

/** Extra «Где больше?» boards, still a gentle step up. */
export const MORE_EXTRA: MoreLevel[] = [
  M("g16", "Носочки и пуговицы", "less", [[8, 9], [9, 8], [7, 8], [8, 7]], ["sock", "button"], true, "Получилось!"),
  M("g17", "Конфеты и звёздочки", "less", [[8, 9], [9, 8], [9, 10], [10, 9]], ["candy", "star"], true, "Ура!"),
  M("g18", "Где ягод меньше?", "less", [[9, 10], [10, 9], [8, 9], [9, 8]], ["blueberry", "strawberry"], true, "Здорово!"),
];
