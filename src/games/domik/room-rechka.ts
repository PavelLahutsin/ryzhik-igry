/** «Речка журчит»: the river's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { svg, line, oval, plank, path, at, honey, coral, teal, cream, moon, cloudBank, INK } from "./art-pen";
import { sky, grassTufts, flecks, scatter } from "./art-scenery";
import { pic } from "./pics";

function riverBack(night: boolean): string {
  return svg(1600, 1000, sky(night, 1000) + (night ? moon(1270, 140) : cloudBank(1110, 130)) +
    path('M-8 385Q200 160 490 328T1020 300T1610 286V520H-8Z', night ? '#374c60' : '#b8cfa9') +
    path('M-8 440Q280 340 590 415T1200 378T1610 384V530H-8Z', night ? '#365850' : '#85b68c') +
    `<path d="M0 458Q350 405 780 450T1600 408V840H0Z" fill="${night ? '#355b7a' : '#82cbd1'}"/>` +
    // Low grassy banks anchor both ends of the footbridge over the inlet.
    path('M-8 515q100 -22 183 20q45 16 31 46q-76 41 -214 35Z', night ? '#4a6657' : '#a1be82') +
    path('M475 548q6 -30 55 -42q51 -15 90 -82l144 -3q-62 102 -167 143q-100 37 -122 -16Z', night ? '#4a6657' : '#a1be82') +
    scatter(24, 42, (x,y) => at(Math.round(x), 480 + Math.round(y), 1, line('M0 0q24 6 52 -1', night ? '#8096ae' : '#d2f1e7', 5)), 1540, 245) +
    path('M-10 722Q280 742 490 714T1020 738T1610 720V1010H-10Z', night ? '#556c5d' : '#aaca85') +
    grassTufts(760, night ? '#445d4e' : '#88b36f') + flecks(night));
}

function bridgeArt(): string {
  const posts = [16, 66, 120, 174, 224];
  return svg(240, 150, posts.map((x,i) => plank(x-4, 45-Math.sin(i*Math.PI/4)*22, 10, 84, honey)).join('') +
    path('M5 65Q120 -4 235 65V75Q120 9 5 75Z', honey) + path('M4 115Q120 58 236 115V136Q120 80 4 136Z', '#bd8558') + line('M10 116Q120 65 230 116', cream, 4) +
    posts.map((x,i) => oval(x, 123-Math.sin(i*Math.PI/4)*27, 3, 3, INK)).join(''));
}

function boatArt(n: number): string {
  return svg(200, 150, line('M100 106V13', INK, 5) + path('M95 21L31 90Q62 83 95 91Z', cream) +
    path('M106 26Q141 51 157 88l-51 -3Z', [coral, teal, honey][n % 3]!) + path('M8 99Q95 116 191 92Q174 133 146 137H54Q30 134 8 99Z', honey) + line('M38 117q62 14 125 -2', '#a56a48') + line('M30 144q34 4 65 0m21 0q23 3 44 -2', '#d4eee6'));
}

function ducksArt(n: number): string {
  const duck = path('M12 44q16 11 33 0q-2 -24 16 -24q14 0 15 15l10 4l-11 7q-4 24 -35 24q-23 0 -28 -26Z', honey) +
    path('M72 36l16 4l-15 5Z', coral) + oval(66, 33, 2.8, 2.8, INK) + line('M31 51q8 12 24 2', '#bc824f', 3);
  return svg(210, 94, at(100, -7, 1.18, duck) + Array.from({length: n % 3 + 1}, (_,i) => at(67-i*32, 39+(i%2)*7, .48, duck)).join('') + line('M8 83q49 4 83 -2m20 0q37 4 69 -2', '#d0ece5', 3));
}

function reedsArt(): string {
  return svg(130, 170, [0,1,2].map(i => `<g transform="rotate(${(i-1)*15} 65 158)">${line(`M65 158V${43+i*9}`, '#697e48', 5)}${plank(57, 14+i*9, 16, 40, '#b08058')}</g>`).join('') + path('M65 160Q29 142 12 83Q51 98 65 160Q83 90 119 76Q105 133 65 160Z', '#88aa68'));
}

function lilyArt(n: number): string {
  return svg(140, 92, path('M70 70L12 61C-1 28 122 24 132 55C144 86 53 89 25 75Z', teal) +
    [-32,0,32].map(a => `<g transform="rotate(${a*(1+n*.35)} 78 58)">${path('M78 58q-22 -12 0 -43q23 29 0 43Z', '#f3afa8')}</g>`).join('') + oval(78, 57, 9, 5, honey));
}

function shoalArt(n: number): string {
  const fish = (colour: string) => path('M17 27L2 15v24Z', coral) + path('M16 27q16 -24 43 -1q-18 23 -43 1Z', colour) + oval(49,25,2,2,INK);
  return svg(160, 96, at(60, 30, 1.4, fish(honey)) + at(10, 37, .8, fish(teal)) +
    (n > 0 ? at(28, 0, .76, fish(coral)) : '') + (n > 1 ? at(0, 66, .56, fish(honey)) : ''));
}

export const ROOM: RoomArt = {
  back: riverBack,
  props: {
    bridge: { x: 120, y: 342, w: 455, h: 282, art: () => pic("bridge") ?? bridgeArt() },
    sailboat: { x: 776, y: 336, w: 270, h: 204, art: (s) => pic("sailboat") ?? boatArt(s.n) },
    rushes: { x: 30, y: 497, w: 175, h: 244, art: () => pic("reeds") ?? reedsArt() },
    shoal: { x: 465, y: 565, w: 246, h: 148, art: (s) => pic("shoal") ?? shoalArt(s.n) },
    ducks: { x: 1180, y: 462, w: 337, h: 151, art: (s) => pic("ducks") ?? ducksArt(s.n) },
    lily: { x: 930, y: 600, w: 188, h: 126, art: (s) => lilyArt(s.n) },
  },
};
