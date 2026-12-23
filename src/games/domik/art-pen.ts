/**
 * «Домик Рыжика»: the shared drawing pen for the room pictures. Scenes are
 * 1600 × 1000 world units; each prop has its own small viewBox. Thick brown
 * outline and flat colours, like the rest of the app. Only the lazy room
 * modules import this, so it loads with the first room, not with the entry.
 */
export const INK = "#3b2e25";
export const O = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
export const o3 = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

export const svg = (w: number, h: number, body: string): string =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${body}</svg>`;

// Small shapes share a pen, not a bitmap; all coordinates are local to the prop.
export const path = (d: string, fill: string): string => `<path d="${d}" fill="${fill}" ${o3}/>`;
export const line = (d: string, colour: string, width = 4): string => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const oval = (x: number, y: number, rx: number, ry: number, fill: string): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
export const plank = (x: number, y: number, w: number, h: number, fill: string): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${fill}" ${o3}/>`;
export const honey = "#efbb77", coral = "#e28a75", teal = "#72b6ab", cream = "#fff0c6";
export const at = (x: number, y: number, scale: number, body: string): string => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
export const cloudBank = (x: number, y: number): string => at(x, y, 1,
  `<path d="M0 34q-11 -24 20 -29q12 -40 50 -21q30 -51 76 -17q16 9 19 32q50 -9 57 31q-88 18 -222 4Z" fill="#fff7e9"/><path d="M8 34q105 8 204 -8q-16 20 -103 18T8 34Z" fill="#dee9e3"/>`);
export const moon = (x: number, y: number): string => at(x, y, 1, `<path d="M0 -52 A52 52 0 1 0 48 26 A54 54 0 0 1 0 -52Z" fill="#ffedb0"/>`);

/** The picture book: shared by the house («storybook») and the nursery («picturebook»). */
export function bookArt(n: number): string {
  const pictures = [path('M70 63l16 -26 15 26Z', teal), oval(84, 49, 12, 12, coral) + line('M85 38l6 -9', '#709c66'), at(84, 51, .29, moon(0, 0))];
  return svg(140, 100, path('M8 26Q38 15 68 31Q99 14 130 24V78Q96 71 68 89Q38 75 8 81Z', coral) +
    path('M14 19Q37 12 68 26Q99 10 125 17V71Q97 65 68 81Q38 65 14 73Z', cream) +
    line('M68 27v49 M24 35q13 -2 27 3 M24 47l26 4 M24 60l16 2', '#bb946c', 3) + pictures[n % 3]);
}
