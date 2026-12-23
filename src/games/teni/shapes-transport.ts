/** «Тени»: the transport pictures (a lazy pack; see shapes.ts for the full set). */
import { O, f, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const TRANSPORT: Record<string, Shape> = {
  bus: {
    name: "Автобус",
    group: "transport",
    svg: svg(
      `<rect x="6" y="24" width="88" height="50" rx="10" ${f("#ffc94a")}/>` +
        `<rect x="14" y="32" width="16" height="16" rx="3" fill="#bfe6fb" ${O}/><rect x="36" y="32" width="16" height="16" rx="3" fill="#bfe6fb" ${O}/><rect x="58" y="32" width="16" height="16" rx="3" fill="#bfe6fb" ${O}/>` +
        `<rect x="80" y="32" width="10" height="30" rx="2" fill="#bfe6fb" ${O}/>` +
        `<circle cx="26" cy="76" r="10" ${f("#3b2e25")}/><circle cx="72" cy="76" r="10" ${f("#3b2e25")}/>` +
        `<circle cx="26" cy="76" r="4" fill="#ddd"/><circle cx="72" cy="76" r="4" fill="#ddd"/>`,
    ),
  },
  truck: {
    name: "Грузовик",
    group: "transport",
    svg: svg(
      `<rect x="4" y="22" width="58" height="46" rx="4" ${f("#6fbf4a")}/>` +
        `<path d="M62 36 L82 36 L96 52 L96 68 L62 68 Z" ${f("#e8463a")}/>` +
        `<path d="M68 42 L80 42 L88 52 L68 52 Z" fill="#bfe6fb" ${O}/>` +
        `<circle cx="22" cy="74" r="10" ${f("#3b2e25")}/><circle cx="78" cy="74" r="10" ${f("#3b2e25")}/>` +
        `<circle cx="22" cy="74" r="4" fill="#ddd"/><circle cx="78" cy="74" r="4" fill="#ddd"/>`,
    ),
  },
  plane: {
    name: "Самолёт",
    group: "transport",
    svg: svg(
      `<path d="M46 46 L24 14 L36 14 L66 46 Z" ${f("#7cc4ef")}/>` +
        `<path d="M6 50 C6 40 20 38 30 40 L84 42 C94 42 96 52 88 56 L30 60 C18 62 6 58 6 50 Z" ${f("#f5f5f5")}/>` +
        `<path d="M14 42 L8 22 L18 22 L30 40 Z" ${f("#e8463a")}/>` +
        `<path d="M46 56 L28 84 L40 84 L66 56 Z" ${f("#7cc4ef")}/>` +
        `<circle cx="80" cy="47" r="3" fill="#4aa3df"/><circle cx="70" cy="47" r="3" fill="#4aa3df"/><circle cx="60" cy="47" r="3" fill="#4aa3df"/>`,
    ),
  },
  rocket: {
    name: "Ракета",
    group: "transport",
    svg: svg(
      `<path d="M42 82 C42 92 50 98 50 98 C50 98 58 92 58 82 Z" ${f("#f39a3d")}/>` +
        `<path d="M32 60 L18 82 L36 78 Z" ${f("#e8463a")}/><path d="M68 60 L82 82 L64 78 Z" ${f("#e8463a")}/>` +
        `<path d="M50 4 C66 18 70 40 66 80 L34 80 C30 40 34 18 50 4 Z" ${f("#f5f5f5")}/>` +
        `<circle cx="50" cy="40" r="9" fill="#7cc4ef" ${O}/>`,
    ),
  },
  bicycle: {
    name: "Велосипед",
    group: "transport",
    svg: svg(
      `<circle cx="24" cy="66" r="18" fill="none" stroke="#3b2e25" stroke-width="6"/><circle cx="78" cy="66" r="18" fill="none" stroke="#3b2e25" stroke-width="6"/>` +
        rope("M24 66 L42 40 L70 40 L78 66 M42 40 L52 66 L70 40", "#4aa3df", 4) +
        rope("M38 32 L48 32", "#3b2e25", 4) + rope("M70 40 L66 24 L76 22", "#4aa3df", 4),
    ),
  },
  helicopter: {
    name: "Вертолёт",
    group: "transport",
    svg: svg(
      rope("M10 14 L80 14", "#a9b4c2", 4) + rope("M45 14 L45 26", "#a9b4c2", 4) +
        rope("M30 52 L4 44", "#4aa3df", 6) + `<path d="M2 36 L8 52" fill="none" stroke="#3b2e25" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M24 52 C24 34 40 26 56 26 C76 26 88 40 88 54 C88 68 74 72 56 72 L36 72 C28 72 24 62 24 52 Z" ${f("#4aa3df")}/>` +
        `<path d="M62 32 C74 34 82 42 82 52 L62 52 Z" fill="#bfe6fb" ${O}/>` +
        rope("M36 72 L36 86 M70 72 L70 86", "#a9b4c2", 3) + rope("M24 88 L82 88", "#a9b4c2", 4),
    ),
  },
  tractor: {
    name: "Трактор",
    group: "transport",
    svg: svg(
      `<path d="M30 30 L56 30 L60 56 L28 56 Z" ${f("#bfe6fb")}/>` +
        `<rect x="22" y="50" width="72" height="20" rx="4" ${f("#6fbf4a")}/>` +
        rope("M80 50 L80 30", "#3b2e25", 4) +
        `<circle cx="34" cy="70" r="22" ${f("#3b2e25")}/><circle cx="34" cy="70" r="9" fill="#ffd84a"/>` +
        `<circle cx="82" cy="78" r="13" ${f("#3b2e25")}/><circle cx="82" cy="78" r="5" fill="#ffd84a"/>`,
    ),
  },
  train: {
    name: "Паровозик",
    group: "transport",
    svg: svg(
      `<path d="M20 12 L36 12 L32 30 L24 30 Z" ${f("#3b2e25")}/>` +
        `<rect x="10" y="30" width="44" height="38" rx="6" ${f("#e8463a")}/>` +
        `<rect x="54" y="16" width="38" height="52" rx="6" ${f("#4aa3df")}/>` +
        `<rect x="62" y="24" width="22" height="18" rx="3" fill="#bfe6fb" ${O}/>` +
        `<path d="M4 82 L10 68 L20 68" fill="none" ${O}/>` +
        `<circle cx="26" cy="76" r="10" ${f("#3b2e25")}/><circle cx="56" cy="76" r="10" ${f("#3b2e25")}/><circle cx="82" cy="76" r="10" ${f("#3b2e25")}/>`,
    ),
  },
  aerostat: {
    name: "Воздушный шар с корзинкой",
    group: "transport",
    svg: svg(
      `<path d="M50 4 C26 4 14 22 14 38 C14 56 34 66 42 74 L58 74 C66 66 86 56 86 38 C86 22 74 4 50 4 Z" ${f("#f39a3d")}/>` +
        `<path d="M50 4 C38 20 38 56 46 74 M50 4 C62 20 62 56 54 74" fill="none" ${O}/>` +
        `<path d="M42 74 L40 82 M58 74 L60 82" fill="none" ${O}/>` +
        `<rect x="36" y="82" width="28" height="14" rx="3" ${f("#a8743f")}/>`,
    ),
  },
  submarine: {
    name: "Подводная лодка",
    group: "transport",
    svg: svg(
      `<rect x="42" y="22" width="18" height="22" rx="4" ${f("#ffd84a")}/>` + rope("M54 22 L54 8 L64 8", "#a9b4c2", 3) +
        `<path d="M8 58 C8 44 24 40 50 40 C76 40 90 46 90 58 C90 70 76 76 50 76 C24 76 8 72 8 58 Z" ${f("#ffd84a")}/>` +
        `<path d="M90 50 L98 42 L98 74 L90 66 Z" ${f("#f39a3d")}/>` +
        `<circle cx="30" cy="58" r="6" fill="#bfe6fb" ${O}/><circle cx="50" cy="58" r="6" fill="#bfe6fb" ${O}/><circle cx="70" cy="58" r="6" fill="#bfe6fb" ${O}/>`,
    ),
  },
  // ---------------------------------------------------------------- home
  anchor: {
    name: "Якорь",
    group: "transport",
    svg: svg(
      rope("M50 22 L50 86", "#8a9bb0", 8) + rope("M32 32 L68 32", "#8a9bb0", 7) +
        rope("M18 62 C20 80 36 90 50 88 C64 90 80 80 82 62", "#8a9bb0", 7) +
        `<path d="M8 66 L18 52 L28 66 Z" ${f("#8a9bb0")}/><path d="M72 66 L82 52 L92 66 Z" ${f("#8a9bb0")}/>` +
        `<circle cx="50" cy="14" r="9" ${f("#8a9bb0")}/><circle cx="50" cy="14" r="3.5" fill="#fff" ${O}/>`,
    ),
  },
  scooter: {
    name: "Самокат",
    group: "transport",
    svg: svg(
      `<circle cx="17" cy="78" r="10" ${f("#718399")}/>` +
        `<circle cx="82" cy="78" r="11" ${f("#718399")}/>` +
        rope("M17 76 L54 76 L75 56", "#ffbb4d", 7) +
        rope("M82 76 L69 20 L55 20", "#4fbac2", 6),
    ),
  },
  sled: {
    name: "Санки",
    group: "transport",
    svg: svg(
      rope("M18 30 L22 50", "#de8950", 8) +
        rope("M29 52 L35 67 M60 52 L66 67", "#de8950", 6) +
        `<rect x="12" y="44" width="62" height="12" rx="5" ${f("#ee7761")}/>` +
        rope("M10 70 L70 70 Q86 70 90 52", "#6ab7d2", 7),
    ),
  },
  excavator: {
    name: "Экскаватор",
    group: "transport",
    svg: svg(
      `<path d="M39 59 L56 15 Q58 10 63 14 L86 42 L80 49 L61 28 L51 63Z" ${f("#efab35")}/>` +
        `<path d="M83 38 L93 55 Q92 66 77 67 L68 58 L79 57Z" ${f("#e78c36")}/>` +
        `<path d="M10 68 L10 56 L18 54 L20 33 L39 33 L44 54 L56 57 L56 69Z" ${f("#ffc649")}/>` +
        `<path d="M24 39 L34 39 L37 51 L23 51Z" ${f("#a6dfed")}/>` +
        `<rect x="7" y="68" width="55" height="19" rx="9.5" ${f("#627385")}/>` +
        `<path d="M19 77 H50" ${O}/>`,
    ),
  },
  cablecar: {
    name: "Кабинка канатки",
    group: "transport",
    svg: svg(
      `<path d="M32 20 L61 8 L64 15 L53 20 L53 39 L46 39 L46 23 L35 27Z" ${f("#677b8e")}/>` +
        `<path d="M30 37 Q50 32 70 37 Q77 39 80 51 L86 72 Q89 87 75 89 Q50 94 25 89 Q11 86 14 72 L20 50 Q23 40 30 37Z" ${f("#f06c54")}/>` +
        `<path d="M29 46 L46 44 L46 64 L23 64Z M54 44 L71 46 L77 64 L54 64Z" ${f("#b9e9ed")}/>`,
    ),
  },
};
