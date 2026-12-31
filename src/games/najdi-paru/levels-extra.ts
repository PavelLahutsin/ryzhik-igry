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
