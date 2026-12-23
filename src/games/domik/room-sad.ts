/** «Сад просыпается»: the garden's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { O, o3, svg, line, oval, plank, path, at, honey, coral, teal, cream, INK } from "./art-pen";
import { sky, grassTufts, flecks, scatter } from "./art-scenery";
import { pic } from "./pics";

function gardenBack(night: boolean): string {
  return svg(
    1600,
    1000,
    sky(night, 1000) +
      `<path d="M0 620 Q 300 470 640 590 T 1250 560 T 1600 600 V1000 H0 Z" fill="${night ? "#2f6b4a" : "#9fd986"}"/>` +
      `<path d="M0 700 Q 400 640 800 690 T 1600 680 V1000 H0 Z" fill="${night ? "#3d7d4f" : "#7cc46a"}"/>` +
      grassTufts(720, night ? "#2f6b40" : "#5aa64a") +
      `<path d="M700 1000 C 760 880 860 800 980 700 L 1040 700 C 960 800 900 900 900 1000 Z" fill="${night ? "#a88f6f" : "#efd7a8"}"/>` +
      flecks(night) +
      scatter(13, 51, (x, y, i) => at(Math.round(x), 730 + Math.round(y), .9, line('M0 0l3 -15', '#54865c', 3) +
        [-1, 0, 1].map(j => oval(3+j*5, -16-Math.abs(j)*3, 4, 5, night ? '#a99eac' : i%2 ? '#ffded0' : '#fff2ac')).join('')), 1590, 216) +
      // fence
      [...Array(9)].map((_, i) => `<path d="M${40 + i * 70} 690 v-110 l18 -20 l18 20 v110 Z" fill="${night ? "#c9b49a" : "#fff4e0"}" ${o3}/>`).join("") +
      `<rect x="30" y="610" width="640" height="16" rx="6" fill="${night ? "#c9b49a" : "#fff4e0"}" ${o3}/><rect x="30" y="650" width="640" height="16" rx="6" fill="${night ? "#c9b49a" : "#fff4e0"}" ${o3}/>`,
  );
}

function sunArt(night: boolean): string {
  if (night)
    return svg(
      200,
      200,
      `<circle cx="100" cy="100" r="60" fill="#fff3b0" ${O}/><circle cx="128" cy="84" r="54" fill="#2a3a78"/>` +
        `<circle cx="76" cy="96" r="5" fill="${INK}"/><path d="M66 120 q12 8 24 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    );
  let rays = "";
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    rays += `<path d="M${100 + Math.cos(a) * 62} ${100 + Math.sin(a) * 62} L${100 + Math.cos(a) * 92} ${100 + Math.sin(a) * 92}" stroke="#f5a623" stroke-width="12" stroke-linecap="round"/>`;
  }
  return svg(
    200,
    200,
    `<g class="dm-rays" style="transform-origin:100px 100px">${rays}</g><circle cx="100" cy="100" r="52" fill="#ffd54a" ${O}/>` +
      `<circle cx="82" cy="94" r="6" fill="${INK}"/><circle cx="118" cy="94" r="6" fill="${INK}"/><path d="M80 116 Q 100 134 120 116" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` +
      `<circle cx="72" cy="112" r="8" fill="#f58fb4" opacity=".6"/><circle cx="128" cy="112" r="8" fill="#f58fb4" opacity=".6"/>`,
  );
}

function cloudArt(night: boolean): string {
  return svg(
    300,
    170,
    `<path d="M50 140 C 10 140 10 90 50 86 C 50 40 110 26 136 60 C 160 20 230 30 230 80 C 280 80 286 140 240 140 Z" fill="${night ? "#8e9cc8" : "#ffffff"}" ${O}/>` +
      `<circle cx="120" cy="104" r="5" fill="${INK}"/><circle cx="170" cy="104" r="5" fill="${INK}"/><path d="M134 116 q12 8 24 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  );
}

function appleTreeArt(apples: number): string {
  const spots = [
    [180, 200],
    [300, 150],
    [380, 240],
    [250, 290],
    [140, 300],
  ];
  return svg(
    520,
    640,
    `<path d="M212 640 Q 230 530 232 430 Q 195 375 150 330 L 172 312 Q 214 350 250 392 Q 285 345 320 305 L 340 322 Q 302 370 274 430 Q 276 530 304 640 Z" fill="#9b6a3c" ${O}/>` +
      `<circle cx="160" cy="250" r="110" fill="#5aac3e" ${O}/><circle cx="360" cy="240" r="120" fill="#5aac3e" ${O}/><circle cx="260" cy="160" r="130" fill="#6fbf4a" ${O}/>` +
      `<path d="M80 290 Q 260 400 460 290" fill="#5aac3e"/>` +
      line("M248 603q18 -40 9 -66t9 -68 M282 615q-8 -36 1 -52", "#795439", 6) +
      line("M160 174q10 -54 67 -78 M340 185q40 -12 60 17", "#96d777", 9) +
      spots
        .slice(0, apples)
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="22" fill="#e8463a" ${o3}/><circle cx="${x! - 7}" cy="${y! - 7}" r="6" fill="#fff" opacity=".6"/>`)
        .join(""),
  );
}

function swingArt(): string {
  return svg(
    300,
    460,
    `<path d="M20 460 L 70 20 L 230 20 L 280 460" fill="none" stroke="#9b6a3c" stroke-width="18" stroke-linecap="round"/>` +
      `<path d="M20 460 L 70 20 L 230 20 L 280 460" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" opacity=".5"/>` +
      `<g class="dm-swing__seat" style="transform-origin:150px 24px"><path d="M100 24 V330 M200 24 V330" stroke="${INK}" stroke-width="5"/><rect x="80" y="326" width="140" height="22" rx="8" fill="#e8463a" ${O}/></g>`,
  );
}

function flowerbedArt(stage: number): string {
  const flower = (x: number, c: string): string =>
    stage === 0
      ? `<path d="M${x} 110 v-24" stroke="#3f8f2c" stroke-width="6" stroke-linecap="round"/><circle cx="${x}" cy="84" r="6" fill="#7cc46a"/>`
      : `<path d="M${x} 110 V${110 - 30 - stage * 22}" stroke="#3f8f2c" stroke-width="6" stroke-linecap="round"/>` +
        [0, 1, 2, 3, 4].map((i) => `<circle cx="${x + Math.cos((i * 2 * Math.PI) / 5) * (6 + stage * 4)}" cy="${110 - 30 - stage * 22 + Math.sin((i * 2 * Math.PI) / 5) * (6 + stage * 4)}" r="${5 + stage * 4}" fill="${c}" ${o3}/>`).join("") +
        `<circle cx="${x}" cy="${110 - 30 - stage * 22}" r="${4 + stage * 3}" fill="#ffc94a"/>`;
  return svg(
    440,
    200,
    `<g transform="translate(0 60)">` +
      `<ellipse cx="220" cy="118" rx="210" ry="26" fill="#a8743f" ${O}/>` +
      flower(70, "#f58fb4") +
      flower(150, "#ffffff") +
      flower(230, "#9b6cd8") +
      flower(310, "#e8463a") +
      flower(380, "#ffc94a") +
      `</g>`,
  );
}

function birdhouseArt(bird: boolean): string {
  return svg(
    160,
    380,
    `<path d="M80 150 V380" stroke="#9b6a3c" stroke-width="16"/>` +
      `<rect x="30" y="60" width="100" height="100" rx="8" fill="#6db3d4" ${O}/>` +
      `<path d="M14 70 L 80 10 L 146 70 Z" fill="#e8463a" ${O}/>` +
      `<circle cx="80" cy="104" r="22" fill="${INK}"/>` +
      (bird
        ? `<g><circle cx="80" cy="96" r="20" fill="#ffc94a" ${o3}/><path d="M96 96 l16 4 l-16 6 Z" fill="#f5862b" ${o3}/><circle cx="86" cy="90" r="3.5" fill="${INK}"/></g>`
        : "") +
      `<path d="M60 140 h40" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  );
}

function butterflyArt(): string {
  return svg(
    120,
    100,
    `<g class="dm-wings"><path d="M60 50 C 30 0 0 20 14 46 C 0 70 30 90 60 56 Z" fill="#f58fb4" ${o3}/><path d="M60 50 C 90 0 120 20 106 46 C 120 70 90 90 60 56 Z" fill="#f58fb4" ${o3}/>` +
      `<circle cx="34" cy="38" r="7" fill="#fff"/><circle cx="86" cy="38" r="7" fill="#fff"/></g>` +
      `<rect x="55" y="30" width="10" height="44" rx="5" fill="${INK}"/><path d="M58 32 l-8 -14 M62 32 l8 -14" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  );
}

function carrotsArt(left: number): string {
  return svg(
    280,
    130,
    `<ellipse cx="140" cy="100" rx="134" ry="26" fill="#a8743f" ${O}/>` +
      [40, 100, 160, 220]
        .slice(0, left)
        .map((x) => `<path d="M${x} 92 c -10 -30 -26 -36 -30 -30 M${x} 92 c 0 -36 10 -44 14 -40 M${x} 92 c 12 -30 28 -34 30 -26" fill="none" stroke="#3f8f2c" stroke-width="7" stroke-linecap="round"/><path d="M${x - 14} 92 h28 l-6 14 h-16 Z" fill="#f5862b" ${o3}/>`)
        .join(""),
  );
}

function wheelArt(n: number): string {
  return svg(140, 180, plank(65, 58, 10, 117, honey) + `<g transform="rotate(${n * 30} 70 60)">` + [teal, honey, coral, '#a999c2'].map((c,i) => `<g transform="rotate(${i*90} 70 60)">${path('M70 60L15 44 39 8Z', c)}${line('M39 12l15 29', cream, 3)}</g>`).join('') + '</g>' + oval(70, 60, 8, 8, INK));
}

function canArt(): string {
  return svg(150, 110, line('M108 51q46 -26 34 9q-6 17 -31 14', INK, 10) + line('M108 51q46 -26 34 9q-6 17 -31 14', honey, 5) +
    path('M49 61L20 39 14 45l34 45Z', teal) + path('M50 43q33 -14 65 0l4 49q-36 20 -76 0Z', teal) + oval(82, 43, 31, 8, '#507d74') + plank(5, 29, 24, 16, honey) + line('M58 55l-2 26', '#bee3cf', 6));
}

export const ROOM: RoomArt = {
  back: gardenBack,
  props: {
    pinwheel: { x: 738, y: 460, w: 178, h: 235, art: (s) => pic("pinwheel") ?? wheelArt(s.n) },
    can: { x: 493, y: 839, w: 186, h: 138, art: () => pic("can") ?? canArt() },
    sun: { x: 1330, y: 40, w: 200, h: 200, art: (s) => (s.night ? null : pic("sun")) ?? sunArt(s.night) },
    cloud: { x: 760, y: 60, w: 300, h: 170, art: (s) => pic(s.night ? "cloud-night" : "cloud") ?? cloudArt(s.night) },
    appletree: { x: 1060, y: 220, w: 520, h: 640, art: (s) => pic(s.n >= 4 ? "appletree-5" : s.n >= 1 ? "appletree-2" : "appletree-0") ?? appleTreeArt(s.n) },
    swing: { x: 380, y: 360, w: 300, h: 460, art: () => pic("swing", { pos: "top" }) ?? swingArt() },
    birdhouse: { x: 140, y: 330, w: 160, h: 380, art: (s) => pic("birdhouse-bird") ?? birdhouseArt(s.on) },
    flowerbed: { x: 650, y: 700, w: 440, h: 200, art: (s) => pic(s.n <= 0 ? "flowerbed-1" : "flowerbed-2") ?? flowerbedArt(s.n) },
    carrots: { x: 60, y: 820, w: 280, h: 130, art: (s) => pic(s.n >= 3 ? "carrots-3" : s.n >= 1 ? "carrots-2" : "carrots-0") ?? carrotsArt(s.n) },
    butterfly: { x: 900, y: 520, w: 120, h: 100, z: 950, art: () => pic("butterfly") ?? butterflyArt() },
  },
};
