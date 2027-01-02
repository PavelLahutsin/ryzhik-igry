import type { ParaLevel } from "./levels";

/** Extra memory boards after «Найди три»: winter pairs and threes, still up to 20 cards. */
export const EXTRA_LEVELS: ParaLevel[] = [
  { id: "r12", world: "three", title: "Звезда и чашка", cols: 3, rows: 5, mode: "three", faces: ["obj:star", "obj:house", "obj:cup", "obj:carrot", "obj:fish"] },
  { id: "r13", world: "three", title: "Капля и цветок", cols: 3, rows: 5, mode: "three", faces: ["obj:star", "obj:drop", "obj:leaf", "obj:flower", "obj:sun"] },
  { id: "r14", world: "three", title: "Семья и белочка", cols: 3, rows: 5, mode: "three", faces: ["ryzhik", "mama", "papa", "belka", "ezhik"] },
  { id: "r15", world: "three", title: "Тёплый чай", cols: 3, rows: 5, mode: "three", faces: ["obj:cup", "obj:apple", "obj:pear", "obj:banana", "mishka"] },
  { id: "r16", world: "three", title: "Лодка и друзья", cols: 3, rows: 5, mode: "three", faces: ["ryzhik", "obj:boat", "obj:car", "obj:ball", "belka"] },
  { id: "r17", world: "three", title: "Праздничные тройки", cols: 3, rows: 5, mode: "three", faces: ["obj:star", "obj:balloon", "obj:kite", "obj:house", "obj:cube"] },
];

export const MORE_LEVELS: ParaLevel[] = [
  { id: "r18", world: "three", title: "Мяч и звезда", cols: 3, rows: 5, mode: "three", faces: ["obj:ball", "obj:star", "obj:cup", "obj:apple", "obj:boat"] },
  { id: "r19", world: "three", title: "Лист и капля", cols: 3, rows: 5, mode: "three", faces: ["obj:leaf", "obj:drop", "obj:kite", "obj:pear", "obj:banana"] },
  { id: "r20", world: "three", title: "Дом и машина", cols: 3, rows: 5, mode: "three", faces: ["obj:house", "obj:car", "obj:cube", "obj:sun", "obj:carrot"] },
  { id: "r21", world: "three", title: "Цветок и шарик", cols: 3, rows: 5, mode: "three", faces: ["obj:flower", "obj:balloon", "obj:star", "obj:fish", "obj:apple"] },
  { id: "r22", world: "three", title: "Лодка и солнце", cols: 3, rows: 5, mode: "three", faces: ["obj:boat", "obj:sun", "obj:leaf", "obj:ball", "obj:pear"] },
];
