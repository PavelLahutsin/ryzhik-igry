import type { LabLevel } from "./levels";

/** Extra mazes at the end of «Большие лабиринты»: same size as the last ones, winter walks. */
export const EXTRA_LEVELS: LabLevel[] = [
  { id: "l39", world: "big", title: "К маме за снежком", cols: 8, rows: 9, goal: "mama", apples: 5, done: "Мама встретила Рыжика у снежной горки!" },
  { id: "l40", world: "big", title: "К папе на каток", cols: 8, rows: 9, goal: "papa", apples: 5, done: "Папа и Рыжик дошли до катка!" },
  { id: "l41", world: "big", title: "К белочке за шишкой", cols: 8, rows: 9, goal: "belka", apples: 5, done: "Белочка ждала Рыжика под ёлкой!" },
  { id: "l42", world: "big", title: "К ёжику в зимний домик", cols: 8, rows: 9, goal: "ezhik", apples: 5, done: "Ёжик выглянул из зимнего домика!" },
  { id: "l43", world: "big", title: "К мишке за мёдом зимой", cols: 8, rows: 9, goal: "mishka", apples: 5, done: "Мишка угостил Рыжика чаем с мёдом!" },
  { id: "l44", world: "big", title: "Домой к празднику", cols: 8, rows: 9, goal: "mama", apples: 5, done: "Рыжик вернулся домой к празднику!" },
  { id: "l45", world: "big", title: "К маме на завтрак", cols: 8, rows: 9, goal: "mama", apples: 5, done: "Мама испекла блины!" },
  { id: "l46", world: "big", title: "К папе за санками", cols: 8, rows: 9, goal: "papa", apples: 5, done: "Папа уже достал санки!" },
  { id: "l47", world: "big", title: "К белочке за орешком", cols: 8, rows: 9, goal: "belka", apples: 5, done: "Белочка поделилась орешком!" },
  { id: "l48", world: "big", title: "К ёжику на чай", cols: 8, rows: 9, goal: "ezhik", apples: 5, done: "Ёжик заварил чай!" },
  { id: "l49", world: "big", title: "К мишке за малиной", cols: 8, rows: 9, goal: "mishka", apples: 5, done: "Мишка принёс малину!" },
];
