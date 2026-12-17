import { cornerPoints, shapePath, type Fig, type Shape, type Tint } from "./logic";
import type { ThingId } from "./levels";
import { artImg, hasArt } from "../../shared/art";

const INK = "#3b2e25";
const O = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string, vb = "0 0 100 100", fit = ""): string => `<svg viewBox="${vb}"${fit ? ` preserveAspectRatio="${fit}"` : ""} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const SHAPE_COLOR: Record<Shape, string> = {
  circle: "#e8463a",
  square: "#3a8fd4",
  triangle: "#ffc94a",
  star: "#ff8a3d",
  heart: "#f58fb4",
  rhombus: "#5fbf4e",
  oval: "#9b6cd8",
  rect: "#3fae6a",
  pentagon: "#e8463a",
  hexagon: "#3a8fd4",
};

export const TINT_HEX: Record<Tint, string> = {
  red: "#e8463a",
  blue: "#3a8fd4",
  yellow: "#ffc94a",
  green: "#5fbf4e",
  purple: "#9b6cd8",
  orange: "#ff8a3d",
};

/** Radius of a figure of size 1 / 2 / 3 in a 100 × 100 box. */
export const FIG_R = { 1: 20, 2: 31, 3: 42 } as const;

/** A glossy toy highlight on the upper-left of a figure. */
function shine(cx: number, cy: number, r: number): string {
  const rx = Math.max(2.2, r * 0.18);
  const ry = Math.max(1.5, r * 0.11);
  return `<ellipse cx="${(cx - r * 0.28).toFixed(1)}" cy="${(cy - r * 0.34).toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="#fff" opacity=".78"/>`;
}

/** A figure: shape, colour, size (all in one 100 box so sizes compare), maybe turned. */
export function figSvg(f: Fig): string {
  const r = FIG_R[f.size];
  const t = f.turn ? ` transform="rotate(${f.turn} 50 50)"` : "";
  return svg(
    `<g${t}><path d="${shapePath(f.shape, 50, 50, r)}" fill="${TINT_HEX[f.tint]}" ${O}/>` +
      `<path d="${shapePath(f.shape, 50 - r * 0.1, 50 - r * 0.14, r * 0.4)}" fill="#fff" opacity=".28"/>` +
      `${shine(50, 50, r)}</g>`,
  );
}

/** A dark hole of a figure's shape and size (the figure that fits drops in). */
export function figHoleSvg(f: Fig): string {
  const r = FIG_R[f.size] + 2;
  return svg(`<path d="${shapePath(f.shape, 50, 50, r)}" fill="${INK}" opacity=".82"/><path d="${shapePath(f.shape, 50, 50, r)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`);
}

/** A big shape for «Сколько углов?»; `marks` puts numbered dots on its corners. */
export function cornersSvg(shape: Shape, tint: Tint, marks: boolean): string {
  const pts = cornerPoints(shape, 50, 52, 40);
  const dots = marks
    ? pts
        .map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="#fff" ${O} stroke-width="3"/><text x="${x.toFixed(1)}" y="${(y + 3.6).toFixed(1)}" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="10" fill="${INK}" text-anchor="middle">${i + 1}</text>`)
        .join("")
    : "";
  return svg(`<path d="${shapePath(shape, 50, 52, 40)}" fill="${TINT_HEX[tint]}" ${O}/>${shine(50, 52, 40)}${dots}`, "-6 -4 112 112");
}

const NUM_COLOR = ["#e8463a", "#ff8a3d", "#e0a91a", "#2f9a55", "#2f86ad", "#7a4eb8"];

/** A number with that many dots under it (an answer button). */
export function numberSvg(n: number): string {
  const c = NUM_COLOR[(n - 1) % NUM_COLOR.length] ?? INK;
  let dots = "";
  for (let i = 0; i < n; i++) {
    const x = 50 + (i - (n - 1) / 2) * 14;
    dots += `<circle cx="${x.toFixed(1)}" cy="84" r="5.2" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
  }
  return svg(
    `<circle cx="50" cy="44" r="32" fill="#fff8ea" stroke="${c}" stroke-width="4"/>` +
      `<text x="50" y="58" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="46" fill="${c}" text-anchor="middle">${n}</text>${dots}`,
  );
}

