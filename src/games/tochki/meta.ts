/**
 * Lightweight level metadata for «По точкам»: enough for the level picker,
 * the captions and «Продолжить» without loading any dot coordinates. The heavy
 * per-world payloads live in levels-<world>.ts and load on demand.
 */
import type { LevelInfo } from "../../shared/levelgame";
import type { CountRule, Pt } from "./logic";

export type Alive = "glow" | "spin" | "bounce" | "swim" | "flutter" | "drive" | "smoke" | "sway" | "rock" | "launch" | "beat";

/**
 * How the dots are labelled: 1, 2, 3… (default), backwards from N, by 2s /
 * 5s / 10s, or by the alphabet А, Б, В…
 */
export type Count = CountRule;

export type DotPicture = LevelInfo & {
  dots: Pt[];
  count?: Count;
  /** Fill colour of the joined shape. */
  color: string;
  /** Details drawn over the shape when it is done (eyes, windows …). */
  details: string;
  alive: Alive;
  done: string;
};

export const worlds = [
  { id: "ten", title: "Считаем до 10", color: "#ffb23f" },
  { id: "more", title: "Дальше 10", color: "#7cc46a" },
  { id: "fun", title: "Весёлые картинки", color: "#6db3d4" },
  { id: "down", title: "Считаем назад", color: "#e8708a" },
  { id: "skip", title: "Через одну и пятёрками", color: "#b58be8" },
  { id: "abc", title: "По алфавиту", color: "#3fae6a" },
  { id: "big", title: "Много точек", color: "#e8463a" },
];

/** Worlds go from easy to hard (tests check the mean difficulty rises world by world). */
export const WORLD_ORDER = ["ten", "more", "fun", "down", "skip", "abc", "big"];

/** What the picker needs before the world's dots arrive: `n` is the dot count. */
export type LevelMeta = LevelInfo & { count?: Count; color: string; n: number };

