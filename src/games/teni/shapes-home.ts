/** «Тени»: the home pictures (a lazy pack; see shapes.ts for the full set). */
import { O, f, key, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const HOME: Record<string, Shape> = {
  key: { name: "Ключик", group: "home", svg: key("two") },
  key2: { name: "Ключик с длинными зубчиками", group: "home", svg: key("three") },
  glass: {
    name: "Стакан",
    group: "home",
    svg: svg(`<path d="M24 14 L76 14 L68 90 L32 90 Z" ${f("#bfe6fb")}/>` + `<path d="M28 44 L72 44 L68 86 L32 86 Z" fill="#7cc4ef"/>`),
  },
  teapot: {
    name: "Чайник",
    group: "home",
    svg: svg(
      `<path d="M72 50 C86 44 90 60 82 70 C78 74 74 74 70 72" fill="none" stroke="#3b2e25" stroke-width="6"/>` +
        `<path d="M28 56 L8 36 L12 32 L32 46 Z" ${f("#f27aa0")}/>` +
        `<path d="M20 64 C20 42 36 32 50 32 C64 32 80 42 80 64 C80 80 68 88 50 88 C32 88 20 80 20 64 Z" ${f("#f27aa0")}/>` +
        `<path d="M34 34 C38 22 62 22 66 34 Z" ${f("#f7b3c8")}/><circle cx="50" cy="20" r="5" ${f("#f7b3c8")}/>` +
        `<circle cx="50" cy="62" r="8" fill="#fff"/>`,
    ),
  },
  chair: {
    name: "Стульчик",
    group: "home",
    svg: svg(
      `<rect x="26" y="6" width="44" height="46" rx="6" ${f("#d9a066")}/>` +
        `<rect x="20" y="50" width="60" height="12" rx="4" ${f("#c8862f")}/>` +
        `<path d="M26 62 L22 94 M74 62 L78 94" fill="none" stroke="#3b2e25" stroke-width="8" stroke-linecap="round"/>` +
        `<path d="M36 18 L60 18 M36 30 L60 30" fill="none" ${O}/>`,
    ),
  },
  lamp: {
    name: "Лампа",
    group: "home",
    svg: svg(
      `<path d="M34 8 L66 8 L80 42 L20 42 Z" ${f("#ffd84a")}/>` +
        `<rect x="45" y="42" width="10" height="40" ${f("#a8743f")}/>` +
        `<path d="M22 94 C22 82 78 82 78 94 Z" ${f("#a8743f")}/>`,
    ),
  },
  spoon: {
    name: "Ложка",
    group: "home",
    svg: svg(rope("M50 44 L50 94", "#c6cfda", 7) + `<ellipse cx="50" cy="26" rx="16" ry="22" ${f("#c6cfda")}/>` + `<ellipse cx="45" cy="20" rx="4" ry="8" fill="#fff" opacity=".7"/>`),
  },
  bell: {
    name: "Колокольчик",
    group: "home",
    svg: svg(
      `<circle cx="50" cy="12" r="6" ${f("#f2b730")}/>` +
        `<path d="M50 16 C30 16 26 34 26 52 C26 66 18 72 12 78 L88 78 C82 72 74 66 74 52 C74 34 70 16 50 16 Z" ${f("#ffd84a")}/>` +
        `<circle cx="50" cy="86" r="8" ${f("#f2b730")}/>`,
    ),
  },
  clock: {
    name: "Будильник",
    group: "home",
    svg: svg(
      `<circle cx="22" cy="20" r="12" ${f("#e8463a")}/><circle cx="78" cy="20" r="12" ${f("#e8463a")}/>` +
        `<path d="M28 82 L18 94 M72 82 L82 94" fill="none" stroke="#3b2e25" stroke-width="6" stroke-linecap="round"/>` +
        `<circle cx="50" cy="54" r="36" ${f("#e8463a")}/><circle cx="50" cy="54" r="28" fill="#fff" ${O}/>` +
        `<path d="M50 54 L50 36 M50 54 L62 60" fill="none" ${O}/>`,
    ),
  },
  mitten: {
    name: "Варежка",
    group: "home",
    svg: svg(
      `<path d="M30 88 L30 30 C30 12 64 8 68 28 L70 50 L80 40 C90 34 96 46 88 54 L72 74 L72 88 Z" ${f("#4aa3df")}/>` +
        `<rect x="26" y="82" width="50" height="14" rx="4" ${f("#fff")}/>` + `<path d="M40 40 L46 46 L52 40 L58 46" fill="none" stroke="#fff" stroke-width="3"/>`,
    ),
  },
  boot: {
    name: "Сапожок",
    group: "home",
    svg: svg(
      `<path d="M30 6 L62 6 L62 58 L86 66 C96 70 96 92 86 92 L26 92 C22 92 22 84 24 78 L30 58 Z" ${f("#e8463a")}/>` +
        `<rect x="26" y="6" width="40" height="12" rx="3" ${f("#fff2c2")}/>` + `<path d="M22 84 L94 84" fill="none" ${O}/>`,
    ),
  },
  hat: {
    name: "Шапка с помпоном",
    group: "home",
    svg: svg(
      `<circle cx="50" cy="14" r="10" ${f("#fff")}/>` +
        `<path d="M14 72 C14 36 30 22 50 22 C70 22 86 36 86 72 Z" ${f("#9b8cf0")}/>` +
        `<rect x="8" y="68" width="84" height="18" rx="8" ${f("#fff")}/>`,
    ),
  },
  // ---------------------------------------------------------------- nature
  hammer: {
    name: "Молоток",
    group: "home",
    svg: svg(
      rope("M46 32 L46 92", "#a8743f", 10) +
        `<path d="M66 18 C80 12 90 20 92 32 C84 26 76 28 66 34 Z" ${f("#8a9bb0")}/>` +
        `<rect x="14" y="14" width="54" height="22" rx="4" ${f("#8a9bb0")}/>`,
    ),
  },
  sock: {
    name: "Носочек",
    group: "home",
    svg: svg(
      `<path d="M30 8 L62 8 L62 54 C62 64 68 68 78 70 C94 72 94 94 76 94 L44 94 C26 94 26 76 30 64 Z" ${f("#7cc4ef")}/>` +
        `<rect x="28" y="6" width="36" height="14" rx="3" ${f("#fff")}/>` +
        `<path d="M30 36 L62 36 M30 50 L62 50" fill="none" ${O}/>` +
        `<path d="M74 72 C70 80 72 90 76 94" fill="none" ${O}/>`,
    ),
  },
  comb: {
    name: "Расчёска",
    group: "home",
    svg: svg(
      `<path d="M12 29 H86 Q93 29 93 36 V67 Q93 73 87 70 L84 46 H79 L78 68 Q77 74 72 70 L70 46 H65 L64 68 Q63 74 58 70 L56 46 H51 L50 68 Q49 74 44 70 L42 46 H15 Q6 46 6 38 Q6 31 12 29 Z" ${f("#c58ade")}/>`,
    ),
  },
  wateringcan: {
    name: "Лейка",
    group: "home",
    svg: svg(
      rope("M65 36 C91 16 101 54 72 62", "#6ec9ba", 7) +
        `<path d="M40 51 L19 33 L19 26 L8 35 L7 42 L15 40 L36 73 Z" ${f("#6ec9ba")}/>` +
        `<path d="M39 32 Q53 28 68 33 L76 73 Q77 82 67 83 H40 Q31 82 33 73 Z" ${f("#54baaa")}/>`,
    ),
  },
};
