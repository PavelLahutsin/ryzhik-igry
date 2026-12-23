/** «Тени»: the nature pictures (a lazy pack; see shapes.ts for the full set). */
import { O, eye, f, fir, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const NATURE: Record<string, Shape> = {
  fir: { name: "Ёлочка", group: "nature", svg: fir(3) },
  fir2: { name: "Ёлочка поменьше веточек", group: "nature", svg: fir(2) },
  tree: {
    name: "Дерево",
    group: "nature",
    svg: svg(
      `<path d="M42 94 L44 60 L36 50 L44 52 L48 44 L52 52 L64 46 L56 60 L58 94 Z" ${f("#a8743f")}/>` +
        `<path d="M50 6 C34 6 26 18 28 28 C14 30 10 46 18 54 C14 66 30 72 40 64 C46 70 56 70 62 64 C72 72 88 66 84 54 C92 46 86 30 72 28 C74 18 66 6 50 6 Z" ${f("#6fbf4a")}/>`,
    ),
  },
  cactus: {
    name: "Кактус",
    group: "nature",
    svg: svg(
      `<path d="M30 60 C18 60 16 50 16 34 C16 28 26 28 26 34 L26 48 L34 48 Z" ${f("#6fbf4a")}/>` +
        `<path d="M66 50 C80 50 84 40 84 26 C84 20 74 20 74 26 L74 40 L66 40 Z" ${f("#6fbf4a")}/>` +
        `<path d="M36 76 L36 18 C36 6 64 6 64 18 L64 76 Z" ${f("#6fbf4a")}/>` +
        `<path d="M26 74 L74 74 L68 94 L32 94 Z" ${f("#e8873a")}/>` + `<circle cx="50" cy="8" r="5" ${f("#f27aa0")}/>`,
    ),
  },
  moon: {
    name: "Месяц",
    group: "nature",
    svg: svg(`<path d="M60 6 C30 10 14 34 18 58 C22 80 44 96 70 92 C50 84 38 66 40 46 C42 28 50 14 60 6 Z" ${f("#ffd84a")}/>` + eye(32, 52)),
  },
  cloud: {
    name: "Тучка",
    group: "nature",
    svg: svg(
      `<path d="M20 70 C6 70 6 50 20 48 C20 32 40 26 48 38 C56 22 82 26 80 46 C96 46 96 70 80 70 Z" ${f("#e3eef7")}/>` +
        rope("M30 80 L26 92 M50 80 L46 94 M70 80 L66 92", "#4aa3df", 4),
    ),
  },
  snowman: {
    name: "Снеговик",
    group: "nature",
    svg: svg(
      `<circle cx="50" cy="74" r="22" ${f("#fff")}/><circle cx="50" cy="40" r="16" ${f("#fff")}/>` +
        `<rect x="38" y="8" width="24" height="16" ${f("#3b2e25")}/><rect x="32" y="22" width="36" height="5" rx="2" ${f("#3b2e25")}/>` +
        `<path d="M50 42 L66 46 L50 48 Z" ${f("#f39a3d")}/>` + eye(44, 36, 2) + eye(56, 36, 2) +
        rope("M34 60 L12 48", "#a8743f", 3) + rope("M66 60 L88 48", "#a8743f", 3),
    ),
  },
  // ---------------------------------------------------------------- v22: new outlines
  lightning: {
    name: "Молния",
    group: "nature",
    svg: svg(
      `<path d="M50 7 H77 L59 39 H82 L27 93 L40 56 H19 Z" ${f("#ffd34f")}/>`,
    ),
  },

  // v23 (Astra)
  wave: {
    name: "Волна",
    group: "nature",
    svg: svg(
      `<path d="M7 83 C24 78 24 55 34 36 C45 14 69 9 83 21 Q92 28 92 40 C80 30 68 33 66 44 C62 60 78 69 92 64 Q85 82 66 86 Q44 91 7 83Z" ${f("#54bdda")}/>` +
        `<path d="M32 72 Q42 67 47 54" ${O}/>`,
    ),
  },
};