export const LEVEL_META: LevelMeta[] = [
  { id: "t1", title: "Кристаллик", world: "ten", color: "#6fd0e8", n: 5 },
  { id: "t2", title: "Кораблик", world: "ten", color: "#f2a65a", n: 7 },
  { id: "t3", title: "Машинка", world: "ten", color: "#e8463a", n: 8 },
  { id: "t4", title: "Котик", world: "ten", color: "#ff9d4a", n: 9 },
  { id: "t5", title: "Домик", world: "ten", color: "#ffe0a8", n: 8 },
  { id: "t6", title: "Звёздочка", world: "ten", color: "#ffd54a", n: 10 },
  { id: "t7", title: "Рыбка", world: "ten", color: "#ff8a3d", n: 10 },
  { id: "s1", title: "Флажок", world: "ten", color: "#ff8277", n: 8 },
  { id: "s13", title: "Кубик", world: "ten", color: "#ffc56d", n: 8 },
  { id: "s3", title: "Мороженое", world: "ten", color: "#ffabc4", n: 10 },
  { id: "s14", title: "Ведёрко", world: "ten", color: "#72d5cc", n: 10 },
  { id: "s15", title: "Груша", world: "ten", color: "#d4e877", n: 10 },
  { id: "s33", title: "Долька арбуза", world: "ten", color: "#57b96b", n: 9 },
  { id: "s34", title: "Сапожок", world: "ten", color: "#ffd05c", n: 8 },
  { id: "s43", title: "Лимон", world: "ten", color: "#ffd348", n: 10 },
  { id: "s44", title: "Шортики", world: "ten", color: "#ff9464", n: 7 },
  { id: "t8", title: "Ракета", world: "more", color: "#e9eef5", n: 11 },
  { id: "t9", title: "Тюльпан", world: "more", color: "#e8708a", n: 13 },
  { id: "t10", title: "Ёлочка", world: "more", color: "#4f9a4a", n: 15 },
  { id: "t11", title: "Сердечко", world: "more", color: "#ef5b6b", n: 16 },
  { id: "t12", title: "Бабочка", world: "more", color: "#b58be8", n: 16 },
  { id: "s2", title: "Конфетка", world: "more", color: "#ff98bb", n: 12 },
  { id: "s4", title: "Зайка", world: "more", color: "#c2aff7", n: 14 },
  { id: "s16", title: "Улитка", world: "more", color: "#f6ce83", n: 14 },
  { id: "s17", title: "Ракушка", world: "more", color: "#ffb5a0", n: 14 },
  { id: "s5", title: "Черепаха", world: "more", color: "#9edc84", n: 16 },
  { id: "s18", title: "Божья коровка", world: "more", color: "#ff7c70", n: 16 },
  { id: "s35", title: "Гитара", world: "more", color: "#f3ad58", n: 16 },
  { id: "s36", title: "Ключик", world: "more", color: "#f6bd46", n: 16 },
  { id: "s45", title: "Шапка", world: "more", color: "#f58a64", n: 15 },
  { id: "s46", title: "Кувшин", world: "more", color: "#ef9456", n: 16 },
  { id: "s55", title: "Лопатка", world: "more", color: "#ff9147", n: 16 },
  { id: "s56", title: "Настольная лампа", world: "more", color: "#ffb948", n: 12 },
  { id: "t13", title: "Грибок", world: "fun", color: "#e8463a", n: 11 },
  { id: "t14", title: "Зонтик", world: "fun", color: "#6db3d4", n: 12 },
  { id: "f1", title: "Чайник", world: "fun", color: "#6db3d4", n: 17 },
  { id: "f2", title: "Самолёт", world: "fun", color: "#f2f2f2", n: 18 },
  { id: "s21", title: "Кактус в горшке", world: "fun", color: "#8bd496", n: 14 },
  { id: "s20", title: "Воздушный змей", world: "fun", color: "#ffbe67", n: 15 },
  { id: "s6", title: "Сова", world: "fun", color: "#c29aee", n: 18 },
  { id: "s19", title: "Медуза", world: "fun", color: "#d8b4fa", n: 18 },
  { id: "s37", title: "Банан", world: "fun", color: "#ffdb55", n: 16 },
  { id: "s38", title: "Лейка", world: "fun", color: "#6bc8be", n: 15 },
  { id: "s47", title: "Лебедь", world: "fun", color: "#ffbe98", n: 18 },
  { id: "s48", title: "Молоточек", world: "fun", color: "#f4a351", n: 13 },
  { id: "s53", title: "Кусочек пиццы", world: "fun", color: "#ffc84d", n: 14 },
  { id: "s54", title: "Платье", world: "fun", color: "#ff8296", n: 18 },
  { id: "d2", title: "Колокольчик", world: "down", count: "down", color: "#ffd54a", n: 10 },
  { id: "d1", title: "Салют", world: "down", count: "down", color: "#ff6fa5", n: 12 },
  { id: "d3", title: "Снеговик", world: "down", count: "down", color: "#f4f8fc", n: 14 },
  { id: "s22", title: "Капелька", world: "down", count: "down", color: "#85dafa", n: 10 },
  { id: "s7", title: "Месяц", world: "down", count: "down", color: "#ffda72", n: 12 },
  { id: "s8", title: "Кружка", world: "down", count: "down", color: "#75cdef", n: 14 },
  { id: "s23", title: "Носок", world: "down", count: "down", color: "#ffad97", n: 14 },
  { id: "s24", title: "Утёнок", world: "down", count: "down", color: "#ffda70", n: 16 },
  { id: "s39", title: "Кекс", world: "down", count: "down", color: "#ffc0a3", n: 13 },
  { id: "s49", title: "Жёлудь", world: "down", count: "down", color: "#f4ad57", n: 16 },
  { id: "s57", title: "Молния", world: "down", count: "down", color: "#ffbf32", n: 12 },
  { id: "k1", title: "Листик", world: "skip", count: 2, color: "#7cc46a", n: 10 },
  { id: "k2", title: "Шарик", world: "skip", count: 2, color: "#e8463a", n: 12 },
  { id: "k3", title: "Кит", world: "skip", count: 5, color: "#5b8fd4", n: 12 },
  { id: "k4", title: "Тортик", world: "skip", count: 10, color: "#f7c6d4", n: 10 },
  { id: "s9", title: "Лягушка", world: "skip", count: 2, color: "#9cde78", n: 12 },
  { id: "s26", title: "Морковка", world: "skip", count: 2, color: "#ffa45d", n: 12 },
  { id: "s25", title: "Пингвин", world: "skip", count: 2, color: "#7899c9", n: 14 },
  { id: "s27", title: "Жираф", world: "skip", count: 5, color: "#ffd476", n: 20 },
  { id: "s40", title: "Клубничка", world: "skip", count: 2, color: "#f87578", n: 18 },
  { id: "s50", title: "Ананас", world: "skip", count: 2, color: "#ffc34f", n: 15 },
  { id: "a1", title: "Яблоко", world: "abc", count: "abc", color: "#e8463a", n: 10 },
  { id: "a2", title: "Птичка", world: "abc", count: "abc", color: "#ffb23f", n: 12 },
  { id: "a3", title: "Корона", world: "abc", count: "abc", color: "#ffd54a", n: 12 },
  { id: "a4", title: "Автобус", world: "abc", count: "abc", color: "#ffd54a", n: 15 },
  { id: "s28", title: "Варежка", world: "abc", count: "abc", color: "#ff99aa", n: 10 },
  { id: "s29", title: "Облачко", world: "abc", count: "abc", color: "#b4dcfa", n: 12 },
  { id: "s10", title: "Слон", world: "abc", count: "abc", color: "#93c2ed", n: 22 },
  { id: "s59", title: "Нотка", world: "abc", count: "abc", color: "#fa7f91", n: 16 },
  { id: "g1", title: "Солнышко", world: "big", color: "#ffc93c", n: 20 },
  { id: "g4", title: "Цветок", world: "big", color: "#e8708a", n: 20 },
  { id: "g2", title: "Паровозик", world: "big", color: "#4f9ad4", n: 21 },
  { id: "g3", title: "Ёжик", world: "big", color: "#a07a55", n: 22 },
  { id: "s11", title: "Замок", world: "big", color: "#ffc588", n: 26 },
  { id: "s30", title: "Вертолёт", world: "big", color: "#ffbc69", n: 26 },
  { id: "s31", title: "Осьминог", world: "big", color: "#f6a4bd", n: 28 },
  { id: "s12", title: "Динозаврик", world: "big", color: "#83d7ac", n: 30 },
  { id: "s32", title: "Лошадка", world: "big", color: "#eeb485", n: 30 },
  { id: "s41", title: "Трактор", world: "big", color: "#80bf68", n: 21 },
  { id: "s42", title: "Крабик", world: "big", color: "#ff906f", n: 29 },
  { id: "s51", title: "Грузовичок", world: "big", color: "#ffa14f", n: 21 },
  { id: "s52", title: "Петушок", world: "big", color: "#ffb654", n: 26 },
  { id: "s58", title: "Деталь пазла", world: "big", color: "#ff9161", n: 20 },
  { id: "s60", title: "Круассан", world: "big", color: "#ffba58", n: 22 },
  { id: "s61", title: "Пальма", world: "big", color: "#efa54e", n: 30 },
  { id: "s62", title: "Крокодильчик", world: "big", color: "#f6b648", n: 25 },
  { id: "z1", title: "Снежинка", world: "big", color: "#d7eefc", n: 24 },
  { id: "z2", title: "Варежка для Рыжика", world: "big", color: "#f27aa0", n: 18 },
  { id: "z3", title: "Санки", world: "big", color: "#e8463a", n: 20 },
  { id: "z4", title: "Подарок", world: "big", color: "#6db3d4", n: 22 },
  { id: "z5", title: "Звонкий колокольчик", world: "big", color: "#ffd54a", n: 20 },
  { id: "z6", title: "Зимняя шапка", world: "big", color: "#3a8fd4", n: 19 },
];