const lerp = (v: number, n: number, a: number, b: number): number => (n <= 1 ? b : a + ((v - 1) / (n - 1)) * (b - a));

/** A pencil `v` of `n` long (1 = shortest), lying left-aligned. The face stays by the eraser so length is what changes. */
export function pencilSvg(v: number, n: number, color = "#3a8fd4"): string {
  const L = lerp(v, n, 102, 206);
  const bodyRight = L - 36;
  const shineEnd = Math.max(62, bodyRight - 10);
  return svg(
    `<rect x="6" y="8" width="${bodyRight - 6}" height="28" rx="9" fill="${color}" ${O} stroke-width="3"/>` +
      `<path d="M58 12 H${shineEnd}" stroke="#fff" stroke-width="3.5" opacity=".55" stroke-linecap="round"/>` +
      `<rect x="6" y="8" width="14" height="28" rx="8" fill="#f7b4cf" ${O} stroke-width="3"/>` +
      `<rect x="18" y="8" width="6" height="28" fill="#f6e7c4" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M${bodyRight - 2} 8 L${L - 2} 22 L${bodyRight - 2} 36 Z" fill="#f6dfb8" ${O} stroke-width="3"/>` +
      `<path d="M${L - 14} 16.5 L${L - 2} 22 L${L - 14} 27.5 Z" fill="${INK}"/>` +
      `<circle cx="36" cy="18" r="2.3" fill="${INK}"/><circle cx="48" cy="18" r="2.3" fill="${INK}"/>` +
      `<circle cx="35.2" cy="17.2" r=".75" fill="#fff"/><circle cx="47.2" cy="17.2" r=".75" fill="#fff"/>` +
      `<path d="M37 25 Q42 29.5 47 25" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
      `<circle cx="31" cy="23" r="2.1" fill="#ffb4cc"/><circle cx="53" cy="23" r="2.1" fill="#ffb4cc"/>`,
    "0 0 220 44",
    "xMinYMid meet",
  );
}

/** A fir tree `v` of `n` tall, standing on the bottom edge. The topper is the same size on every tree. */
export function firSvg(v: number, n: number): string {
  const H = lerp(v, n, 78, 184);
  const top = 196 - H;
  const w = 22 + H * 0.15;
  const tier = (y0: number, y1: number, half: number, fill: string): string =>
    `<path d="M40 ${y0.toFixed(1)} L${(40 + half).toFixed(1)} ${y1.toFixed(1)} H${(40 - half).toFixed(1)} Z" fill="${fill}" ${O} stroke-width="3"/>`;
  const h = H - 18;
  const faceY = top + h * 0.58;
  const cap = top + 7;
  return svg(
    `<rect x="34" y="174" width="12" height="22" rx="4" fill="#c4844a" ${O} stroke-width="3"/>` +
      tier(top + h * 0.46, 180, w, "#349e5c") +
      tier(top + h * 0.2, top + h * 0.72, w * 0.78, "#3fae6a") +
      tier(top + 12, top + h * 0.46, w * 0.56, "#62c97e") +
      `<ellipse cx="40" cy="${(top + 20).toFixed(1)}" rx="7" ry="3" fill="#fff" opacity=".4"/>` +
      `<circle cx="34.5" cy="${faceY.toFixed(1)}" r="2.2" fill="${INK}"/>` +
      `<circle cx="45.5" cy="${faceY.toFixed(1)}" r="2.2" fill="${INK}"/>` +
      `<circle cx="33.8" cy="${(faceY - 0.8).toFixed(1)}" r=".7" fill="#fff"/>` +
      `<circle cx="44.8" cy="${(faceY - 0.8).toFixed(1)}" r=".7" fill="#fff"/>` +
      `<path d="M35.5 ${(faceY + 5).toFixed(1)} Q40 ${(faceY + 8.6).toFixed(1)} 44.5 ${(faceY + 5).toFixed(1)}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` +
      `<circle cx="30.2" cy="${(faceY + 2).toFixed(1)}" r="2" fill="#ffb4cc"/>` +
      `<circle cx="49.8" cy="${(faceY + 2).toFixed(1)}" r="2" fill="#ffb4cc"/>` +
      `<circle cx="40" cy="${cap.toFixed(1)}" r="7.5" fill="#ffc94a" ${O} stroke-width="2.5"/>` +
      `<circle cx="37.4" cy="${(cap - 1.6).toFixed(1)}" r="2.2" fill="#fff" opacity=".85"/>`,
    "0 0 80 200",
    "xMidYMax meet",
  );
}

