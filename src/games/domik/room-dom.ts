/** «Дома тепло»: the room's background and prop pictures, loaded on demand. */
import type { PropState, RoomArt } from "./meta";
import { O, o3, svg, line, oval, plank, path, at, honey, coral, teal, cream, INK, bookArt } from "./art-pen";
import { pic } from "./pics";

function roomBack(night: boolean): string {
  return svg(
    1600,
    1000,
    `<rect width="1600" height="740" fill="${night ? "#aa8d91" : "#ffe7c4"}"/>` +
      `<defs><pattern id="dm-wall" width="94" height="98" patternUnits="userSpaceOnUse"><path d="M47 26q15 12 0 25q-14 -13 0 -25Zm-5 29q-15 1 -15 -12q12 0 15 12Z" fill="#ca8b65" opacity=".24"/></pattern></defs><rect width="1600" height="700" fill="url(#dm-wall)"/>` +
      plank(505, 485, 320, 19, '#c38d64') +
      [coral, teal, honey].map((c,i) => plank(726+i*24, 434-i*6, 23, 51+i*6, c) + line(`M${731+i*24} 475h12`, cream, 3)).join('') +
      `<rect y="700" width="1600" height="40" fill="#e7b882" ${o3}/>` +
      `<rect y="740" width="1600" height="260" fill="#d39a5e"/>` +
      [0, 1, 2, 3].map((i) => `<path d="M0 ${790 + i * 60} H1600" stroke="#b97e45" stroke-width="4"/>`).join("") +
      [0,1,2,3].map(i => line(`M${165+i%2*255} ${790+i*60}v60m560 -60v60m560 -60v60`, "#b97e45")).join("") +
      `<ellipse cx="760" cy="880" rx="420" ry="90" fill="#f27aa0" ${O}/>` +
      `<ellipse cx="760" cy="880" rx="330" ry="62" fill="none" stroke="#fff3f7" stroke-width="10" stroke-dasharray="26 18"/>`,
  );
}

function windowArt(open: boolean, night: boolean): string {
  const sk = night
    ? `<rect x="22" y="22" width="256" height="236" fill="#1d2a5a"/><circle cx="200" cy="80" r="30" fill="#fff3b0"/><circle cx="214" cy="70" r="28" fill="#1d2a5a"/><circle cx="70" cy="60" r="4" fill="#fff"/><circle cx="120" cy="120" r="3" fill="#fff"/><circle cx="60" cy="170" r="3" fill="#fff"/>`
    : `<rect x="22" y="22" width="256" height="236" fill="#aee0ff"/><circle cx="210" cy="80" r="32" fill="#ffd54a"/><path d="M50 160 q20 -30 50 -10 q20 -20 46 0 q24 4 10 24 h-100 q-20 0 -6 -14z" fill="#fff"/><path d="M22 220 Q 120 180 278 214 V258 H22 Z" fill="#7cc46a"/>`;
  const curtain = (left: boolean): string =>
    open
      ? left
        ? `<path d="M0 0 H70 C 60 80 50 160 70 290 H0 Z" fill="#6db3d4" ${O}/>`
        : `<path d="M300 0 H230 C 240 80 250 160 230 290 H300 Z" fill="#6db3d4" ${O}/>`
      : left
        ? `<path d="M0 0 H152 C 146 100 146 200 152 290 H0 Z" fill="#6db3d4" ${O}/>`
        : `<path d="M300 0 H148 C 154 100 154 200 148 290 H300 Z" fill="#6db3d4" ${O}/>`;
  return svg(
    300,
    300,
    `<rect x="12" y="12" width="276" height="256" rx="10" fill="#fffcf7" ${O}/>` +
      sk +
      `<path d="M150 22 V258 M22 140 H278" stroke="#fffcf7" stroke-width="12"/>` +
      `<rect x="12" y="12" width="276" height="256" rx="10" fill="none" ${O}/>` +
      `<rect x="0" y="262" width="300" height="24" rx="8" fill="#e7b882" ${O}/>` +
      (night && open ? plank(78, 197, 32, 26, "#596179") + oval(89, 211, 5, 7, "#ffe191") + oval(101, 211, 4, 7, "#ffe191") : "") +
      curtain(true) +
      curtain(false) +
      `<path d="M8 4 H292" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`,
  );
}

function lampArt(on: boolean): string {
  return svg(
    140,
    380,
    (on ? `<ellipse cx="70" cy="80" rx="70" ry="60" fill="#fff3b0" opacity=".7"/>` : "") +
      `<path d="M70 120 V350" stroke="${INK}" stroke-width="9"/>` +
      `<ellipse cx="70" cy="356" rx="46" ry="14" fill="#9b6a3c" ${O}/>` +
      `<path d="M28 120 L 46 34 H 94 L 112 120 Z" fill="${on ? "#ffd54a" : "#f5a623"}" ${O}/>` +
      line("M54 47l-12 57 M86 46l10 58", "#ffe29a", 5) +
      `<path d="M70 120 v40" stroke="${INK}" stroke-width="3"/><circle cx="70" cy="164" r="6" fill="#f27aa0" ${o3}/>`,
  );
}

