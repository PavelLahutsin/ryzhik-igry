/** «Тени»: the toys pictures (a lazy pack; see shapes.ts for the full set). */
import { O, crown, eye, f, rope, svg } from "./shapes-lib";
import type { Shape } from "./shapes-lib";

export const TOYS: Record<string, Shape> = {
  teddy: {
    name: "Мишка-игрушка",
    group: "toys",
    svg: svg(
      `<circle cx="32" cy="16" r="9" ${f("#c8862f")}/><circle cx="68" cy="16" r="9" ${f("#c8862f")}/>` +
        `<circle cx="20" cy="56" r="9" ${f("#c8862f")}/><circle cx="80" cy="56" r="9" ${f("#c8862f")}/>` +
        `<circle cx="32" cy="86" r="10" ${f("#c8862f")}/><circle cx="68" cy="86" r="10" ${f("#c8862f")}/>` +
        `<ellipse cx="50" cy="64" rx="24" ry="24" ${f("#c8862f")}/>` +
        `<circle cx="50" cy="30" r="20" ${f("#c8862f")}/>` +
        `<ellipse cx="50" cy="36" rx="8" ry="6" ${f("#ecc790")}/>` + eye(43, 26) + eye(57, 26) +
        `<ellipse cx="50" cy="66" rx="12" ry="12" fill="#ecc790"/>`,
    ),
  },
  pyramid: {
    name: "Пирамидка",
    group: "toys",
    svg: svg(
      `<rect x="47" y="6" width="6" height="80" ${f("#c8862f")}/>` +
        `<ellipse cx="50" cy="80" rx="36" ry="10" ${f("#e8463a")}/>` +
        `<ellipse cx="50" cy="64" rx="28" ry="9" ${f("#f39a3d")}/>` +
        `<ellipse cx="50" cy="49" rx="21" ry="8" ${f("#ffd84a")}/>` +
        `<ellipse cx="50" cy="35" rx="15" ry="7" ${f("#6fbf4a")}/>` +
        `<circle cx="50" cy="18" r="9" ${f("#4aa3df")}/>` +
        `<rect x="30" y="88" width="40" height="7" rx="3" ${f("#c8862f")}/>`,
    ),
  },
  drum: {
    name: "Барабан",
    group: "toys",
    svg: svg(
      rope("M30 34 L8 6", "#ecc790", 4) + rope("M70 34 L92 6", "#ecc790", 4) +
        `<circle cx="8" cy="6" r="5" ${f("#e8463a")}/><circle cx="92" cy="6" r="5" ${f("#e8463a")}/>` +
        `<path d="M14 42 L14 78 C14 92 86 92 86 78 L86 42 Z" ${f("#e8463a")}/>` +
        `<path d="M14 46 L32 84 L50 46 L68 84 L86 46" fill="none" stroke="#fff" stroke-width="3"/>` +
        `<ellipse cx="50" cy="42" rx="36" ry="12" ${f("#fff2c2")}/>`,
    ),
  },
  top: {
    name: "Юла",
    group: "toys",
    svg: svg(
      `<rect x="45" y="4" width="10" height="22" rx="3" ${f("#c8862f")}/>` +
        `<path d="M10 46 C10 34 30 24 50 24 C70 24 90 34 90 46 L54 92 L46 92 Z" ${f("#9b8cf0")}/>` +
        `<path d="M10 46 C30 56 70 56 90 46" fill="none" ${O}/>` +
        `<path d="M22 62 C38 68 62 68 78 62" fill="none" stroke="#ffd84a" stroke-width="6"/>`,
    ),
  },
  robot: {
    name: "Робот",
    group: "toys",
    svg: svg(
      rope("M50 18 L50 8", "#a9b4c2", 3) + `<circle cx="50" cy="6" r="5" ${f("#e8463a")}/>` +
        `<rect x="30" y="18" width="40" height="28" rx="6" ${f("#a9b4c2")}/>` +
        `<circle cx="41" cy="31" r="5" fill="#7cc4ef" ${O}/><circle cx="59" cy="31" r="5" fill="#7cc4ef" ${O}/>` +
        `<rect x="26" y="50" width="48" height="30" rx="6" ${f("#4aa3df")}/>` +
        `<rect x="10" y="52" width="12" height="24" rx="5" ${f("#a9b4c2")}/><rect x="78" y="52" width="12" height="24" rx="5" ${f("#a9b4c2")}/>` +
        `<rect x="32" y="80" width="12" height="14" rx="3" ${f("#a9b4c2")}/><rect x="56" y="80" width="12" height="14" rx="3" ${f("#a9b4c2")}/>` +
        `<circle cx="50" cy="64" r="5" ${f("#ffd84a")}/>`,
    ),
  },
  rattle: {
    name: "Погремушка",
    group: "toys",
    svg: svg(
      rope("M50 52 L50 90", "#f27aa0", 9) +
        `<circle cx="50" cy="92" r="6" ${f("#f27aa0")}/>` +
        `<circle cx="50" cy="30" r="24" ${f("#ffd84a")}/>` +
        `<circle cx="42" cy="24" r="4" fill="#e8463a"/><circle cx="58" cy="26" r="4" fill="#4aa3df"/><circle cx="50" cy="38" r="4" fill="#6fbf4a"/>`,
    ),
  },
  bucket: {
    name: "Ведёрко",
    group: "toys",
    svg: svg(
      `<path d="M30 38 C30 12 70 12 70 38" fill="none" stroke="#3b2e25" stroke-width="4"/>` +
        `<path d="M22 38 L78 38 L70 90 L30 90 Z" ${f("#4aa3df")}/>` +
        `<rect x="18" y="32" width="64" height="10" rx="4" ${f("#7cc4ef")}/>` +
        rope("M84 92 L94 50", "#e8463a", 4) + `<path d="M88 52 L98 50 L96 30 L88 34 Z" ${f("#e8463a")}/>`,
    ),
  },
  matryoshka: {
    name: "Матрёшка",
    group: "toys",
    svg: svg(
      `<path d="M50 42 C20 42 18 70 22 92 L78 92 C82 70 80 42 50 42 Z" ${f("#e8463a")}/>` +
        `<circle cx="50" cy="30" r="22" ${f("#e8463a")}/>` +
        `<circle cx="50" cy="32" r="14" fill="#fde3c8" ${O}/>` +
        eye(45, 30, 2) + eye(55, 30, 2) + `<circle cx="42" cy="37" r="2.5" fill="#f27aa0"/><circle cx="58" cy="37" r="2.5" fill="#f27aa0"/>` +
        `<circle cx="50" cy="68" r="11" ${f("#ffd84a")}/>`,
    ),
  },
  // ---------------------------------------------------------------- food
  crown: { name: "Корона с тремя зубчиками", group: "toys", svg: crown(3) },
  crown5: { name: "Корона с пятью зубчиками", group: "toys", svg: crown(5) },
  guitar: {
    name: "Гитара",
    group: "toys",
    svg: svg(
      `<g transform="rotate(20 50 50)">` +
        `<circle cx="50" cy="74" r="21" ${f("#f39a3d")}/><circle cx="50" cy="47" r="15" ${f("#f39a3d")}/>` +
        `<path d="M36 62 C40 58 60 58 64 62" fill="#f39a3d"/>` +
        `<circle cx="50" cy="62" r="6" fill="#3b2e25"/>` +
        `<rect x="45" y="8" width="10" height="44" rx="2" ${f("#a8743f")}/>` +
        `<rect x="41" y="0" width="18" height="12" rx="3" ${f("#a8743f")}/>` +
        `<rect x="40" y="80" width="20" height="5" rx="2" ${f("#a8743f")}/>` +
        `</g>`,
    ),
  },
  castle: {
    name: "Игрушечный замок",
    group: "toys",
    svg: svg(
      `<path d="M10 89 L13 57 L8 54 L8 39 L16 39 L16 46 L23 46 L23 39 L31 39 L31 53 L37 53 L37 25 L45 25 L45 32 L54 32 L54 25 L63 25 L63 53 L69 53 L69 39 L77 39 L77 46 L84 46 L84 39 L92 39 L92 54 L87 57 L90 89Z" ${f("#cf90db")}/>` +
        `<path d="M40 88 L40 73 Q50 57 60 73 L60 88Z" ${f("#975cac")}/>`,
    ),
  },
  flagcastle: {
    name: "Замок с флажком",
    group: "toys",
    svg: svg(
      `<path d="M58 30 L58 7 L82 12 L64 20 L64 30Z" ${f("#ff8167")}/>` +
        `<path d="M10 89 L13 57 L8 54 L8 39 L16 39 L16 46 L23 46 L23 39 L31 39 L31 53 L37 53 L37 25 L45 25 L45 32 L54 32 L54 25 L63 25 L63 53 L69 53 L69 39 L77 39 L77 46 L84 46 L84 39 L92 39 L92 54 L87 57 L90 89Z" ${f("#cf90db")}/>` +
        `<path d="M40 88 L40 73 Q50 57 60 73 L60 88Z" ${f("#975cac")}/>`,
    ),
  },
};
