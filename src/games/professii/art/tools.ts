/** The tools on the tray, drawn in code (100 × 100). */
import { artImg, hasArt } from "../../../shared/art";
import { O, o, svg } from "./base";

export const TOOLS: Record<string, { name: string; art: string }> = {
  thermo: {
    name: "Градусник",
    art: svg(`<g transform="rotate(-40 50 50)"><rect x="14" y="42" width="66" height="16" rx="8" fill="#fff" ${o}/><rect x="24" y="47" width="40" height="6" rx="3" fill="#e8463a"/><circle cx="82" cy="50" r="11" fill="#e8463a" ${o}/></g>`),
  },
  medicine: {
    name: "Сироп",
    art: svg(`<rect x="30" y="34" width="40" height="54" rx="10" fill="#e8708a" ${o}/><rect x="36" y="18" width="28" height="18" rx="4" fill="#fff" ${o}/><rect x="36" y="50" width="28" height="22" rx="4" fill="#fff"/><path d="M50 54 v14 M43 61 h14" stroke="#e8463a" stroke-width="4" stroke-linecap="round"/>`),
  },
  blanket: {
    name: "Одеяло",
    art: svg(`<path d="M12 26 Q50 14 88 26 L86 80 Q50 90 14 80 Z" fill="#ffb23f" ${o}/><path d="M20 44 Q50 36 80 44 M18 62 Q50 54 82 62" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  },
  tea: {
    name: "Чай",
    art: svg(`<path d="M20 44 H70 V64 C70 82 20 82 20 64 Z" fill="#fff" ${o}/><path d="M70 50 C86 50 86 68 70 68" fill="none" ${o}/><ellipse cx="45" cy="46" rx="22" ry="4" fill="#c0392b"/><path d="M34 34 q-6 -8 0 -16 M48 34 q-6 -8 0 -16 M62 34 q-6 -8 0 -16" fill="none" stroke="#c9b8a3" stroke-width="3.5" stroke-linecap="round"/>`),
  },
  cotton: {
    name: "Ватка",
    art: svg(`<circle cx="40" cy="52" r="18" fill="#fff" ${o}/><circle cx="58" cy="44" r="18" fill="#fff" ${o}/><circle cx="62" cy="62" r="16" fill="#fff" ${o}/><circle cx="44" cy="66" r="14" fill="#fff" ${o}/><circle cx="50" cy="54" r="14" fill="#fff"/>`),
  },
  cream: {
    name: "Мазь",
    art: svg(`<path d="M24 30 L66 30 L80 74 L38 74 Z" fill="#6db3d4" ${o} transform="rotate(-20 50 52)"/><rect x="70" y="18" width="16" height="14" rx="3" fill="#fff" ${o} transform="rotate(-20 50 52)"/><path d="M38 52 H62" stroke="#fff" stroke-width="5" stroke-linecap="round" transform="rotate(-20 50 52)"/>`),
  },
  bandage: {
    name: "Бинт",
    art: svg(`<path d="M62 66 C78 70 86 80 84 94 L72 94 C74 84 70 78 60 76 Z" fill="#fff" ${o}/><path d="M26 28 V70 C26 80 66 80 66 70 V28" fill="#fff" ${o}/><ellipse cx="46" cy="28" rx="20" ry="8" fill="#f4efe6" ${o}/><ellipse cx="46" cy="28" rx="7" ry="3" fill="#d9cdbb"/><path d="M27 44 C34 50 58 50 65 44 M27 58 C34 64 58 64 65 58" fill="none" stroke="#e6dccd" stroke-width="3"/>`),
  },
  sticker: {
    name: "Наклейка",
    art: svg(`<circle cx="50" cy="50" r="38" fill="#fff" ${o}/><path d="M50 22 L58 42 L80 42 L62 56 L69 77 L50 64 L31 77 L38 56 L20 42 L42 42 Z" fill="#ffd54a" ${o}/>`),
  },
  light: {
    name: "Фонарик",
    art: svg(`<rect x="16" y="40" width="46" height="22" rx="6" fill="#6db3d4" ${o}/><path d="M62 36 L80 28 V74 L62 66 Z" fill="#9fd3ea" ${o}/><path d="M84 40 L96 34 M84 51 H98 M84 62 L96 68" stroke="#ffc94a" stroke-width="4" stroke-linecap="round"/>`),
  },
  spray: {
    name: "Спрей",
    art: svg(`<rect x="32" y="40" width="34" height="48" rx="8" fill="#7cc46a" ${o}/><rect x="40" y="24" width="18" height="18" rx="3" fill="#fff" ${o}/><path d="M58 30 H76" ${o}/><circle cx="84" cy="24" r="3" fill="#9fd3ea"/><circle cx="88" cy="32" r="3" fill="#9fd3ea"/><circle cx="84" cy="38" r="3" fill="#9fd3ea"/>`),
  },
  scarf: {
    name: "Шарф",
    art: svg(`<path d="M14 34 Q50 52 86 34 L88 50 Q50 70 12 50 Z" fill="#e8463a" ${o}/><path d="M56 56 L60 90 L76 88 L70 52" fill="#e8463a" ${o}/><path d="M60 72 L74 70 M61 80 L75 78" stroke="#fff" stroke-width="4"/>`),
  },
  honey: {
    name: "Молоко с мёдом",
    art: svg(`<path d="M22 40 H68 V66 C68 84 22 84 22 66 Z" fill="#fff" ${o}/><path d="M68 48 C84 48 84 66 68 66" fill="none" ${o}/><ellipse cx="45" cy="42" rx="20" ry="4" fill="#f5a623"/><path d="M32 30 q-5 -8 0 -14 M46 30 q-5 -8 0 -14 M60 30 q-5 -8 0 -14" fill="none" stroke="#c9b8a3" stroke-width="3.5" stroke-linecap="round"/>`),
  },
  hose: {
    name: "Шланг",
    art: svg(`<circle cx="46" cy="52" r="30" fill="none" stroke="#3b2e25" stroke-width="16"/><circle cx="46" cy="52" r="30" fill="none" stroke="#e9cf7a" stroke-width="10"/><circle cx="46" cy="52" r="12" fill="#c9302c" ${o}/><path d="M74 60 L92 70" stroke="#3b2e25" stroke-width="14" stroke-linecap="round"/><path d="M74 60 L92 70" stroke="#b0b8c0" stroke-width="8" stroke-linecap="round"/>`),
  },
  water: {
    name: "Вода",
    art: svg(`<path d="M18 74 L56 40" stroke="#3b2e25" stroke-width="18" stroke-linecap="round"/><path d="M18 74 L56 40" stroke="#e9cf7a" stroke-width="11" stroke-linecap="round"/><path d="M52 44 L68 28" stroke="#3b2e25" stroke-width="14" stroke-linecap="round"/><path d="M52 44 L68 28" stroke="#b0b8c0" stroke-width="8" stroke-linecap="round"/><circle cx="80" cy="18" r="5" fill="#6db3d4"/><circle cx="88" cy="28" r="4" fill="#6db3d4"/><circle cx="76" cy="30" r="3.5" fill="#6db3d4"/>`),
  },
  ladder: {
    name: "Лестница",
    art: svg(`<path d="M30 92 L46 8 M58 92 L74 8" ${O} stroke-width="6"/><path d="M33 76 H61 M36 58 H64 M40 40 H68 M43 22 H71" stroke="#c9302c" stroke-width="6" stroke-linecap="round"/>`),
  },
  glove: {
    name: "Перчатки",
    art: svg(`<path d="M30 88 V44 C30 36 40 36 40 44 V30 C40 22 50 22 50 30 V26 C50 18 60 18 60 26 V34 C60 28 70 28 70 36 V62 C70 78 62 88 50 88 Z" fill="#ffb23f" ${o}/><path d="M30 56 C20 50 14 58 22 66 L32 76" fill="#ffb23f" ${o}/><rect x="28" y="80" width="44" height="12" rx="4" fill="#c9302c" ${o}/>`),
  },
  milk: {
    name: "Молочко",
    art: svg(`<path d="M14 52 H86 C84 76 68 86 50 86 C32 86 16 76 14 52 Z" fill="#6db3d4" ${o}/><ellipse cx="50" cy="52" rx="36" ry="9" fill="#fff" ${o}/>`),
  },
  bucket: {
    name: "Ведро",
    art: svg(`<path d="M22 36 H78 L70 88 H30 Z" fill="#c9302c" ${o}/><ellipse cx="50" cy="36" rx="28" ry="7" fill="#6db3d4" ${o}/><path d="M24 36 C24 6 76 6 76 36" fill="none" ${o}/>`),
  },
  shovel: {
    name: "Лопата",
    art: svg(`<path d="M66 12 L44 56" stroke="#3b2e25" stroke-width="10" stroke-linecap="round"/><path d="M66 12 L44 56" stroke="#c48a4a" stroke-width="5" stroke-linecap="round"/><path d="M32 52 L58 64 L50 86 C44 94 26 88 22 80 Z" fill="#b0b8c0" ${o}/><path d="M60 8 H74" ${O} stroke-width="6"/>`),
  },
};

// v29: painted pictures for the tools, the basket, the coin and the till.
const TOOL_PIC: Record<string, string> = { light: "flashlight", scarf: "scarf", bucket: "bucket" };
for (const [id, tool] of Object.entries(TOOLS)) {
  const pic = hasArt(`pt-${id}`) ? `pt-${id}` : TOOL_PIC[id];
  if (pic && hasArt(pic)) tool.art = artImg(pic);
}