function clockArt(): string {
  return svg(
    170,
    200,
    `<path d="M20 70 L 85 10 L 150 70 Z" fill="#e8463a" ${O}/>` +
      `<rect x="25" y="66" width="120" height="120" rx="20" fill="#9b6a3c" ${O}/>` +
      `<circle cx="85" cy="122" r="44" fill="#fffcf7" ${O}/>` +
      [0, 1, 2, 3].map((i) => `<circle cx="${85 + Math.cos((i * Math.PI) / 2) * 34}" cy="${122 + Math.sin((i * Math.PI) / 2) * 34}" r="4" fill="${INK}"/>`).join("") +
      `<g class="dm-hands" style="transform-origin:85px 122px"><path d="M85 122 V92" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M85 122 H108" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>` +
      `<circle cx="85" cy="122" r="6" fill="#e8463a"/>`,
  );
}

function radioArt(): string {
  return svg(
    240,
    250,
    `<rect x="20" y="150" width="200" height="20" rx="8" fill="#e7b882" ${O}/><path d="M40 170 V245 M200 170 V245" ${O}/>` +
      `<path d="M120 46 L 170 8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="172" cy="8" r="6" fill="#e8463a" ${o3}/>` +
      `<rect x="36" y="44" width="168" height="108" rx="24" fill="#3fae6a" ${O}/>` +
      `<circle cx="86" cy="98" r="34" fill="#fff4e0" ${O}/>` +
      [0, 1, 2].map((i) => `<path d="M62 ${84 + i * 14} H110" stroke="#c9a87a" stroke-width="5" stroke-linecap="round"/>`).join("") +
      `<rect x="138" y="70" width="48" height="26" rx="6" fill="#fff4e0" ${o3}/><path d="M150 76 v14" stroke="#e8463a" stroke-width="4"/>` +
      `<circle cx="150" cy="122" r="10" fill="#ffc94a" ${o3}/><circle cx="178" cy="122" r="10" fill="#ffc94a" ${o3}/>`,
  );
}

function bedArt(): string {
  return svg(
    440,
    280,
    `<rect x="20" y="20" width="70" height="240" rx="16" fill="#9b6a3c" ${O}/>` +
      `<rect x="370" y="110" width="56" height="150" rx="14" fill="#9b6a3c" ${O}/>` +
      `<rect x="40" y="170" width="370" height="70" rx="12" fill="#c08a52" ${O}/>` +
      `<rect x="56" y="140" width="350" height="44" rx="18" fill="#fffcf7" ${O}/>` +
      `<path d="M70 150 C 70 110 160 100 170 140 C 160 160 80 168 70 150 Z" fill="#fffcf7" ${O}/>` +
      `<circle cx="55" cy="55" r="16" fill="#ffc94a" ${o3}/>`,
  );
}

function blanketArt(): string {
  return svg(
    440,
    160,
    `<path d="M150 20 C 240 6 340 6 420 24 L 420 120 C 330 136 240 136 150 120 Z" fill="#6db3d4" ${O}/>` +
      [0, 1, 2].map((i) => `<path d="M${190 + i * 70} 26 V124" stroke="#fffcf7" stroke-width="10" opacity=".8"/>`).join("") +
      `<path d="M150 20 C 240 6 340 6 420 24 L 420 120 C 330 136 240 136 150 120 Z" fill="none" ${O}/>`,
  );
}

function toyboxArt(open: boolean): string {
  return svg(
    240,
    210,
    `<rect x="20" y="80" width="200" height="120" rx="14" fill="#ffc94a" ${O}/>` +
      `<path d="M60 120 h40 M140 120 h40 M60 160 h120" stroke="#e8a521" stroke-width="8" stroke-linecap="round"/>` +
      `<circle cx="120" cy="140" r="16" fill="#e8463a" ${o3}/>` +
      (open
        ? `<path d="M22 82 L 40 10 L 236 30 L 218 84 Z" fill="#f5a623" ${O}/>`
        : `<rect x="12" y="62" width="216" height="30" rx="12" fill="#f5a623" ${O}/>`),
  );
}

