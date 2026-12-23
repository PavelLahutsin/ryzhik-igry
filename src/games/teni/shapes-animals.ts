/** «Тени»: the animals pictures (a lazy pack; see shapes.ts for the full set). */
import { O, bird, cat, eye, f, rabbit, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const ANIMALS: Record<string, Shape> = {
  cat: { name: "Котик с хвостиком вверх", group: "animals", svg: cat("up") },
  cat2: { name: "Котик с хвостиком вниз", group: "animals", svg: cat("down") },
  rabbit: { name: "Зайка", group: "animals", svg: rabbit("up") },
  rabbit2: { name: "Зайка с ушком вниз", group: "animals", svg: rabbit("down") },
  bird: { name: "Птичка", group: "animals", svg: bird(false) },
  bird2: { name: "Птичка с хохолком", group: "animals", svg: bird(true) },
  dog: {
    name: "Собачка",
    group: "animals",
    svg: svg(
      rope("M22 56 C12 50 10 38 16 30", "#d9a066") +
        `<rect x="20" y="48" width="52" height="26" rx="13" ${f("#d9a066")}/>` +
        `<path d="M26 70 L26 90 M38 72 L38 90 M56 72 L56 90 M66 70 L66 90" fill="none" stroke="#3b2e25" stroke-width="7" stroke-linecap="round"/>` +
        `<circle cx="74" cy="40" r="15" ${f("#d9a066")}/>` +
        `<ellipse cx="88" cy="46" rx="8" ry="6" ${f("#e8c49a")}/>` +
        `<path d="M66 28 C58 32 58 48 64 54 C70 48 70 34 66 28 Z" ${f("#8b5a2b")}/>` +
        eye(76, 36) + `<circle cx="94" cy="44" r="3" fill="#3b2e25"/>`,
    ),
  },
  elephant: {
    name: "Слон",
    group: "animals",
    svg: svg(
      `<ellipse cx="42" cy="58" rx="30" ry="22" ${f("#a9b4c2")}/>` +
        `<path d="M22 72 L22 92 L34 92 L34 76 M50 76 L50 92 L62 92 L62 72" ${f("#a9b4c2")}/>` +
        rope("M84 50 C90 64 88 78 94 84", "#a9b4c2", 9) +
        `<circle cx="74" cy="44" r="16" ${f("#a9b4c2")}/>` +
        `<path d="M62 30 C48 30 48 58 62 60 C66 50 66 38 62 30 Z" ${f("#c6cfda")}/>` +
        eye(78, 40) + rope("M12 56 L6 66", "#a9b4c2", 4),
    ),
  },
  snail: {
    name: "Улитка",
    group: "animals",
    svg: svg(
      `<path d="M10 86 C10 76 20 74 30 76 L74 76 C80 62 78 48 82 40 C88 40 92 50 90 62 C88 76 84 86 74 88 Z" ${f("#f2d27a")}/>` +
        rope("M80 42 L74 24", "#f2d27a", 3) + rope("M86 44 L90 26", "#f2d27a", 3) +
        `<circle cx="74" cy="22" r="4" ${f("#f2d27a")}/><circle cx="90" cy="24" r="4" ${f("#f2d27a")}/>` +
        `<circle cx="44" cy="54" r="26" ${f("#e8873a")}/>` +
        `<path d="M44 54 C44 48 52 48 52 54 C52 62 38 62 38 52 C38 40 58 40 58 54 C58 70 30 70 30 52" fill="none" ${O}/>`,
    ),
  },
  giraffe: {
    name: "Жираф",
    group: "animals",
    svg: svg(
      `<path d="M30 70 L30 94 M40 72 L40 94 M58 72 L58 94 M68 70 L68 94" fill="none" stroke="#3b2e25" stroke-width="7" stroke-linecap="round"/>` +
        `<ellipse cx="48" cy="64" rx="24" ry="12" ${f("#f2c14e")}/>` +
        `<path d="M58 58 L66 18 L76 20 L70 60 Z" ${f("#f2c14e")}/>` +
        `<ellipse cx="78" cy="16" rx="13" ry="8" ${f("#f2c14e")}/>` +
        rope("M70 8 L68 2", "#a8743f", 3) + rope("M76 8 L76 2", "#a8743f", 3) +
        `<circle cx="44" cy="62" r="4" fill="#c8862f"/><circle cx="56" cy="66" r="3" fill="#c8862f"/><circle cx="68" cy="40" r="3" fill="#c8862f"/>` +
        eye(80, 14, 2) + rope("M24 62 L16 72", "#f2c14e", 3),
    ),
  },
  duck: {
    name: "Утёнок",
    group: "animals",
    svg: svg(
      `<path d="M12 60 C12 82 40 90 60 86 C80 82 90 70 86 56 C76 62 62 62 56 56 C46 48 26 48 12 60 Z" ${f("#ffd84a")}/>` +
        `<circle cx="66" cy="34" r="16" ${f("#ffd84a")}/>` +
        `<path d="M80 34 L96 38 L80 44 Z" ${f("#f39a3d")}/>` +
        eye(70, 30) + `<path d="M30 66 C40 74 54 72 58 64" fill="none" ${O}/>`,
    ),
  },
  hen: {
    name: "Курочка",
    group: "animals",
    svg: svg(
      `<path d="M14 40 L26 30 L24 46 L34 38 L30 54 Z" ${f("#f39a3d")}/>` +
        `<path d="M24 50 C24 76 40 86 56 86 C74 86 84 72 80 52 L72 30 C66 24 56 26 54 34 C52 46 44 50 24 50 Z" ${f("#fff")}/>` +
        `<path d="M58 26 C58 16 64 14 66 20 C68 12 76 14 74 24 Z" ${f("#e8463a")}/>` +
        `<path d="M74 34 L86 38 L74 42 Z" ${f("#ffc94a")}/>` +
        eye(68, 34) + `<path d="M48 86 L46 96 M62 86 L64 96" fill="none" ${O}/>`,
    ),
  },
  owl: {
    name: "Сова",
    group: "animals",
    svg: svg(
      `<path d="M24 22 L32 34 L68 34 L76 22 L74 44 C82 64 76 90 50 90 C24 90 18 64 26 44 Z" ${f("#b07a4f")}/>` +
        `<circle cx="38" cy="46" r="10" fill="#fff" ${O}/><circle cx="62" cy="46" r="10" fill="#fff" ${O}/>` +
        eye(38, 46, 4) + eye(62, 46, 4) + `<path d="M46 56 L50 62 L54 56 Z" ${f("#ffc94a")}/>` +
        `<path d="M36 70 C42 76 58 76 64 70" fill="none" ${O}/>` +
        `<path d="M8 94 L92 94" fill="none" stroke="#8b5a2b" stroke-width="8" stroke-linecap="round"/>` +
        `<path d="M40 90 L40 94 M60 90 L60 94" fill="none" ${O}/>`,
    ),
  },
  turtle: {
    name: "Черепаха",
    group: "animals",
    svg: svg(
      `<ellipse cx="84" cy="62" rx="10" ry="8" ${f("#8fd16a")}/>` +
        `<path d="M24 74 L22 86 L32 86 L34 74 M62 74 L64 86 L74 86 L72 74" ${f("#8fd16a")}/>` +
        `<path d="M14 74 C14 44 30 34 48 34 C66 34 80 44 80 74 Z" ${f("#4f9e5a")}/>` +
        `<path d="M30 74 L36 52 L60 52 L66 74 M36 52 L48 40 L60 52" fill="none" ${O}/>` +
        `<path d="M14 74 L4 78" fill="none" ${O}/>` + eye(87, 60, 2),
    ),
  },
  mouse: {
    name: "Мышка",
    group: "animals",
    svg: svg(
      rope("M20 78 C8 74 4 60 12 52", "#f2a0b5", 3) +
        `<path d="M18 80 C18 56 40 44 62 54 C76 60 86 70 92 80 Z" ${f("#c6cfda")}/>` +
        `<circle cx="60" cy="44" r="12" ${f("#c6cfda")}/><circle cx="60" cy="44" r="6" fill="#f7b3c8"/>` +
        eye(80, 66) + `<circle cx="92" cy="78" r="3" fill="#f27aa0"/>`,
    ),
  },
  whale: {
    name: "Кит",
    group: "animals",
    svg: svg(
      rope("M60 30 C58 20 52 14 46 12 M60 30 C62 20 68 14 74 12", "#7cc4ef", 3) +
        `<path d="M8 62 C8 40 30 34 52 36 C74 38 84 50 84 60 L94 46 L96 74 L84 66 C80 80 60 86 40 84 C20 82 8 74 8 62 Z" ${f("#4a7fc1")}/>` +
        `<path d="M14 66 C30 76 56 76 72 68" fill="none" ${O}/>` + eye(26, 54),
    ),
  },
  butterfly: {
    name: "Бабочка",
    group: "animals",
    svg: svg(
      `<path d="M50 46 C40 18 10 14 10 34 C10 50 30 54 50 50 Z" ${f("#f27aa0")}/>` +
        `<path d="M50 46 C60 18 90 14 90 34 C90 50 70 54 50 50 Z" ${f("#f27aa0")}/>` +
        `<path d="M50 52 C34 54 18 66 24 80 C30 90 46 78 50 60 Z" ${f("#9b8cf0")}/>` +
        `<path d="M50 52 C66 54 82 66 76 80 C70 90 54 78 50 60 Z" ${f("#9b8cf0")}/>` +
        `<ellipse cx="50" cy="54" rx="5" ry="22" ${f("#3b2e25")}/>` +
        `<path d="M48 34 C44 24 40 20 36 18 M52 34 C56 24 60 20 64 18" fill="none" ${O}/>`,
    ),
  },
  frog: {
    name: "Лягушка",
    group: "animals",
    svg: svg(
      `<circle cx="32" cy="32" r="12" ${f("#8fd16a")}/><circle cx="68" cy="32" r="12" ${f("#8fd16a")}/>` +
        `<path d="M10 72 C10 46 30 38 50 38 C70 38 90 46 90 72 C90 84 74 88 50 88 C26 88 10 84 10 72 Z" ${f("#8fd16a")}/>` +
        `<path d="M6 88 C14 80 22 82 26 88 M94 88 C86 80 78 82 74 88" ${f("#6fbf4a")}/>` +
        `<circle cx="32" cy="30" r="5" fill="#fff"/><circle cx="68" cy="30" r="5" fill="#fff"/>` +
        eye(32, 31) + eye(68, 31) + `<path d="M34 60 C42 68 58 68 66 60" fill="none" ${O}/>`,
    ),
  },
  // ---------------------------------------------------------------- toys
  crab: {
    name: "Крабик",
    group: "animals",
    svg: svg(
      rope("M28 66 L10 74", "#e8463a", 4) + rope("M30 72 L14 88", "#e8463a", 4) + rope("M72 66 L90 74", "#e8463a", 4) + rope("M70 72 L86 88", "#e8463a", 4) +
        rope("M32 54 L20 36", "#e8463a", 5) + rope("M68 54 L80 36", "#e8463a", 5) +
        `<path d="M8 30 C4 16 18 8 28 16 L18 24 L30 28 C26 40 10 42 8 30 Z" ${f("#e8463a")}/>` +
        `<path d="M92 30 C96 16 82 8 72 16 L82 24 L70 28 C74 40 90 42 92 30 Z" ${f("#e8463a")}/>` +
        rope("M42 50 L40 36", "#e8463a", 3) + rope("M58 50 L60 36", "#e8463a", 3) +
        `<ellipse cx="50" cy="62" rx="27" ry="17" ${f("#e8463a")}/>` +
        `<circle cx="40" cy="32" r="6" ${f("#fff")}/><circle cx="60" cy="32" r="6" ${f("#fff")}/>` + eye(40, 32) + eye(60, 32) +
        `<path d="M44 66 C48 70 52 70 56 66" fill="none" ${O}/>`,
    ),
  },
  octopus: {
    name: "Осьминожка",
    group: "animals",
    svg: svg(
      rope("M30 52 C20 66 32 74 20 90", "#9b8cf0", 8) + rope("M40 56 C36 72 46 80 38 94", "#9b8cf0", 8) +
        rope("M60 56 C64 72 54 80 62 94", "#9b8cf0", 8) + rope("M70 52 C80 66 68 74 80 90", "#9b8cf0", 8) +
        `<path d="M20 44 C20 18 34 6 50 6 C66 6 80 18 80 44 C80 58 66 62 50 62 C34 62 20 58 20 44 Z" ${f("#9b8cf0")}/>` +
        eye(41, 36, 3.2) + eye(59, 36, 3.2) +
        `<path d="M44 46 C48 50 52 50 56 46" fill="none" ${O}/>`,
    ),
  },
  bee: {
    name: "Пчёлка",
    group: "animals",
    svg: svg(
      `<ellipse cx="42" cy="30" rx="11" ry="17" transform="rotate(-20 42 30)" ${f("#e6f4fb")}/>` +
        `<ellipse cx="62" cy="30" rx="11" ry="17" transform="rotate(20 62 30)" ${f("#e6f4fb")}/>` +
        `<path d="M80 56 L96 60 L80 66 Z" ${f("#3b2e25")}/>` +
        `<ellipse cx="54" cy="60" rx="28" ry="19" ${f("#ffc94a")}/>` +
        `<path d="M48 42 C44 52 44 68 48 78 M62 42 C58 52 58 68 62 78" fill="none" stroke="#3b2e25" stroke-width="7"/>` +
        rope("M20 46 L12 30", "#3b2e25", 2) + rope("M26 44 L24 28", "#3b2e25", 2) +
        `<circle cx="24" cy="58" r="13" ${f("#ffc94a")}/>` + eye(20, 56),
    ),
  },
  penguin: {
    name: "Пингвин",
    group: "animals",
    svg: svg(
      `<ellipse cx="38" cy="92" rx="10" ry="5" ${f("#f39a3d")}/><ellipse cx="62" cy="92" rx="10" ry="5" ${f("#f39a3d")}/>` +
        `<path d="M28 44 C18 54 14 66 16 74 C24 70 28 62 30 56 Z" ${f("#3b4a5e")}/>` +
        `<path d="M72 44 C82 54 86 66 84 74 C76 70 72 62 70 56 Z" ${f("#3b4a5e")}/>` +
        `<ellipse cx="50" cy="54" rx="24" ry="36" ${f("#3b4a5e")}/>` +
        `<ellipse cx="50" cy="62" rx="15" ry="24" fill="#fff"/>` +
        `<circle cx="43" cy="30" r="4" fill="#fff"/><circle cx="57" cy="30" r="4" fill="#fff"/>` + eye(43, 30, 2) + eye(57, 30, 2) +
        `<path d="M44 38 L56 38 L50 46 Z" ${f("#f39a3d")}/>`,
    ),
  },
  dino: {
    name: "Динозаврик",
    group: "animals",
    svg: svg(
      `<path d="M28 60 C16 62 8 70 2 82 C14 78 24 76 34 72 Z" ${f("#7cc46a")}/>` +
        rope("M64 58 C76 44 76 28 80 18", "#7cc46a", 12) +
        `<rect x="32" y="70" width="11" height="22" rx="4" ${f("#7cc46a")}/><rect x="58" y="70" width="11" height="22" rx="4" ${f("#7cc46a")}/>` +
        `<path d="M32 50 L36 40 L42 48 L48 36 L54 46 L60 36 L64 48 Z" ${f("#f39a3d")}/>` +
        `<ellipse cx="50" cy="64" rx="27" ry="17" ${f("#7cc46a")}/>` +
        `<ellipse cx="86" cy="16" rx="12" ry="8" ${f("#7cc46a")}/>` + eye(88, 13),
    ),
  },
  dromedary: {
    name: "Одногорбый верблюд",
    group: "animals",
    svg: svg(
      `<path d="M14 50 Q20 48 25 37 C31 19 42 19 48 35 Q53 48 61 46 Q67 44 69 26 L70 15 Q68 7 73 8 L79 15 Q84 13 88 19 L93 22 Q96 28 89 31 L80 31 Q80 52 71 61 L70 83 Q71 89 62 87 L61 64 Q47 70 33 64 L29 85 Q27 89 20 86 L21 62 L20 55 Q16 57 12 70 Q11 76 6 73 Q8 58 14 50 Z" ${f("#e7ad62")}/>` +
        eye(82, 21),
    ),
  },
  camel: {
    name: "Двугорбый верблюд",
    group: "animals",
    svg: svg(
      `<path d="M14 50 Q19 48 22 35 C25 20 32 19 36 33 Q39 46 42 35 C46 18 54 20 58 37 Q60 46 61 46 Q67 44 69 26 L70 15 Q68 7 73 8 L79 15 Q84 13 88 19 L93 22 Q96 28 89 31 L80 31 Q80 52 71 61 L70 83 Q71 89 62 87 L61 64 Q47 70 33 64 L29 85 Q27 89 20 86 L21 62 L20 55 Q16 57 12 70 Q11 76 6 73 Q8 58 14 50 Z" ${f("#e7ad62")}/>` +
        eye(82, 21),
    ),
  },
  seahorse: {
    name: "Морской конёк",
    group: "animals",
    svg: svg(
      `<path d="M41 16 L43 6 L50 13 L56 7 L59 16 Q69 17 70 27 L87 30 L85 38 L67 36 Q61 43 53 40 Q51 45 59 51 C76 65 66 90 48 93 C33 95 23 86 27 76 C30 67 42 67 45 75 Q39 72 36 78 Q35 85 43 84 Q55 82 52 72 Q50 66 41 61 Q32 56 32 49 L19 53 Q17 42 30 35 Q29 22 41 16 Z" ${f("#ffac67")}/>` +
        eye(59, 25),
    ),
  },
  pig: {
    name: "Поросёнок",
    group: "animals",
    svg: svg(
      `<path d="M24 49 C13 51 6 47 7 40 C8 34 16 34 17 40 C18 45 12 47 8 44" fill="none" stroke="#d57989" stroke-width="5" stroke-linecap="round"/>` +
        `<path d="M19 53 Q18 31 42 28 Q54 26 65 31 L70 13 Q81 18 79 37 Q84 40 85 46 L91 46 Q94 46 94 51 L94 61 Q94 65 89 65 L81 65 Q76 73 71 74 L70 85 L60 85 L58 76 Q48 79 39 76 L36 85 L26 85 L26 71 Q18 65 19 53Z" ${f("#f39aaa")}/>` +
        `<ellipse cx="86" cy="55" rx="2" ry="3" fill="#a95365"/>` +
        eye(74, 46, 3),
    ),
  },
  sheep: {
    name: "Овечка",
    group: "animals",
    svg: svg(
      `<path d="M26 62 L39 62 L36 89 L27 89Z M57 62 L70 62 L66 89 L57 89Z" ${f("#926e58")}/>` +
        `<path d="M15 39 C7 29 17 19 27 22 C29 11 44 10 49 18 C57 9 70 16 70 25 C82 24 85 35 79 43 C88 52 80 64 71 64 C69 75 56 77 50 70 C43 79 30 75 28 68 C15 73 7 63 12 54 C4 51 6 41 15 39Z" ${f("#fff0d4")}/>` +
        `<path d="M65 35 Q69 24 80 30 Q86 32 87 41 Q95 47 92 54 Q88 62 76 57 Q67 53 65 44 Q57 49 52 40 Q56 34 65 35Z" ${f("#bd9473")}/>` +
        eye(80, 39, 2.8),
    ),
  },
  parrot: {
    name: "Попугай",
    group: "animals",
    svg: svg(
      `<path d="M39 52 C32 42 34 22 45 14 C59 4 76 11 79 24 L76 43 Q77 61 60 70 L23 92 L31 73 L15 82Z" ${f("#55bc8b")}/>` +
        `<path d="M76 23 Q94 24 92 40 Q90 47 84 51 Q85 38 73 36Z" ${f("#ffbd49")}/>` +
        `<path d="M54 38 Q67 40 61 53 Q53 64 32 69 Q35 51 44 42 Q49 37 54 38Z" ${f("#499bc9")}/>` +
        eye(66, 24, 3.5),
    ),
  },
};
