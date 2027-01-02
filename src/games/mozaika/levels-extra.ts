import type { MozaikaLevel } from "./levels";

/** Extra mosaics after «Прогулки»: winter scenes, close to the last walk and then a little harder. */
export const EXTRA_WORLDS = [{ id: "zima", title: "Зимние картинки", color: "#6db3d4" }];

export const EXTRA_LEVELS: MozaikaLevel[] = [
  { id: "m40", world: "zima", title: "Снежный лес", picture: "zima", drawn: true, cols: 5, rows: 4, ghost: true, flip: 12 },
  { id: "m41", world: "zima", title: "Праздничная картинка", picture: "prazdnik", drawn: true, cols: 5, rows: 4, ghost: true, flip: 14 },
  { id: "m42", world: "zima", title: "Снежный лес: не все детали подходят", picture: "zima", drawn: true, cols: 5, rows: 4, ghost: false, flip: 10, extra: { from: "raduga", count: 2 } },
  { id: "m43", world: "zima", title: "Парк и зимние кусочки", picture: "park", drawn: true, cols: 5, rows: 4, ghost: false, flip: 11, extra: { from: "zima", count: 2 } },
  { id: "m44", world: "zima", title: "Праздник и зимние кусочки", picture: "prazdnik", drawn: true, cols: 5, rows: 4, ghost: false, flip: 12, extra: { from: "zima", count: 3 } },
  { id: "m45", world: "zima", title: "Замок и зимние кусочки", picture: "zamok", drawn: true, cols: 5, rows: 4, ghost: false, flip: 14, extra: { from: "zima", count: 3 } },
];
