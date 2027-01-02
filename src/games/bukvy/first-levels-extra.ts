import type { FirstLetterLevel } from "./first-levels";

/** Extra «На какую букву?» rounds from words that already have pictures. */
export const FIRST_LETTER_EXTRA: FirstLetterLevel[] = [
  {
    id: "fl25",
    world: "fl-hard",
    title: "Зимние слова",
    rounds: [
      { word: "Шапка", options: ["Ш", "С", "Ж"], answer: "Ш" },
      { word: "Варежка", options: ["В", "Ф", "Б"], answer: "В" },
      { word: "Сапог", options: ["С", "Ш", "З"], answer: "С" },
      { word: "Ель", options: ["Е", "Ё", "И"], answer: "Е" },
    ],
  },
  {
    id: "fl26",
    world: "fl-hard",
    title: "Что есть дома?",
    rounds: [
      { word: "Чайник", options: ["Ч", "Ш", "Ц"], answer: "Ч" },
      { word: "Лампа", options: ["Л", "М", "Н"], answer: "Л" },
      { word: "Стул", options: ["С", "Ц", "Ш"], answer: "С" },
      { word: "Часы", options: ["Ч", "Щ", "Ш"], answer: "Ч" },
    ],
  },
  {
    id: "fl27",
    world: "fl-hard",
    title: "Вкусные слова",
    rounds: [
      { word: "Груша", options: ["Г", "К", "Х"], answer: "Г" },
      { word: "Морковка", options: ["М", "Н", "Л"], answer: "М" },
      { word: "Яблоко", options: ["Я", "А", "Е"], answer: "Я" },
      { word: "Банан", options: ["Б", "П", "В"], answer: "Б" },
    ],
  },
  {
    id: "fl28",
    world: "fl-hard",
    title: "Игрушки на полке",
    rounds: [
      { word: "Мишка", options: ["М", "Н", "Л"], answer: "М" },
      { word: "Машинка", options: ["М", "Ш", "Н"], answer: "М" },
      { word: "Кубик", options: ["К", "Г", "Х"], answer: "К" },
      { word: "Мячик", options: ["М", "Н", "Л"], answer: "М" },
    ],
  },
  {
    id: "fl29",
    world: "fl-hard",
    title: "Кораблик, листик, звезда и домик",
    rounds: [
      { word: "Кораблик", options: ["К", "Г", "Х"], answer: "К" },
      { word: "Листик", options: ["Л", "М", "Н"], answer: "Л" },
      { word: "Звезда", options: ["З", "Ж", "С"], answer: "З" },
      { word: "Домик", options: ["Д", "Т", "Б"], answer: "Д" },
    ],
  },
  {
    id: "fl30",
    world: "fl-hard",
    title: "Чемодан, ведёрко, мыло и мороженое",
    rounds: [
      { word: "Чемодан", options: ["Ч", "Ш", "Щ"], answer: "Ч" },
      { word: "Ведёрко", options: ["В", "Ф", "Б"], answer: "В" },
      { word: "Мыло", options: ["М", "Н", "Л"], answer: "М" },
      { word: "Мороженое", options: ["М", "Н", "Л"], answer: "М" },
    ],
  },
];
