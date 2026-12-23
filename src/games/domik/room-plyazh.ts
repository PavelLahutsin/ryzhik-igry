/** «Волны играют»: the beach's background and prop pictures, loaded on demand. */
import type { RoomArt } from "./meta";
import { svg } from "./art-pen";
import { pic } from "./pics";

function beachBack(night: boolean): string {
  return svg(
    1600,
    1000,
    `<rect width="1600" height="1000" fill="${night ? "#323e68" : "#bce8eb"}"/>` +
      (night
        ? `<path d="M1184 70Q1154 131 1222 144A56 56 0 0 1 1184 70Z" fill="#fff0be"/><g fill="#fff1cb"><circle cx="135" cy="152" r="4"/><circle cx="344" cy="83" r="5"/><circle cx="595" cy="211" r="4"/><circle cx="741" cy="95" r="5"/><circle cx="995" cy="181" r="4"/><circle cx="1416" cy="103" r="5"/><circle cx="1510" cy="232" r="4"/></g>`
        : `<circle cx="1190" cy="119" r="59" fill="#ffe097"/><g fill="#fff8e6"><path d="M114 171Q119 147 147 148Q162 103 203 129Q225 118 242 143Q270 141 282 166Q210 180 114 171Z"/><path d="M668 101Q679 76 707 81Q731 43 759 74Q790 69 806 98Q742 108 668 101Z"/></g>`) +
      `<path d="M0 382Q274 359 538 377T1064 373T1600 368V720H0Z" fill="${night ? "#446d83" : "#7acfd1"}"/>` +
      `<g fill="none" stroke="${night ? "#7292a2" : "#c0eeea"}" stroke-width="5" stroke-linecap="round"><path d="M74 435q42 6 80 -1m275 49q45 6 96 -2m394 -75q52 5 92 -1m253 68q60 8 102 0"/><path d="M221 555q44 7 87 0m369 -29q43 6 72 -1m621 41q62 7 111 -1"/></g>` +
      `<path d="M0 607Q252 551 508 610T1016 636T1600 580V1000H0Z" fill="${night ? "#ad9c93" : "#f4d499"}"/>` +
      `<path d="M0 607Q252 551 508 610T1016 636T1600 580" fill="none" stroke="${night ? "#99b5bc" : "#fff7df"}" stroke-width="11"/>` +
      `<path d="M0 790Q267 749 539 789T1050 816T1600 767V1000H0Z" fill="${night ? "#baaa9b" : "#f9dfae"}"/>` +
      `<g fill="none" stroke="${night ? "#948780" : "#dcb982"}" stroke-width="4" stroke-linecap="round"><path d="M40 898q16 -6 29 -3m9 -2l6 1m363 59q19 -6 35 -4m496 -95q21 -5 37 -2m7 -1l7 1m405 70q18 -6 34 -3"/></g>`,
  );
}

/** flap: on = folded */
function beachUmbrellaArt(on: boolean): string {
  const canopy = on
    ? `<path d="M185 24Q218 104 236 245Q218 239 206 255Q193 246 181 259Q170 246 147 253Q154 119 185 24Z" fill="#ed8979"/><path d="M185 24Q201 130 206 255Q193 246 181 259Q177 144 185 24Z" fill="#fff0c8"/>`
    : `<path d="M6 169Q64 45 185 24Q308 50 364 169Q338 153 308 176Q277 154 247 177Q218 155 185 178Q153 155 122 177Q90 154 60 176Q31 153 6 169Z" fill="#ed8979"/><path d="M60 176Q98 74 185 24Q140 76 122 177Q90 154 60 176ZM185 24Q275 76 308 176Q277 154 247 177Q234 85 185 24Z" fill="#fff0c8"/>`;
  return svg(
    370,
    500,
    `<ellipse cx="174" cy="484" rx="80" ry="10" fill="#806b58" opacity=".16"/><g stroke="#3b2e25" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M180 23h11v459q-6 8 -11 0Z" fill="#bd916b"/>${canopy}<circle cx="185" cy="17" r="10" fill="#e5b65f"/></g>`,
  );
}

/** paddle cycles n 0..2 */
function beachBoatArt(n: number): string {
  const angle = [2, -4, 6][n % 3];
  return svg(
    238,
    175,
    `<ellipse cx="119" cy="161" rx="106" ry="8" fill="#438c99" opacity=".35"/><g transform="rotate(${angle} 119 130)" stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M113 129V13" fill="none" stroke-width="6"/><path d="M104 22Q69 75 29 111L104 106Z" fill="#fff1cb"/><path d="M122 16Q177 48 193 100Q154 95 122 107Z" fill="#ef977c"/><path d="M9 119Q113 131 229 114L196 148Q124 167 42 150Z" fill="#5eb9af"/><path d="M26 132Q121 144 212 129" fill="none" stroke="#ffdf9b"/></g>`,
  );
}

