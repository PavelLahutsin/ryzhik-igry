/** «Двор звенит»: the yard's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { svg } from "./art-pen";
import { pic } from "./pics";

function yardBack(night: boolean): string {
  const sky = night ? "#35486c" : "#a9dfe7";
  const haze = night ? "#536380" : "#dcf1e8";
  const wall = night ? "#686a80" : "#f4d8ad";
  const roof = night ? "#50546a" : "#ca826a";
  const fence = night ? "#81849a" : "#f4ddb1";
  const rail = night ? "#62677c" : "#d4b78e";
  const ground = night ? "#737582" : "#e8cea4";
  const path = night ? "#868490" : "#f3dfb9";
  const outline = night ? "#393848" : "#675346";
  const posts = [
    ...Array.from({ length: 10 }, (_, i) => i * 68 - 2),
    ...Array.from({ length: 10 }, (_, i) => 922 + i * 68),
  ]
    .map((x, i) => `<path d="M${x} 624 v-139 l33 -${24 + (i % 3) * 4} l33 ${24 + (i % 3) * 4} v139Z"/>`)
    .join("");
  const skyBits = night
    ? `<path d="M1025 71 A56 56 0 1 0 1091 144 A60 60 0 0 1 1025 71Z" fill="#ffebbb"/><g fill="#fff1cd"><circle cx="342" cy="100" r="4"/><circle cx="547" cy="172" r="5"/><circle cx="705" cy="67" r="4"/><circle cx="870" cy="206" r="4"/><circle cx="1192" cy="92" r="5"/><circle cx="1354" cy="184" r="4"/><circle cx="1510" cy="74" r="4"/></g>`
    : `<circle cx="1050" cy="113" r="57" fill="#ffe29a"/><path d="M383 154 Q376 130 407 125 Q415 83 461 99 Q485 72 518 103 Q547 101 554 126 Q591 125 593 154Z M1225 236 Q1225 217 1249 215 Q1266 178 1298 196 Q1328 178 1345 211 Q1373 208 1380 236Z" fill="#fff4db"/>`;
  return svg(
    1600,
    1000,
    `<rect width="1600" height="1000" fill="${sky}"/>` +
      `<path d="M0 372 Q290 300 600 367 T1190 349 Q1420 313 1600 347 V580 H0Z" fill="${haze}"/>` +
      skyBits +
      `<g stroke="${outline}" stroke-width="4" stroke-linejoin="round">` +
      `<path d="M-15 262 L85 185 L202 266 V604 H-15Z" fill="${wall}"/>` +
      `<path d="M-16 249 L85 165 L218 258 L207 277 L85 193 L-16 276Z" fill="${roof}"/>` +
      `<rect x="49" y="305" width="79" height="95" rx="9" fill="${night ? "#f5d59b" : "#bce4df"}"/>` +
      `<path d="M89 306 V398 M50 352 H127" fill="none"/>` +
      `<path d="M1195 461 V383 L1313 302 L1467 383 V461Z" fill="${wall}"/>` +
      `<path d="M1178 384 L1313 285 L1484 380 L1472 397 L1313 311 L1191 399Z" fill="${roof}"/>` +
      `</g>` +
      `<rect y="496" width="1600" height="504" fill="${ground}"/>` +
      `<path d="M720 560 Q846 675 582 786 Q401 867 358 1000 H1044 Q904 898 1002 801 Q1103 689 875 560Z" fill="${path}"/>` +
      `<g fill="${fence}" stroke="${outline}" stroke-width="4" stroke-linejoin="round">${posts}</g>` +
      `<g fill="${rail}" stroke="${outline}" stroke-width="3"><path d="M0 519 H678 V533 H0Z M922 519 H1600 V533 H922Z"/><path d="M0 590 H678 V604 H0Z M922 590 H1600 V604 H922Z"/></g>` +
      `<g fill="${night ? "#666877" : "#cfb892"}"><ellipse cx="389" cy="694" rx="16" ry="5"/><ellipse cx="416" cy="689" rx="7" ry="3"/><ellipse cx="119" cy="951" rx="12" ry="4"/><ellipse cx="1107" cy="899" rx="14" ry="4"/><ellipse cx="1511" cy="733" rx="11" ry="4"/><ellipse cx="1489" cy="738" rx="6" ry="3"/></g>`,
  );
}

/** sway cycles n 0..2 — laundry swings */
function yardLineArt(n: number): string {
  const tilt = [0, 12, -12][n % 3];
  return svg(
    395,
    316,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="15" height="301" rx="7" fill="#ca9a72"/><rect x="374" y="5" width="15" height="306" rx="7" fill="#ca9a72"/><path d="M12 27 Q190 100 382 22" fill="none"/><g transform="rotate(${tilt} 102 53)"><path d="M53 40 Q100 55 151 60 L145 166 Q94 164 49 145Z" fill="#69c3bb"/><path d="M55 127 Q96 143 140 146" fill="none" stroke="#fff1ce" stroke-width="10"/></g><g transform="rotate(${tilt} 221 60)"><path d="M192 64 L219 63 L220 108 Q235 103 241 116 Q245 134 220 139 L193 140Z" fill="#ef987e"/><path d="M233 62 L260 58 L264 100 Q280 94 284 110 Q285 124 262 131 L237 133Z" fill="#f6c971"/></g><path d="M64 37 L61 52 M143 52 L141 66 M200 56 L201 70 M251 52 L253 66" stroke="#906747" stroke-width="7"/></g>`,
  );
}

/** flap: on = gate open */
function yardGateArt(on: boolean): string {
  const leaf = on ? "matrix(.29 .15 0 1 15 -3)" : "matrix(1 0 0 1 0 0)";
  return svg(
    258,
    195,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M232 189 V24 L243 9 L254 24 V189Z" fill="#ffe8ba"/><g transform="${leaf}"><path d="M21 69 Q123 8 235 64 V167 H21Z" fill="#e79378"/><path d="M66 50 V164 M109 41 V164 M152 41 V164 M195 48 V164" fill="none" stroke="#ba6f59"/><path d="M25 145 L226 70 L231 83 L30 159Z" fill="#ffdaa0"/><circle cx="211" cy="113" r="8" fill="#ffe5a1"/></g><path d="M4 189 V24 L15 9 L26 24 V189Z" fill="#ffe8ba"/><path d="M18 84 H35 M18 147 H35" fill="none"/></g>`,
  );
}

