/** Shared drawing helpers for «Профессии» art. Scenes use a 1000 × 800 box, tools 100 × 100. */
export const INK = "#3b2e25";
export const O = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
export const o = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
export const svg = (body: string, vb = "0 0 100 100"): string => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
export const fx = (id: string, body: string, flash = false): string => `<g class="pr-fx${flash ? " pr-fx--flash" : ""}" data-fx="${id}">${body}</g>`;
export const zone = (id: string, shape: string): string => shape.replace("<", `<`).replace(/^<(\w+)/, `<$1 class="pr-zone" data-zone="${id}"`);
export const heart = (x: number, y: number, s = 1): string =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 10 C -26 -8 -14 -30 0 -16 C 14 -30 26 -8 0 10 Z" fill="#ef5b6b" stroke="${INK}" stroke-width="3"/>`;
export const sparkle = (x: number, y: number, s = 1, c = "#ffd54a"): string =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="${c}"/>`;
