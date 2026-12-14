import { playOrder } from "../../shared/progress";
import { allLevels, allWorlds } from "./all";

// Keep allLevels in route order: saved links use the original array index.
const lessons: Record<string, [string, string]> = {
  digits: ["Обведи цифры", "Веди пальчиком от зелёной точки, а потом посчитай картинки."],
  schitaem: ["Обведи и посчитай", "Обведи все картинки и посчитай их вместе с Рыжиком."],
  skolko: ["Сколько всего?", "Посчитай картинки и нажми на нужное число."],
  bolshe: ["Больше или меньше?", "Послушай вопрос и выбери одну из двух групп."],
  azbuka: ["Буквы в картинках", "Нажми на каждую карточку и посмотри, где встречается буква."],
  letters1: ["Обведи А — П", "Обведи большую букву по точкам и посмотри на картинку."],
  letters2: ["Обведи Р — Я", "Обведи большую букву по точкам и посмотри на картинку."],
  strochnye: ["Маленькие буквы", "Обведи маленькую букву и найди её в слове рядом с картинкой."],
  pervaya: ["Найди первую букву", "Посмотри на картинку и выбери первую букву слова."],
};
export const sections = Object.entries(lessons).map(([id, [title, prompt]]) => ({
  id, title, prompt, color: allWorlds.find((w) => w.id === id)!.color,
}));
export const curriculum = playOrder(allLevels, Object.keys(lessons));