/** turn cycles n 0..2 */
function yardWheelArt(n: number): string {
  return svg(
    150,
    241,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round"><rect x="70" y="70" width="10" height="166" rx="5" fill="#efc58c"/><g transform="rotate(${(n % 3) * 120} 75 75)"><path d="M75 75 L39 23 Q65 5 94 10Z" fill="#ef947e"/><path d="M75 75 L127 39 Q145 65 140 94Z" fill="#f7ce70"/><path d="M75 75 L111 127 Q85 145 56 140Z" fill="#76c8bc"/><path d="M75 75 L23 111 Q5 85 10 56Z" fill="#b6a2cc"/></g><circle cx="75" cy="75" r="10" fill="#fff1c8"/></g>`,
  );
}

function yardBellsArt(): string {
  return svg(
    157,
    169,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M149 163 V10 H12 V23 H137 V163Z" fill="#c39673"/><path d="M35 23 V76 M99 23 V100" fill="none"/><circle cx="35" cy="120" r="8" fill="#e79b67"/><circle cx="99" cy="146" r="8" fill="#e79b67"/><path d="M6 115 Q17 103 17 89 Q17 72 35 70 Q53 72 53 89 Q53 104 64 115 Q35 126 6 115Z" fill="#f4c66f"/><path d="M70 141 Q81 129 81 115 Q81 98 99 96 Q117 98 117 115 Q117 130 128 141 Q99 152 70 141Z" fill="#81c9bf"/></g>`,
  );
}

function yardBenchArt(): string {
  return svg(
    338,
    178,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M36 14 H51 V163 H36Z M287 14 H302 V163 H287Z" fill="#ac805f"/><rect x="13" y="9" width="312" height="36" rx="11" fill="#86c8b8"/><rect x="13" y="53" width="312" height="31" rx="9" fill="#9ed8c5"/><path d="M32 119 H51 L43 173 H24Z M286 119 H305 L314 173 H294Z" fill="#c3936f"/><path d="M25 99 H312 L333 118 V131 H5 V118Z" fill="#f1ca91"/><path d="M7 118 H331" fill="none"/></g>`,
  );
}