function beachShellsArt(): string {
  return svg(
    225,
    339,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><rect x="193" y="9" width="20" height="323" rx="9" fill="#c49b73"/><path d="M12 38Q96 35 202 15l3 15Q100 51 13 53Z" fill="#dbb486"/><path d="M40 48v85m57 -89v140m56 -148v76" fill="none"/><path d="M36 160Q4 145 12 133Q16 125 24 129Q25 117 36 122Q47 109 54 122Q69 121 68 136Q60 151 44 161Z" fill="#ee9987"/><path d="M93 213Q62 199 68 181Q72 172 82 177Q86 162 96 171Q108 161 115 175Q130 172 128 188Q116 205 101 214Z" fill="#f3cb76"/><path d="M150 142Q122 130 126 115Q129 104 139 109Q144 96 153 104Q164 95 170 109Q186 108 182 122Q170 138 157 144Z" fill="#91cfc1"/><path d="M25 135l13 18m14 -24l-9 24m39 31l13 20m16 -25l-11 25m40 -88l12 18m15 -20l-10 20" fill="none" stroke-width="3"/></g>`,
  );
}

/** sway cycles n 0..2 */
function beachLoungerArt(n: number): string {
  const angle = [0, -3, 3][n % 3];
  return svg(
    300,
    164,
    `<ellipse cx="148" cy="151" rx="126" ry="9" fill="#896e51" opacity=".19"/><g transform="rotate(${angle} 150 108)" stroke="#3b2e25" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M70 57l118 83m54 -53l-137 57" fill="none" stroke-width="10"/><path d="M19 20L85 9l70 66l110 -10l19 22l-163 22Z" fill="#6bbeb4"/><path d="M42 17l19 -4l80 75l131 -14l7 9l-147 17Z" fill="#fff1c9" stroke="none"/><path d="M18 21l100 91l165 -22M44 132q98 37 213 -7" fill="none" stroke-width="10"/><path d="M44 132q98 37 213 -7" fill="none" stroke="#d8aa7d" stroke-width="5"/></g>`,
  );
}

/** turn cycles n 0..2 */
function beachWheelArt(n: number): string {
  return svg(
    176,
    259,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><rect x="83" y="83" width="10" height="171" rx="5" fill="#cea276"/><g transform="rotate(${n * 40} 88 87)"><path d="M88 87Q42 72 54 19L88 5Z" fill="#ef917b"/><path d="M88 87Q104 40 157 54L170 87Z" fill="#f5ca6e"/><path d="M88 87Q135 104 121 156L88 169Z" fill="#78c4ba"/><path d="M88 87Q70 132 19 120L6 87Z" fill="#aba6d5"/></g><circle cx="88" cy="87" r="11" fill="#fff0c9"/></g>`,
  );
}

/** stack cycles n 0..2; initial n is 1 */
function beachCastleArt(n: number): string {
  const mid = n > 0 ? `<path d="M49 184l10 -91h27v16h24V89h26v18h26V90h26v17h23V91h27l13 94q-99 20 -202 -1Z" fill="#f5d092"/><path d="M127 192v-31q22 -45 44 -1v32" fill="#c59560"/>` : "";
  const top = n > 1 ? `<path d="M108 111l8 -89h19v13h16V19h18v15h15V21h17l6 90Z" fill="#f8d99b"/><path d="M145 78V66q8 -17 16 0v12Z" fill="#ba8a57" stroke="none"/>` : "";
  return svg(
    300,
    225,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M7 199Q26 177 56 173Q88 143 154 152Q237 146 291 197Q267 218 149 219Q38 217 7 199Z" fill="#e7bd77"/>${top}${mid}<path d="M27 200q15 -7 28 -5m166 9q18 -6 31 -4" fill="none" stroke="#c69a62"/></g>`,
  );
}

/** sprinkle cycles n 0..2; pour on n > 0 */
function beachPailArt(n: number): string {
  const pour = n > 0
    ? `<path d="M132 78q28 -4 36 24" fill="none" stroke="#6ebec8" stroke-width="8"/><path d="M169 110q-13 19 -1 20q13 0 1 -20Zm-12 24q-12 17 -2 19q12 0 2 -19Z" fill="#8dd6d8" stroke-width="3"/>`
    : "";
  const angle = n > 0 ? 14 : -3;
  return svg(
    182,
    177,
    `<g stroke="#3b2e25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(${angle} 84 100)"><path d="M23 69Q27 -23 83 15Q105 29 127 67" fill="none" stroke-width="6"/><path d="M13 66l18 86q43 26 87 -1l16 -85Z" fill="#ed917c"/><path d="M25 117q48 15 99 -1" fill="none" stroke="#ffdb9e" stroke-width="9"/><ellipse cx="74" cy="66" rx="61" ry="16" fill="#ffdb9e"/><ellipse cx="74" cy="68" rx="50" ry="9" fill="#82cdd1" stroke="none"/></g>${pour}</g>`,
  );
}

export const ROOM: RoomArt = {
  back: beachBack,
  props: {
    parasol: { x: 60, y: 286, w: 370, h: 500, art: (s) => pic("parasol", { css: s.on ? "transform:scaleX(.55);" : "" }) ?? beachUmbrellaArt(s.on) },
    dinghy: { x: 620, y: 368, w: 238, h: 175, art: (s) => pic("dinghy") ?? beachBoatArt(s.n) },
    shellbells: { x: 1280, y: 382, w: 225, h: 339, art: () => pic("shellbells", { pos: "top" }) ?? beachShellsArt() },
    lounger: { x: 107, y: 691, w: 300, h: 164, art: (s) => pic("lounger") ?? beachLoungerArt(s.n) },
    pinwheel: { x: 477, y: 537, w: 176, h: 259, art: (s) => pic("beach-pinwheel") ?? beachWheelArt(s.n) },
    sandfort: { x: 845, y: 723, w: 300, h: 225, art: (s) => pic("sandfort") ?? beachCastleArt(s.n) },
    pail: { x: 1418, y: 780, w: 182, h: 177, art: (s) => pic("pail") ?? beachPailArt(s.n) },
  },
};
