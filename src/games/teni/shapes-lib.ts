/**
 * Extra flat pictures for «Тени» (viewBox 0 0 100 100), in the same style as
 * shared/objects.ts: bold outline, soft colours. What matters for the game
 * is the outline — the shadow is the same picture painted black — so every
 * picture has its own clear silhouette, and the «twins» differ in one
 * outline detail (a tail, an ear, a candle, the teeth of a key).
 */
export const O = `stroke="#3b2e25" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
export const f = (c: string): string => `fill="${c}" ${O}`;
export const svg = (body: string): string => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
/** A thick coloured line with the outline around it (tails, trunks, sticks). */
export const rope = (d: string, c: string, w = 7): string =>
  `<path d="${d}" fill="none" stroke="#3b2e25" stroke-width="${w + 4}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const eye = (x: number, y: number, r = 2.6): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#3b2e25"/>`;


export type ShapeGroup = "animals" | "toys" | "food" | "transport" | "home" | "nature";
export type Shape = { name: string; group: ShapeGroup; svg: string };

export function cat(tail: "up" | "down"): string {
  const t = tail === "up" ? "M68 84 C86 82 92 62 84 48" : "M68 86 C80 92 92 90 95 80";
  return svg(
    rope(t, "#f39a3d") +
      `<path d="M32 90 C26 72 30 54 42 48 L58 48 C70 54 74 72 68 90 Z" ${f("#f39a3d")}/>` +
      `<path d="M36 28 L35 8 L48 19 Z" ${f("#f39a3d")}/><path d="M64 28 L65 8 L52 19 Z" ${f("#f39a3d")}/>` +
      `<circle cx="50" cy="32" r="16" ${f("#f39a3d")}/>` +
      eye(44, 30) + eye(56, 30) +
      `<path d="M47 37 L50 39 L53 37" fill="none" ${O}/>` +
      `<path d="M42 90 L42 76 M58 90 L58 76" fill="none" ${O}/>`,
  );
}

export function rabbit(ear: "up" | "down"): string {
  const right =
    ear === "up"
      ? `<ellipse cx="58" cy="18" rx="6" ry="16" ${f("#e9e4f2")}/>`
      : `<path d="M56 34 C58 22 70 14 84 18 C82 26 70 32 60 38 Z" ${f("#e9e4f2")}/>`;
  return svg(
    `<ellipse cx="42" cy="18" rx="6" ry="16" ${f("#e9e4f2")}/>` +
      right +
      `<ellipse cx="50" cy="72" rx="22" ry="20" ${f("#e9e4f2")}/>` +
      `<circle cx="73" cy="80" r="6" ${f("#fff")}/>` +
      `<circle cx="50" cy="44" r="15" ${f("#e9e4f2")}/>` +
      eye(45, 42) + eye(55, 42) +
      `<ellipse cx="50" cy="49" rx="3" ry="2" fill="#f27aa0"/>`,
  );
}

export function bird(crest: boolean): string {
  return svg(
    (crest ? `<path d="M50 30 L46 12 L54 24 L58 10 L60 26 L68 16 L64 32 Z" ${f("#e8463a")}/>` : "") +
      `<path d="M22 58 L6 46 L10 66 Z" ${f("#4aa3df")}/>` +
      `<path d="M20 58 C20 40 36 30 54 32 C72 34 80 48 78 62 C76 78 60 86 44 84 C30 82 20 72 20 58 Z" ${f("#4aa3df")}/>` +
      `<path d="M76 46 L94 50 L76 56 Z" ${f("#ffc94a")}/>` +
      `<path d="M34 58 C42 70 56 70 60 60" ${f("#7cc4ef")}/>` +
      eye(66, 45) +
      `<path d="M42 84 L40 94 M54 84 L56 94" fill="none" ${O}/>`,
  );
}

export function iceCream(scoops: 1 | 2): string {
  const top =
    scoops === 1
      ? `<circle cx="50" cy="38" r="20" ${f("#f7b3c8")}/>`
      : `<circle cx="50" cy="42" r="19" ${f("#f7b3c8")}/><circle cx="50" cy="18" r="15" ${f("#fff2c2")}/>`;
  return svg(top + `<path d="M30 46 L50 94 L70 46 Z" ${f("#e8b36b")}/>` + `<path d="M38 56 L62 56 M42 68 L58 68" fill="none" ${O}/>`);
}

export function cake(candles: 1 | 3): string {
  const xs = candles === 1 ? [50] : [32, 50, 68];
  let c = "";
  for (const x of xs) {
    c += `<rect x="${x - 3.5}" y="20" width="7" height="18" rx="2" ${f("#7cc4ef")}/>`;
    c += `<path d="M${x} 6 C${x + 6} 12 ${x + 4} 18 ${x} 18 C${x - 4} 18 ${x - 6} 12 ${x} 6 Z" ${f("#ffc94a")}/>`;
  }
  return svg(
    c +
      `<rect x="14" y="38" width="72" height="50" rx="8" ${f("#f7b3c8")}/>` +
      `<path d="M14 54 C24 62 30 50 40 58 C50 66 56 50 66 58 C76 64 80 54 86 56" fill="none" ${O}/>` +
      `<path d="M8 90 L92 90" fill="none" ${O}/>`,
  );
}

export function key(teeth: "two" | "three"): string {
  const t =
    teeth === "two"
      ? `<path d="M52 50 L92 50 L92 60 L84 60 L84 70 L76 70 L76 60 L68 60 L68 70 L60 70 L60 60 L52 60 Z" ${f("#ffc94a")}/>`
      : `<path d="M52 50 L92 50 L92 74 L86 74 L86 60 L80 60 L80 70 L74 70 L74 60 L68 60 L68 78 L62 78 L62 60 L52 60 Z" ${f("#ffc94a")}/>`;
  return svg(t + `<circle cx="32" cy="55" r="20" ${f("#ffc94a")}/>` + `<circle cx="28" cy="55" r="7" fill="#fff" ${O}/>`);
}

export function fir(tiers: 2 | 3): string {
  const body =
    tiers === 3
      ? `<path d="M50 6 L70 32 L60 32 L78 56 L66 56 L86 82 L14 82 L34 56 L22 56 L40 32 L30 32 Z" ${f("#4f9e5a")}/>`
      : `<path d="M50 8 L74 44 L62 44 L86 82 L14 82 L38 44 L26 44 Z" ${f("#4f9e5a")}/>`;
  return svg(`<rect x="43" y="80" width="14" height="14" rx="2" ${f("#a8743f")}/>` + body);
}

export function crown(teeth: 3 | 5): string {
  const d =
    teeth === 3
      ? "M14 82 L14 34 L32 56 L50 20 L68 56 L86 34 L86 82 Z"
      : "M10 82 L10 36 L22 56 L34 24 L42 48 L50 16 L58 48 L66 24 L78 56 L90 36 L90 82 Z";
  return svg(
    `<path d="${d}" ${f("#ffc94a")}/>` +
      `<path d="M14 70 L86 70" fill="none" ${O}/>` +
      `<circle cx="32" cy="76" r="4" fill="#e8463a"/><circle cx="50" cy="76" r="4" fill="#4aa3df"/><circle cx="68" cy="76" r="4" fill="#7cc46a"/>`,
  );
}