/** stack cycles n 0..2 — sandcastle grows */
function yardSandArt(n: number): string {
  const mid = n % 3 >= 1 ? `<path d="M138 87 L145 56 Q174 47 203 56 L210 87 Q175 98 138 87Z" fill="#efc477"/><ellipse cx="174" cy="56" rx="29" ry="6" fill="#ffe0a1"/>` : "";
  const flag = n % 3 === 2 ? `<path d="M174 52 V8 L204 17 L175 28" fill="#74c6bb"/>` : "";
  return svg(
    395,
    197,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M52 77 H342 L390 149 L348 190 H47 L5 150Z" fill="#d48468"/><path d="M54 80 H340 L380 144 L345 158 H49 L16 144Z" fill="#ffe0a1"/><path d="M14 137 L51 151 H345 L381 137 L390 149 L350 168 H46 L5 150Z" fill="#f2ad82"/><path d="M47 168 V188 M349 168 V188" fill="none"/><path d="M112 124 L121 90 Q173 77 226 90 L236 124 Q179 141 112 124Z" fill="#e9b967"/><ellipse cx="174" cy="90" rx="53" ry="10" fill="#f8d18a"/>${mid}${flag}<path d="M283 118 L313 88 M276 112 Q255 119 258 133 Q272 140 291 123Z" fill="#80c8bf"/><ellipse cx="316" cy="85" rx="9" ry="7" fill="#ee9b7f"/></g>`,
  );
}

/** sprinkle cycles n 0..2; puddle ripples, colour follows night */
function yardPuddleArt(n: number, night: boolean): string {
  const splash =
    n % 3 === 1
      ? `<ellipse cx="149" cy="63" rx="27" ry="7"/><path d="M145 46 Q128 34 132 28 Q139 25 145 46Z M157 39 Q157 22 165 20 Q171 25 157 39Z" fill="#d2eff0"/>`
      : n % 3 === 2
        ? `<ellipse cx="149" cy="63" rx="48" ry="13"/><ellipse cx="149" cy="63" rx="22" ry="6"/>`
        : "";
  return svg(
    293,
    107,
    `<path d="M7 68 Q10 49 64 48 Q91 47 108 35 Q136 19 174 34 Q191 43 223 40 Q270 36 284 56 Q298 74 258 82 Q230 86 215 96 Q181 108 148 95 Q122 86 92 93 Q46 101 34 85 Q2 84 7 68Z" fill="${night ? "#839fba" : "#98d9dc"}" stroke="#3b2e25" stroke-width="4" stroke-linejoin="round"/><g fill="none" stroke="${night ? "#d0deed" : "#f1fff5"}" stroke-width="4" stroke-linecap="round"><path d="M33 64 Q50 57 72 59 M211 78 Q230 69 252 68"/>${splash}</g>`,
  );
}

export const ROOM: RoomArt = {
  back: yardBack,
  props: {
    line: { x: 228, y: 315, w: 395, h: 316, art: (s) => pic("line", { pos: "top" }) ?? yardLineArt(s.n) },
    gate: { x: 671, y: 437, w: 258, h: 195, art: (s) => pic(s.on ? "gate-open" : "gate") ?? yardGateArt(s.on) },
    pinwheel: { x: 968, y: 331, w: 150, h: 241, art: (s) => pic("beach-pinwheel") ?? yardWheelArt(s.n) },
    bells: { x: 1389, y: 388, w: 157, h: 169, art: () => pic("bells", { pos: "top" }) ?? yardBellsArt() },
    bench: { x: 1052, y: 628, w: 338, h: 178, art: () => pic("bench") ?? yardBenchArt() },
    sandpit: { x: 48, y: 704, w: 395, h: 197, art: (s) => pic("sandpit") ?? yardSandArt(s.n) },
    puddle: { x: 1258, y: 850, w: 293, h: 107, art: (s) => pic("puddle") ?? yardPuddleArt(s.n, s.night) },
  },
};
