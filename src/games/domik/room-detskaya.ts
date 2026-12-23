/** «Игрушки оживают»: the nursery's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { o3, svg, line, oval, plank, path, honey, coral, teal, cream, moon, INK, bookArt } from "./art-pen";
import { pic } from "./pics";

function nurseryBack(night: boolean): string {
  const pane = night ? '#33446d' : '#b6e3e4';
  return svg(1600, 1000, `<rect width="1600" height="735" fill="${night ? '#777388' : '#f7d9bb'}"/>` +
    `<defs><pattern id="dm-quilt" width="110" height="110" patternUnits="userSpaceOnUse"><path d="M55 22l8 11 -8 11 -8 -11Z" fill="#fff0d9" opacity=".32"/></pattern></defs><rect width="1600" height="720" fill="url(#dm-quilt)"/>` +
    plank(550, 98, 358, 246, honey) + plank(568, 116, 322, 205, pane) + (night ? moon(785, 193) + oval(633, 177, 5, 5, cream) : oval(790, 186, 41, 41, '#ffda91')) +
    path('M570 271q83 -61 162 -12t155 -30v89H570Z', night ? '#4e6267' : '#99c293') + line('M726 118v199 M568 224h320', honey, 12) + plank(532, 325, 395, 19, honey) + plank(948, 516, 236, 19, honey) +
    `<rect y="734" width="1600" height="266" fill="${night ? '#987d77' : '#dfb58f'}"/>` + plank(-5, 706, 1610, 28, honey) +
    line('M0 796h1600 M0 888h1600 M0 977h1600 M275 735v61 M930 796v92 M570 888v89', night ? '#806a65' : '#c39873', 4) +
    oval(840, 872, 545, 95, night ? '#727a7f' : '#9bc5bd') + `<ellipse cx="840" cy="872" rx="512" ry="77" fill="none" stroke="#e2ece0" stroke-width="6" stroke-dasharray="20 12"/>`);
}

function tentArt(on: boolean): string {
  return svg(240, 210, oval(120, 194, 116, 13, '#ae9481') + line('M12 191L125 9 M231 193L113 8', '#956748', 8) +
    path('M13 186L118 20l112 169q-68 16 -117 3q-53 7 -100 -6Z', '#f2c285') + path('M112 58l53 134q-51 -9 -86 -1Z', '#97685e') +
    path(on ? 'M112 58L83 192l-49 -2q58 -43 78 -132Z' : 'M112 58l44 134q-46 -4 -82 0Z', coral) +
    line('M34 161l65 -105 M144 72l57 95', cream, 5) + oval(120, 22, 8, 6, teal));
}

function rockerArt(): string {
  return svg(210, 160, path('M18 126Q105 165 193 120l6 9q-94 52 -185 9Z', honey) +
    line('M62 136l14 -40 M152 135l-15 -39', '#936f54', 10) + path('M38 76q25 6 61 0l21 -49l14 8l11 -22l8 23l28 22q9 9 -2 21l-23 -7q-5 26 -20 38H64q-25 -1 -26 -34Z', honey) +
    path('M41 78q-24 -20 -30 12q17 -12 29 6Z', '#ba7b60') + path('M65 77h43l-6 19H74Z', teal) + oval(151, 48, 4, 4, INK) + line('M124 40l-13 27', coral, 6));
}

function blocksArt(n: number): string {
  const block = (x: number,y: number,c: string) => plank(x,y,44,41,c) + line(`M${x+7} ${y+29}v-21h29`, cream, 3);
  return svg(160, 145, oval(80,136,73,7,'#aa9984') + block(9,92,teal) + block(54,92,honey) + block(99,92,coral) +
    (n > 0 ? block(34,50,coral) + block(80,50,teal) : '') + (n > 1 ? path('M52 48l26 -37l26 37Z', honey) : ''));
}

function drumArt(): string {
  return svg(150, 125, path('M16 48q57 18 118 0v52q-58 27 -118 0Z', coral) + line('M18 56l15 43l19 -35l19 42l23 -41l16 33l21 -42', cream, 4) +
    `<ellipse cx="75" cy="48" rx="60" ry="18" fill="${cream}" ${o3}/>` + line('M11 9l58 33 M140 8L87 40', '#916f55', 6) + oval(68,41,7,6,honey) + oval(87,40,7,6,honey));
}

function nightlightArt(on: boolean): string {
  return svg(160, 150, (on ? oval(80,71,75,65,'#fff0ad') : '') + plank(37,117,86,18,honey) +
    path('M80 16l17 35l38 7l-27 28l5 38l-33 -17l-34 17l6 -38l-28 -28l39 -7Z', on ? '#ffdd78' : '#d6b2a3') +
    line('M60 75q5 5 10 0m20 0q5 5 10 0 M74 89q6 6 13 0', INK, 3));
}

export const ROOM: RoomArt = {
  back: nurseryBack,
  props: {
    tent: { x: 50, y: 360, w: 475, h: 407, art: (s) => pic(s.on ? "tent-open" : "tent") ?? tentArt(s.on) },
    rocker: { x: 1130, y: 530, w: 390, h: 297, art: () => pic("rocker") ?? rockerArt() },
    blocks: { x: 572, y: 568, w: 231, h: 209, art: (s) => pic("blocks") ?? blocksArt(s.n) },
    nightlight: { x: 967, y: 345, w: 200, h: 188, art: (s) => pic(s.on ? "nightlight-on" : "nightlight-off") ?? nightlightArt(s.on) },
    drum: { x: 868, y: 595, w: 196, h: 165, art: () => pic("drum") ?? drumArt() },
    picturebook: { x: 320, y: 808, w: 220, h: 155, art: (s) => pic("picturebook") ?? bookArt(s.n) },
  },
};
