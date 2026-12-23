/** «Лес шуршит»: the forest's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { O, o3, svg, line, oval, path, at, honey, coral, moon, cloudBank, INK } from "./art-pen";
import { sky, grassTufts, flecks } from "./art-scenery";
import { pic } from "./pics";

function forestBack(night: boolean): string {
  const far = night ? "#244a3a" : "#7fbf7a";
  const mid = night ? "#2d5d43" : "#5aa65a";
  const fir = (x: number, y: number, s: number, c: string): string =>
    `<path d="M${x} ${y} l${-60 * s} ${120 * s} h${30 * s} l${-50 * s} ${100 * s} h${40 * s} l${-50 * s} ${100 * s} h${180 * s} l${-50 * s} ${-100 * s} h${40 * s} l${-50 * s} ${-100 * s} h${30 * s} Z" fill="${c}"/>`;
  return svg(
    1600,
    1000,
    sky(night, 1000) +
      (night ? moon(1330, 125) : cloudBank(1040, 100)) +
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => fir(80 + i * 190, 260 + (i % 3) * 30, 1.2, far)).join("") +
      `<rect y="600" width="1600" height="400" fill="${mid}"/>` +
      `<path d="M0 640 Q 400 600 800 640 T 1600 630 V1000 H0 Z" fill="${night ? "#356b46" : "#6fbf4a"}"/>` +
      grassTufts(680, night ? "#285a3a" : "#4f9e34") +
      flecks(night) +
      // pond
      `<ellipse cx="1290" cy="860" rx="270" ry="85" fill="${night ? "#2b5f8f" : "#5ab4ec"}" ${O}/>` +
      `<path d="M1120 850 q30 -14 60 0 M1300 890 q30 -14 60 0 M1380 830 q24 -10 48 0" fill="none" stroke="#e3f5ff" stroke-width="5" stroke-linecap="round" opacity=".8"/>` +
      `<ellipse cx="1150" cy="880" rx="40" ry="14" fill="#6fbf4a" ${o3}/>`,
  );
}

function firArt(): string {
  return svg(
    300,
    580,
    `<rect x="130" y="470" width="40" height="110" fill="#9b6a3c" ${O}/>` +
      `<path d="M150 20 L 60 170 H 110 L 30 320 H 90 L 10 480 H 290 L 210 320 H 270 L 190 170 H 240 Z" fill="#3f8f2c" ${O}/>` +
      `<circle cx="120" cy="250" r="10" fill="#9b6a3c"/><circle cx="190" cy="380" r="10" fill="#9b6a3c"/><circle cx="100" cy="420" r="10" fill="#9b6a3c"/>`,
  );
}

function mushroomsArt(): string {
  const m = (x: number, s: number, c: string): string =>
    `<g transform="translate(${x} ${150 - 100 * s}) scale(${s})"><path d="M38 56 L 36 98 C 36 102 64 102 64 98 L 62 56 Z" fill="#fff4e0" ${o3}/><path d="M6 58 C 6 24 30 8 50 8 C 70 8 94 24 94 58 C 70 64 30 64 6 58 Z" fill="${c}" ${o3}/><circle cx="34" cy="34" r="6" fill="#fff"/><circle cx="62" cy="26" r="5" fill="#fff"/><circle cx="70" cy="44" r="5" fill="#fff"/></g>`;
  return svg(220, 160, m(10, 1.1, "#e8463a") + m(110, 0.8, "#e8463a") + m(150, 0.55, "#c08a52"));
}

function stumpArt(): string {
  return svg(
    240,
    170,
    `<path d="M30 60 V140 C 30 160 210 160 210 140 V60 Z" fill="#9b6a3c" ${O}/>` +
      `<ellipse cx="120" cy="60" rx="90" ry="26" fill="#e7b882" ${O}/>` +
      `<ellipse cx="120" cy="60" rx="56" ry="15" fill="none" stroke="#c08a52" stroke-width="5"/><ellipse cx="120" cy="60" rx="24" ry="7" fill="none" stroke="#c08a52" stroke-width="5"/>` +
      `<path d="M10 150 C 30 140 40 130 40 120 M230 150 C 210 140 200 130 200 120" fill="none" ${O}/>`,
  );
}

function frogArt(): string {
  return svg(
    130,
    100,
    `<ellipse cx="65" cy="66" rx="50" ry="30" fill="#6fbf4a" ${O}/>` +
      `<circle cx="42" cy="34" r="16" fill="#6fbf4a" ${O}/><circle cx="88" cy="34" r="16" fill="#6fbf4a" ${O}/>` +
      `<circle cx="42" cy="32" r="8" fill="#fff"/><circle cx="88" cy="32" r="8" fill="#fff"/><circle cx="44" cy="33" r="4" fill="${INK}"/><circle cx="86" cy="33" r="4" fill="${INK}"/>` +
      `<path d="M44 66 Q 65 82 86 66" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M14 90 q14 -12 30 0 M86 90 q14 -12 30 0" fill="#4f9e34" ${o3}/>`,
  );
}

function oakArt(night: boolean): string {
  return svg(
    320,
    620,
    `<path d="M96 620 Q 124 600 126 560 L 132 300 L 188 300 L 194 560 Q 196 600 224 620 Z" fill="#8a5a2b" ${O}/>` + line("M148 470q-6 -30 2 -60 M174 540q6 -24 -2 -44", "#6b4421", 5) +
      `<ellipse cx="160" cy="390" rx="26" ry="36" fill="#3b2e25"/>` +
      (night
        ? `<g class="dm-owl"><ellipse cx="160" cy="392" rx="22" ry="30" fill="#c08a52" ${o3}/><circle cx="150" cy="384" r="8" fill="#fff3b0"/><circle cx="170" cy="384" r="8" fill="#fff3b0"/><circle cx="150" cy="384" r="3.5" fill="${INK}"/><circle cx="170" cy="384" r="3.5" fill="${INK}"/><path d="M156 396 l4 6 l4 -6 Z" fill="#f5a623"/></g>`
        : "") +
      `<circle cx="92" cy="225" r="82" fill="${night ? "#2f6b40" : "#4f9e34"}" ${O}/><circle cx="228" cy="225" r="82" fill="${night ? "#2f6b40" : "#4f9e34"}" ${O}/><circle cx="160" cy="135" r="112" fill="${night ? "#356b46" : "#5aac3e"}" ${O}/>` +
      `<path d="M22 250 Q 160 330 298 250" fill="${night ? "#2f6b40" : "#4f9e34"}"/>`,
  );
}

function bushArt(berries: number): string {
  const spots = [
    [70, 70],
    [120, 50],
    [170, 80],
    [100, 110],
    [200, 110],
    [60, 120],
  ];
  return svg(
    260,
    180,
    `<circle cx="80" cy="110" r="66" fill="#3f8f2c" ${O}/><circle cx="180" cy="110" r="66" fill="#3f8f2c" ${O}/><circle cx="130" cy="74" r="66" fill="#5aac3e" ${O}/>` +
      `<path d="M20 150 Q 130 200 240 150 V176 H20 Z" fill="#3f8f2c"/>` +
      spots
        .slice(0, berries)
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#5b5bd6" ${o3}/><circle cx="${x! + 14}" cy="${y! + 6}" r="11" fill="#5b5bd6" ${o3}/>`)
        .join(""),
  );
}

function pondSpotArt(): string {
  return svg(300, 120, `<rect width="300" height="120" fill="transparent"/>`);
}

function snailArt(n: number): string {
  return svg(145, 90, oval(71, 78, 62, 7, '#729468') + path('M8 71q25 -10 58 -7l35 -13q0 -25 18 -23q21 4 11 30q-12 25 -60 23Z', honey) +
    line('M111 36l-3 -14 M124 35l8 -17', INK, 3) + oval(108, 21, 3, 3, INK) + oval(132, 17, 3, 3, INK) +
    `<g transform="translate(${n * 3} 0)">${path('M29 65Q17 31 44 17Q76 3 88 37Q98 68 69 71Z', coral)}${line('M40 56q-12 -29 13 -29q23 0 19 23q-3 15 -17 10q-12 -5 -5 -15q5 -5 10 0', '#a55c50')}</g>`);
}

function fernArt(n: number): string {
  const frond = (angle: number) => `<g transform="rotate(${angle} 74 116)">${line('M74 116q-5 -57 4 -98', '#536f44', 4)}${[0,1,2,3].map(i => at(74, 85-i*17, 1-i*.15,
    path('M0 0q-28 -2 -30 -27q23 1 30 27Zm0 1q24 -2 29 -26q-24 1 -29 26Z', '#89b977'))).join('')}</g>`;
  return svg(150, 125, oval(74, 116, 49, 6, '#638d62') + frond(-28-n*6) + frond(32+n*5) + frond(0));
}

export const ROOM: RoomArt = {
  back: forestBack,
  props: {
    snail: { x: 314, y: 873, w: 182, h: 112, art: (s) => pic("snail") ?? snailArt(s.n) },
    fern: { x: 975, y: 719, w: 174, h: 144, art: (s) => pic("fern") ?? fernArt(s.n) },
    oak: { x: 20, y: 140, w: 320, h: 620, art: (s) => pic("oak", { css: s.night ? "filter:brightness(.78) saturate(.9);" : "" }) ?? oakArt(s.night) },
    fir: { x: 560, y: 150, w: 300, h: 580, art: () => pic("fir") ?? firArt() },
    bush: { x: 870, y: 560, w: 260, h: 180, art: (s) => pic(s.n >= 4 ? "blueberry-many" : s.n >= 1 ? "blueberry-few" : "blueberry-0") ?? bushArt(s.n) },
    stump: { x: 330, y: 680, w: 240, h: 170, art: () => pic("stump") ?? stumpArt() },
    mushrooms: { x: 760, y: 830, w: 220, h: 160, art: () => pic("mushrooms") ?? mushroomsArt() },
    frog: { x: 1110, y: 800, w: 130, h: 100, z: 880, art: () => pic("frog") ?? frogArt() },
    pond: { x: 1140, y: 790, w: 300, h: 120, z: 5, art: () => pondSpotArt() },
  },
};
