/**
 * Shared scenery helpers for the outdoor room backgrounds (sky, grass,
 * scattered flecks). Loaded with the first room that needs them, not with the
 * entry chunk.
 */
import { at, cream, line, oval } from "./art-pen";

/** Deterministic little scatter (stars, grass) without Math.random in art. */
export function scatter(n: number, seed: number, fn: (x: number, y: number, i: number) => string, w = 1600, h = 1000): string {
  let s = seed;
  const r = (): number => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  let out = "";
  for (let i = 0; i < n; i++) out += fn(r() * w, r() * h, i);
  return out;
}

export const starsSky = (h: number): string =>
  scatter(28, 7, (x, y, i) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${2 + (i % 3)}" fill="#fff7c9" ${i % 5 === 0 ? `class="dm-twinkle" style="animation-delay:${i * .1}s"` : ""}/>`, 1600, h);

export function sky(night: boolean, h: number): string {
  return night
    ? `<defs><linearGradient id="skyN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16214a"/><stop offset="1" stop-color="#3a4c8f"/></linearGradient></defs><rect width="1600" height="${h}" fill="url(#skyN)"/>${starsSky(h * 0.8)}`
    : `<defs><linearGradient id="skyD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8fb"/><stop offset="1" stop-color="#e3f5ff"/></linearGradient></defs><rect width="1600" height="${h}" fill="url(#skyD)"/>`;
}

export const grassTufts = (y0: number, color: string): string =>
  scatter(26, 3, (x, y) => `<path d="M${x.toFixed(0)} ${(y0 + y * 0.18).toFixed(0)} l6 -18 l6 18 l6 -14 l6 14" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);

export const flecks = (night: boolean): string => scatter(18, 41, (x, y, i) => at(Math.round(x), 808 + Math.round(y), 1,
  i % 3 ? oval(0, 0, 11, 5, night ? "#667975" : "#bca990") + oval(-3, -2, 5, 2, night ? "#879695" : cream)
    : line('M0 2q-8 -16 -16 -13 M0 2q6 -20 15 -22', night ? '#526f66' : '#639a58')), 1600, 184);
