/**
 * Shared pens for the dot pictures: every world module draws its levels with
 * these helpers, so the heavy per-world payloads stay in their own lazy chunks.
 * `curve`/`Pt` are repeated from logic.ts on purpose: importing them from there
 * would make the entry chunk export them and lose its «tochki» name.
 */
export type Pt = { x: number; y: number };

/** Closed outline sampled into n dots. */
export function curve(n: number, fn: (t: number) => Pt): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const p = fn(i / n);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  });
}

export const INK = "#3b2e25";
export const eye = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r="5.5" fill="${INK}"/><circle cx="${x + 1.6}" cy="${y - 1.6}" r="1.8" fill="#fff"/>`;
export const P = (...xy: number[]): Pt[] => xy.reduce<Pt[]>((a, v, i) => (i % 2 ? (a[a.length - 1]!.y = v, a) : [...a, { x: v, y: 0 }]), []);

export const star = curve(10, (t) => {
  const a = -Math.PI / 2 + t * Math.PI * 2;
  const r = Math.round(t * 10) % 2 ? 34 : 80;
  return { x: 100 + r * Math.cos(a), y: 108 + r * Math.sin(a) };
});

export const heart = P(100, 62, 118, 40, 144, 34, 166, 48, 174, 74, 166, 102, 146, 128, 122, 152, 100, 172, 78, 152, 54, 128, 34, 102, 26, 74, 34, 48, 56, 34, 82, 40);

export const ring = (n: number, cx: number, cy: number, r: (i: number) => number): Pt[] =>
  curve(n, (t) => {
    const a = -Math.PI / 2 + t * Math.PI * 2;
    const k = Math.round(t * n);
    return { x: cx + r(k) * Math.cos(a), y: cy + r(k) * Math.sin(a) };
  });

export const leaf = curve(10, (t) => {
  const a = t * Math.PI * 2;
  const s = Math.sin(a);
  return { x: 100 + 64 * Math.sign(s) * Math.abs(s) ** 1.4, y: 100 - 82 * Math.cos(a) };
});

export const balloon = [...curve(11, (t) => {
  const a = Math.PI / 2 + 0.35 + t * (Math.PI * 2 - 0.7);
  return { x: 100 + 60 * Math.cos(a), y: 80 + 60 * Math.sin(a) };
}), { x: 100, y: 156 }];

/** Spikes on a hedgehog's back: valleys and tips along an arc. */
export const spikes = Array.from({ length: 15 }, (_, k) => {
  const a = ((150 - 10 * k) * Math.PI) / 180;
  const r = k % 2 ? 88 : 65;
  return { x: Math.round(100 + r * Math.cos(a)), y: Math.round(150 - r * Math.sin(a)) };
});
