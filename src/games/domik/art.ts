/**
 * «Домик Рыжика»: the carried things and the particles the stage needs on every
 * screen. Self-contained (its own tiny pen) so the entry chunk exports only the
 * game itself; the rooms draw with the shared pen in art-pen.ts.
 */
const INK = "#3b2e25";
const o3 = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (w: number, h: number, body: string): string =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${body}</svg>`;

// ---------- Small things that can be carried (food and toys) ----------

export const CONE = svg(
  100,
  100,
  `<path d="M50 10 C 76 18 82 56 50 92 C 18 56 24 18 50 10 Z" fill="#9b6a3c" ${o3}/>` +
    `<path d="M30 36 L 70 36 M 26 52 L 74 52 M 32 68 L 68 68 M50 14 V88" stroke="#6b4423" stroke-width="3.5"/>`,
);

export const BERRIES = svg(
  100,
  100,
  `<path d="M50 20 C 40 10 30 12 26 20" fill="none" stroke="#3f8f2c" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="36" cy="52" r="16" fill="#5b5bd6" ${o3}/><circle cx="64" cy="52" r="16" fill="#5b5bd6" ${o3}/><circle cx="50" cy="76" r="16" fill="#5b5bd6" ${o3}/>` +
    `<circle cx="32" cy="46" r="4" fill="#fff" opacity=".7"/><circle cx="60" cy="46" r="4" fill="#fff" opacity=".7"/>`,
);

export const FISH_JUMP = svg(
  120,
  80,
  `<path d="M84 40 L 116 18 L 112 64 Z" fill="#f5a623" ${o3}/><path d="M6 40 C 24 10 66 8 88 40 C 66 72 24 70 6 40 Z" fill="#ffb347" ${o3}/><circle cx="28" cy="36" r="5" fill="${INK}"/>`,
);

// ---------- Particles ----------

export const FX: Record<string, string> = {
  note: svg(40, 50, `<path d="M14 40 V8 L 34 4 V32" fill="none" stroke="#9b6cd8" stroke-width="5" stroke-linecap="round"/><ellipse cx="10" cy="40" rx="9" ry="7" fill="#9b6cd8"/><ellipse cx="30" cy="34" rx="9" ry="7" fill="#9b6cd8"/>`),
  heart: svg(40, 40, `<path d="M20 36 C 4 24 0 14 6 8 C 12 2 20 6 20 12 C 20 6 28 2 34 8 C 40 14 36 24 20 36 Z" fill="#f27aa0" stroke="${INK}" stroke-width="2.5"/>`),
  star: svg(40, 40, `<path d="M20 2 L 25 15 L 38 15 L 27 23 L 31 37 L 20 29 L 9 37 L 13 23 L 2 15 L 15 15 Z" fill="#ffc94a" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`),
  drop: svg(30, 40, `<path d="M15 2 C 22 14 28 20 28 27 C 28 34 22 38 15 38 C 8 38 2 34 2 27 C 2 20 8 14 15 2 Z" fill="#5ab4ec"/>`),
  zzz: svg(40, 40, `<text x="6" y="32" font-family="Comfortaa, sans-serif" font-weight="700" font-size="30" fill="#6db3d4" stroke="#fff" stroke-width="1">z</text>`),
  leaf: svg(40, 40, `<path d="M6 34 C 2 16 16 4 36 4 C 36 24 24 38 6 34 Z" fill="#f5a623" stroke="${INK}" stroke-width="2.5"/>`),
  bubble: svg(40, 40, `<circle cx="20" cy="20" r="15" fill="#e3f5ff" fill-opacity=".6" stroke="#6db3d4" stroke-width="3"/><circle cx="14" cy="14" r="4" fill="#fff"/>`),
  spark: svg(30, 30, `<circle cx="15" cy="15" r="7" fill="#fff59a"/><circle cx="15" cy="15" r="13" fill="#fff59a" opacity=".35"/>`),
};
