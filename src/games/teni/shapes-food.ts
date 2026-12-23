/** «Тени»: the food pictures (a lazy pack; see shapes.ts for the full set). */
import { O, cake, f, iceCream, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const FOOD: Record<string, Shape> = {
  icecream: { name: "Мороженое", group: "food", svg: iceCream(1) },
  icecream2: { name: "Мороженое с двумя шариками", group: "food", svg: iceCream(2) },
  cake3: { name: "Торт с тремя свечками", group: "food", svg: cake(3) },
  cake1: { name: "Торт с одной свечкой", group: "food", svg: cake(1) },
  cheese: {
    name: "Сыр",
    group: "food",
    svg: svg(
      `<path d="M8 76 L8 48 L80 22 L92 48 L92 76 Z" ${f("#ffd84a")}/>` + `<path d="M8 48 L92 48" fill="none" ${O}/>` +
        `<circle cx="30" cy="62" r="6" fill="#f2b730"/><circle cx="62" cy="66" r="5" fill="#f2b730"/><circle cx="78" cy="58" r="3" fill="#f2b730"/>`,
    ),
  },
  pizza: {
    name: "Кусочек пиццы",
    group: "food",
    svg: svg(
      `<path d="M14 20 C38 8 62 8 86 20 L50 94 Z" ${f("#ffd84a")}/>` +
        `<path d="M10 18 C38 4 62 4 90 18 L86 26 C62 14 38 14 14 26 Z" ${f("#d9a066")}/>` +
        `<circle cx="40" cy="36" r="6" fill="#e8463a" ${O}/><circle cx="60" cy="40" r="6" fill="#e8463a" ${O}/><circle cx="50" cy="60" r="5" fill="#e8463a" ${O}/>`,
    ),
  },
  watermelon: {
    name: "Арбуз",
    group: "food",
    svg: svg(
      `<path d="M6 36 L94 36 C94 64 74 86 50 86 C26 86 6 64 6 36 Z" ${f("#4f9e5a")}/>` +
        `<path d="M14 36 L86 36 C86 58 70 76 50 76 C30 76 14 58 14 36 Z" fill="#f2645a"/>` +
        `<path d="M6 36 L94 36" fill="none" ${O}/>` +
        `<ellipse cx="36" cy="50" rx="2.5" ry="4" fill="#3b2e25"/><ellipse cx="50" cy="58" rx="2.5" ry="4" fill="#3b2e25"/><ellipse cx="64" cy="50" rx="2.5" ry="4" fill="#3b2e25"/>`,
    ),
  },
  grapes: {
    name: "Виноград",
    group: "food",
    svg: svg(
      rope("M50 24 L52 8", "#8b5a2b", 3) + `<path d="M52 14 C62 4 78 6 82 12 C72 20 60 20 52 14 Z" ${f("#6fbf4a")}/>` +
        [[36, 32], [52, 30], [68, 32], [28, 48], [44, 46], [60, 46], [76, 48], [36, 62], [52, 62], [68, 62], [44, 76], [60, 76], [52, 89]]
          .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" ${f("#9b6cc8")}/>`)
          .join(""),
    ),
  },
  strawberry: {
    name: "Клубника",
    group: "food",
    svg: svg(
      `<path d="M50 26 C26 20 12 36 18 54 C24 72 40 90 50 92 C60 90 76 72 82 54 C88 36 74 20 50 26 Z" ${f("#e8463a")}/>` +
        `<path d="M30 20 L40 28 L50 14 L60 28 L70 20 L66 32 L34 32 Z" ${f("#6fbf4a")}/>` +
        [[34, 46], [50, 44], [66, 46], [40, 62], [58, 62], [50, 78]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="#ffd84a"/>`).join(""),
    ),
  },
  egg: {
    name: "Яйцо в подставке",
    group: "food",
    svg: svg(
      `<path d="M50 8 C30 8 22 40 24 56 C26 70 38 76 50 76 C62 76 74 70 76 56 C78 40 70 8 50 8 Z" ${f("#fff6e2")}/>` +
        `<path d="M26 56 L74 56 L66 80 L76 92 L24 92 L34 80 Z" ${f("#4aa3df")}/>`,
    ),
  },
  lollipop: {
    name: "Леденец",
    group: "food",
    svg: svg(
      rope("M50 56 L50 96", "#fff", 5) +
        `<circle cx="50" cy="32" r="26" ${f("#f27aa0")}/>` +
        `<path d="M50 32 C50 26 58 26 58 32 C58 42 42 42 42 30 C42 18 66 18 66 32 C66 48 34 48 34 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    ),
  },
  candy: {
    name: "Конфета",
    group: "food",
    svg: svg(
      `<path d="M28 50 L6 32 L10 50 L6 68 Z" ${f("#ffd84a")}/><path d="M72 50 L94 32 L90 50 L94 68 Z" ${f("#ffd84a")}/>` +
        `<ellipse cx="50" cy="50" rx="26" ry="18" ${f("#e8463a")}/>` + `<path d="M38 40 L44 60 M52 38 L58 60" fill="none" stroke="#fff" stroke-width="4"/>`,
    ),
  },
  bread: {
    name: "Батон",
    group: "food",
    svg: svg(
      `<path d="M10 64 C10 40 30 30 50 30 C70 30 90 40 90 64 C90 74 80 78 50 78 C20 78 10 74 10 64 Z" ${f("#d9a066")}/>` +
        `<path d="M30 44 L38 56 M46 40 L54 52 M62 42 L70 54" fill="none" ${O}/>`,
    ),
  },
  // ---------------------------------------------------------------- transport
  pineapple: {
    name: "Ананас",
    group: "food",
    svg: svg(
      `<path d="M50 40 L32 10 L46 22 L50 2 L54 22 L68 10 Z" ${f("#4f9e5a")}/>` +
        `<ellipse cx="50" cy="66" rx="23" ry="28" ${f("#ffc94a")}/>` +
        `<path d="M34 50 L62 90 M44 42 L70 78 M30 66 L46 90 M66 50 L38 90 M56 42 L30 78 M70 66 L54 90" fill="none" stroke="#c98a3e" stroke-width="2.5" stroke-linecap="round"/>`,
    ),
  },
  croissant: {
    name: "Круассан",
    group: "food",
    svg: svg(
      `<path d="M8 73 Q8 52 17 40 Q18 33 25 34 Q30 22 39 25 Q50 15 61 25 Q71 22 76 34 Q83 33 85 42 Q94 56 92 73 Q79 68 72 58 Q65 60 59 53 Q50 58 41 53 Q34 60 27 58 Q20 69 8 73 Z" ${f("#eda650")}/>` +
        `<path d="M25 35 Q26 47 32 52 M39 26 Q38 39 43 47 M61 26 Q62 39 57 47 M76 35 Q75 47 69 52" ${O}/>`,
    ),
  },
  broccoli: {
    name: "Брокколи",
    group: "food",
    svg: svg(
      `<path d="M22 46 L35 45 L47 60 L45 39 L55 39 L55 58 L69 43 L79 48 L60 71 L62 90 Q50 95 38 90 L41 71 Z" ${f("#95cb65")}/>` +
        `<path d="M21 55 C6 57 3 39 15 34 C9 22 23 13 34 19 C36 5 59 4 64 18 C78 10 90 23 84 34 C98 40 91 57 77 55 Q67 62 56 53 Q43 62 33 53 Q27 60 21 55 Z" ${f("#50a85d")}/>`,
    ),
  },
  corn: {
    name: "Кукуруза",
    group: "food",
    svg: svg(
      `<path d="M33 66 C29 43 34 10 48 8 C64 5 71 40 65 67 Q59 84 49 88 Q38 81 33 66Z" ${f("#ffcb48")}/>` +
        `<path d="M40 28 Q49 31 58 27 M38 39 Q50 43 61 38 M38 50 Q49 54 62 50" ${O}/>` +
        `<path d="M49 92 Q20 84 12 40 Q36 48 49 70 Q59 45 85 31 Q80 73 58 87Z" ${f("#68ac60")}/>`,
    ),
  },
  radish: {
    name: "Редиска",
    group: "food",
    svg: svg(
      `<path d="M48 44 Q28 36 22 15 Q38 13 48 30 Q43 13 54 7 Q62 16 56 30 Q66 16 83 19 Q76 37 55 44Z" ${f("#65ad59")}/>` +
        `<path d="M51 39 C72 35 84 51 76 66 Q69 78 52 80 Q45 89 29 92 Q40 84 41 78 C19 75 15 55 28 44 Q37 37 51 39Z" ${f("#ec5875")}/>`,
    ),
  },
};