/** A book `v` of `n` thick, standing up (spine to us). Marks stay inside the cover so thickness still compares. */
export function bookSvg(v: number, n: number, color = "#e8463a"): string {
  const W = lerp(v, n, 16, 72);
  const x = 45 - W / 2;
  const right = x + W;
  const ribbon = Math.min(6, Math.max(3, W * 0.22));
  const rx = x + (W - ribbon) / 2;
  return svg(
    `<rect x="${x.toFixed(1)}" y="18" width="${W.toFixed(1)}" height="104" rx="7" fill="${color}" ${O} stroke-width="3"/>` +
      `<rect x="${(x + 2).toFixed(1)}" y="22" width="${Math.max(2, W * 0.28).toFixed(1)}" height="96" rx="3" fill="#fff" opacity=".24"/>` +
      `<path d="M${(x + 2).toFixed(1)} 36 H${(right - 2).toFixed(1)} M${(x + 2).toFixed(1)} 108 H${(right - 2).toFixed(1)}" stroke="#ffd54a" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="${rx.toFixed(1)}" y="12" width="${ribbon.toFixed(1)}" height="26" rx="2" fill="#f58fb4" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M${(x + 4).toFixed(1)} 22 H${(right - 4).toFixed(1)}" stroke="#fff" stroke-width="3" opacity=".4" stroke-linecap="round"/>`,
    "0 0 90 130",
    "xMidYMax meet",
  );
}

/** A chunky toy block of a shape. */
export function blockSvg(shape: Shape, color = SHAPE_COLOR[shape]): string {
  return svg(
    `<path d="${shapePath(shape, 50, 52, 42)}" fill="${color}" ${O}/>` +
      `<path d="${shapePath(shape, 46, 46, 16)}" fill="#fff" opacity=".32"/>` +
      shine(50, 52, 42),
  );
}

/** The hole in the sorter box. */
export function holeSvg(shape: Shape): string {
  return svg(`<path d="${shapePath(shape, 50, 52, 44)}" fill="#3b2e25" opacity=".82"/><path d="${shapePath(shape, 50, 52, 44)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>`);
}

/** Small outline of a shape (labels). */
export function shapeIcon(shape: Shape): string {
  return svg(`<path d="${shapePath(shape, 50, 50, 40)}" fill="${SHAPE_COLOR[shape]}" ${O}/>${shine(50, 50, 40)}`);
}