function plantArt(stage: number): string {
  const head = [
    `<circle cx="80" cy="70" r="12" fill="#7cc46a" ${o3}/>`,
    `<circle cx="80" cy="64" r="18" fill="#f58fb4" ${o3}/><circle cx="80" cy="64" r="8" fill="#ffc94a"/>`,
    [0, 1, 2, 3, 4].map((i) => `<circle cx="${80 + Math.cos((i * 2 * Math.PI) / 5) * 22}" cy="${56 + Math.sin((i * 2 * Math.PI) / 5) * 22}" r="16" fill="#f58fb4" ${o3}/>`).join("") + `<circle cx="80" cy="56" r="13" fill="#ffc94a" ${o3}/>`,
    [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${80 + Math.cos((i * Math.PI) / 3) * 30}" cy="${48 + Math.sin((i * Math.PI) / 3) * 30}" r="20" fill="#e8463a" ${o3}/>`).join("") + `<circle cx="80" cy="48" r="17" fill="#ffc94a" ${o3}/>`,
  ][stage % 4]!;
  return svg(
    160,
    240,
    `<path d="M80 200 V${stage === 0 ? 80 : 60}" stroke="#3f8f2c" stroke-width="8" stroke-linecap="round"/>` +
      `<path d="M80 150 C 50 130 30 140 26 156 C 46 166 66 162 80 150 Z" fill="#6fbf4a" ${o3}/><path d="M80 130 C 110 110 130 118 134 134 C 114 144 94 140 80 130 Z" fill="#6fbf4a" ${o3}/>` +
      head +
      `<path d="M36 190 H124 L 112 236 H48 Z" fill="#d9774a" ${O}/><rect x="28" y="180" width="104" height="18" rx="6" fill="#e8925a" ${O}/>`,
  );
}

function frameArt(): string {
  return svg(
    250,
    180,
    `<rect x="6" y="6" width="238" height="168" rx="12" fill="#c08a52" ${O}/>` +
      plank(21, 21, 208, 138, "#abd9d8") + oval(168, 60, 20, 20, honey) +
      path("M23 113q52 -53 106 -14t97 -10v68H23Z", teal) +
      path("M23 141q70 -45 122 -20t81 -11v47H23Z", "#8ba579") +
      `<rect x="22" y="22" width="206" height="136" fill="none" stroke="${INK}" stroke-width="3"/>`,
  );
}

function chimesArt(): string {
  return svg(140, 140, line('M13 38L70 8l57 30 M30 41v36 M69 41v53 M109 41v24', INK, 3) + plank(12, 35, 116, 10, honey) +
    [teal, coral, honey].map((c, i) => at(30 + i * 39, [72, 88, 61][i]!, 1,
      oval(0, 35, 6, 7, INK) + path('M-17 31Q-11 24 -10 10Q-9 -4 0 -4Q11 -4 11 12Q11 23 18 31Z', c) + line('M-4 5l-2 9', cream, 3))).join(''));
}

const painted = (s: PropState, id: string): string | null => {
  switch (id) {
    case "window": return pic(s.on ? (s.night ? "window-night" : "window-day") : "window");
    case "lamp": return pic(s.on ? "lamp-on" : "lamp-off");
    case "toybox": return pic(s.on ? "toybox-open" : "toybox");
    case "plant": return pic(s.n % 4 === 0 ? "seedling-pot" : "plant");
    default: return null;
  }
};

export const ROOM: RoomArt = {
  back: roomBack,
  props: {
    storybook: { x: 518, y: 385, w: 182, h: 103, art: (s) => pic("storybook") ?? bookArt(s.n) },
    bells: { x: 1240, y: 66, w: 230, h: 230, art: () => pic("bells", { pos: "top" }) ?? chimesArt() },
    window: { x: 140, y: 150, w: 300, h: 300, art: (s) => painted(s, "window") ?? windowArt(s.on, s.night) },
    frame: { x: 560, y: 170, w: 250, h: 180, art: () => pic("frame") ?? frameArt() },
    clock: { x: 880, y: 140, w: 170, h: 200, art: () => pic("clock", { pos: "top" }) ?? clockArt() },
    lamp: { x: 1060, y: 360, w: 140, h: 380, art: (s) => painted(s, "lamp") ?? lampArt(s.on) },
    bed: { x: 1150, y: 500, w: 440, h: 280, art: () => pic("bed") ?? bedArt() },
    blanket: { x: 1150, y: 640, w: 440, h: 160, z: 900, art: () => pic("blanket") ?? blanketArt() },
    radio: { x: 470, y: 500, w: 240, h: 250, art: () => pic("radio") ?? radioArt() },
    toybox: { x: 760, y: 600, w: 240, h: 210, art: (s) => painted(s, "toybox") ?? toyboxArt(s.on) },
    plant: { x: 30, y: 540, w: 160, h: 240, art: (s) => painted(s, "plant") ?? plantArt(s.n) },
  },
};
