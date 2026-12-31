import type { MozaikaLevel } from "./levels";

/** Extra mosaics after «Прогулки»: winter scenes, a few more pieces and tricks. */
export const EXTRA_WORLDS = [{ id: "zima", title: "Зимние картинки", color: "#6db3d4" }];

export const EXTRA_LEVELS: MozaikaLevel[] = [
  { id: "m40", world: "zima", title: "Снежный лес", picture: "zima", drawn: true, cols: 4, rows: 4, ghost: true, flip: 8 },
  { id: "m41", world: "zima", title: "Ёлочки и снег", picture: "zima", drawn: true, cols: 5, rows: 4, ghost: true, flip: 10 },
  { id: "m42", world: "zima", title: "Зима и радуга", picture: "zima", drawn: true, cols: 5, rows: 4, ghost: false, extra: { from: "raduga", count: 2 } },
  { id: "m43", world: "zima", title: "Снежинки в парке", picture: "park", drawn: true, cols: 5, rows: 4, ghost: false, flip: 11, extra: { from: "zima", count: 2 } },
  { id: "m44", world: "zima", title: "Праздник зимой", picture: "prazdnik", drawn: true, cols: 5, rows: 4, ghost: false, flip: 12, extra: { from: "zima", count: 3 } },
  { id: "m45", world: "zima", title: "Замок в снегу", picture: "zamok", drawn: true, cols: 5, rows: 4, ghost: false, flip: 14, extra: { from: "zima", count: 3 } },
];