export const THINGS: Record<Exclude<ThingId, "ball" | "cube">, { name: string; art: string }> = {
  coin: {
    name: "Монетка",
    art: svg(`<circle cx="50" cy="50" r="38" fill="#ffd54a" ${O}/><circle cx="50" cy="50" r="26" fill="none" stroke="#e0a91a" stroke-width="5"/><path d="M44 36 h14 M50 36 V66 M42 66 h16" stroke="#b07a10" stroke-width="6" stroke-linecap="round"/>`),
  },
  clock: {
    name: "Часы",
    art: svg(`<circle cx="50" cy="52" r="38" fill="#fff" ${O}/><path d="M50 52 V28 M50 52 L66 60" ${O}/><circle cx="50" cy="52" r="4" fill="${INK}"/><path d="M26 16 L16 26 M74 16 L84 26" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`),
  },
  present: {
    name: "Подарок",
    art: svg(`<rect x="16" y="26" width="68" height="62" rx="6" fill="#9b6cd8" ${O}/><path d="M50 26 V88 M16 50 H84" stroke="#ffd54a" stroke-width="9"/><path d="M50 26 C38 8 24 16 34 26 M50 26 C62 8 76 16 66 26" fill="none" ${O}/>`),
  },
  window: {
    name: "Окошко",
    art: svg(`<rect x="14" y="14" width="72" height="72" rx="6" fill="#9fd3ea" ${O}/><path d="M50 14 V86 M14 50 H86" stroke="${INK}" stroke-width="5"/><path d="M22 22 L40 22" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  },
  pizza: {
    name: "Кусочек пиццы",
    art: svg(`<path d="M50 90 L14 18 C36 8 64 8 86 18 Z" fill="#ffd27a" ${O}/><path d="M14 18 C36 8 64 8 86 18 L82 26 C62 18 38 18 18 26 Z" fill="#d9944a" ${O}/><circle cx="40" cy="38" r="7" fill="#e8463a"/><circle cx="60" cy="42" r="7" fill="#e8463a"/><circle cx="50" cy="62" r="6" fill="#e8463a"/>`),
  },
  flag: {
    name: "Флажок",
    art: svg(`<path d="M22 10 V92" ${O} stroke-width="6"/><path d="M24 14 L84 34 L24 54 Z" fill="#3a8fd4" ${O}/>`),
  },
  sign: {
    name: "Дорожный знак",
    art: svg(`<path d="M50 70 V96" ${O} stroke-width="7"/><path d="M50 8 L90 72 H10 Z" fill="#fff" stroke="#e8463a" stroke-width="9" stroke-linejoin="round"/><path d="M38 58 L50 34 L62 58" fill="none" ${O}/>`),
  },
};

/** A plate under each family member. */
export const PLATE = svg(
  `<ellipse cx="100" cy="30" rx="94" ry="16" fill="#f3c39a" ${O}/>` +
    `<ellipse cx="100" cy="24" rx="86" ry="14" fill="#fffdf8" ${O} stroke-width="3"/>` +
    `<ellipse cx="100" cy="23" rx="56" ry="8" fill="#ffe8c8"/>` +
    `<ellipse cx="72" cy="18" rx="14" ry="3.5" fill="#fff" opacity=".8"/>`,
  "0 0 200 48",
);

/** The kitchen table the family sits at (stretches to the scene width). */
export const TABLE = `<svg viewBox="0 0 400 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="400" height="24" rx="8" fill="#f0b56e" stroke="${INK}" stroke-width="4"/><rect x="8" y="22" width="384" height="76" fill="#d39255" stroke="${INK}" stroke-width="4"/><path d="M14 8 H386" stroke="#fff3d2" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M16 42 H384" stroke="#b8743c" stroke-width="3" stroke-linecap="round"/><path d="M16 58 H384" stroke="#e2aa72" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>`;

/** Pyramid pole on a base. */
export const POLE = svg(
  `<rect x="92" y="16" width="16" height="252" rx="8" fill="#e2b56a" ${O}/>` +
    `<rect x="96" y="20" width="5" height="236" rx="2.5" fill="#fff" opacity=".4"/>` +
    `<path d="M26 266 H174 L162 298 H38 Z" fill="#f27aa0" ${O}/>` +
    `<ellipse cx="100" cy="276" rx="36" ry="8" fill="#fff" opacity=".35"/>`,
  "0 0 200 300",
);

export const RING_COLORS = ["#9b6cd8", "#3a8fd4", "#5fbf4e", "#ffc94a", "#ff8a3d", "#e8463a"];

// v29: the things (not the geometric figures) are painted pictures.
for (const [id, pic] of Object.entries({ coin: "coin", clock: "clock", present: "giftbox", window: "window", pizza: "pizza", flag: "pennant", sign: "sign" })) {
  if (hasArt(pic)) THINGS[id as keyof typeof THINGS].art = artImg(pic);
}
