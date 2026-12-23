/** The safe-home scenes: kitchen and room, with things to tap. */
import { O, o, svg } from "./base";

/** A thing to tap: drawn art + its tap area (in the scene's 1000 × 800 box). */
const thing = (id: string, art: string, hit: string): string =>
  `<g class="pr-thing" data-thing="${id}">${art}${hit.replace(/^<(\w+)/, `<$1 class="pr-thing__hit"`)}</g>`;

export function kitchenScene(): string {
  const back = `<rect width="1000" height="800" fill="#fff4e0"/>
    <g opacity=".25" stroke="#c9b8a3" stroke-width="2">${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 90} 300 V470"/>`).join("")}<path d="M0 340 H1000 M0 385 H1000 M0 430 H1000"/></g>
    <rect y="650" width="1000" height="150" fill="#d9c3a5"/>
    <rect x="390" y="60" width="220" height="170" rx="14" fill="#bfe6f5" ${O}/><path d="M500 60 V230 M390 145 H610" stroke="#3b2e25" stroke-width="4"/>
    <rect x="0" y="470" width="1000" height="26" fill="#c48a4a" ${O}/><rect x="300" y="496" width="700" height="160" fill="#f0d9b5" ${O}/>
    <path d="M520 496 V656 M740 496 V656" stroke="#3b2e25" stroke-width="4"/><circle cx="500" cy="576" r="7" fill="#3b2e25"/><circle cx="540" cy="576" r="7" fill="#3b2e25"/><circle cx="720" cy="576" r="7" fill="#3b2e25"/>`;
  const stove = `<rect x="60" y="400" width="240" height="256" rx="10" fill="#f6f7f9" ${O}/><rect x="84" y="480" width="192" height="130" rx="12" fill="#3b2e25" opacity=".85"/><rect x="100" y="496" width="160" height="70" rx="8" fill="#6b5a4c"/>
    <circle cx="100" cy="430" r="10" fill="#3b2e25"/><circle cx="140" cy="430" r="10" fill="#3b2e25"/>
    <ellipse cx="180" cy="396" rx="72" ry="10" fill="#ff7a2a" opacity=".85"/>
    <path d="M120 360 H240 V380 C240 400 120 400 120 380 Z" fill="#7d8790" ${O}/><path d="M240 368 H300" ${O} stroke-width="10"/>
    <path class="pr-steam" d="M150 340 q-10 -20 0 -40 M180 340 q-10 -20 0 -40 M210 340 q-10 -20 0 -40" fill="none" stroke="#c9b8a3" stroke-width="5" stroke-linecap="round"/>`;
  const kettle = `<path d="M340 470 C330 410 350 390 390 390 C430 390 450 410 440 470 Z" fill="#6db3d4" ${O}/><path d="M440 420 L476 400" ${O} stroke-width="10"/><path d="M356 392 C356 364 424 364 424 392" fill="none" ${O} stroke-width="8"/>
    <path class="pr-steam" d="M480 390 q-10 -18 0 -36 M496 396 q-10 -18 0 -36" fill="none" stroke="#c9b8a3" stroke-width="5" stroke-linecap="round"/>`;
  const knife = `<g transform="rotate(-10 620 460)"><path d="M560 452 H660 C680 452 690 460 676 466 H560 Z" fill="#dfe4ea" ${O}/><rect x="520" y="450" width="46" height="18" rx="6" fill="#7a4a2a" ${O}/></g>`;
  const matches = `<rect x="720" y="430" width="80" height="44" rx="6" fill="#ffd54a" ${O}/><rect x="726" y="436" width="40" height="32" rx="4" fill="#e8463a"/><path d="M800 440 L846 414" ${O} stroke-width="5"/><circle cx="848" cy="412" r="7" fill="#e8463a" ${o}/>`;
  const chem = `<rect x="760" y="510" width="220" height="140" fill="#9a6a3a" opacity=".25"/><path d="M760 496 L700 520 V650 L760 656 Z" fill="#f0d9b5" ${O}/>
    <rect x="790" y="546" width="44" height="96" rx="10" fill="#7cc46a" ${O}/><rect x="800" y="528" width="24" height="20" fill="#fff" ${o}/><path d="M800 590 l24 -16 M800 574 l24 16" stroke="#e8463a" stroke-width="5"/>
    <rect x="860" y="560" width="54" height="82" rx="10" fill="#b58be8" ${O}/><rect x="874" y="540" width="24" height="22" fill="#fff" ${o}/>`;
  const bowl = `<path d="M880 424 H990 C988 462 960 474 935 474 C910 474 882 462 880 424 Z" fill="#fff" ${O}/><circle cx="912" cy="416" r="20" fill="#e8463a" ${o}/><circle cx="950" cy="412" r="22" fill="#ffd54a" ${o}/>`;
  const plant = `<path d="M440 236 H560 L548 290 H452 Z" fill="#e8708a" ${O}/><path d="M500 236 C470 190 450 180 440 170 M500 236 C520 180 540 170 560 168 M500 236 V160" stroke="#3f8f4a" stroke-width="10" stroke-linecap="round"/>`;
  const clock = `<circle cx="820" cy="140" r="56" fill="#fff" ${O}/><path d="M820 140 V104 M820 140 L846 152" ${O}/>`;
  return svg(
    `${back}
    ${thing("plita", stove, `<rect x="60" y="300" width="250" height="356"/>`)}
    ${thing("chaynik", kettle, `<rect x="330" y="350" width="170" height="122"/>`)}
    ${thing("nozh", knife, `<rect x="510" y="420" width="190" height="60"/>`)}
    ${thing("spichki", matches, `<rect x="712" y="396" width="150" height="86"/>`)}
    ${thing("himiya", chem, `<rect x="700" y="500" width="290" height="156"/>`)}
    ${thing("frukty", bowl, `<rect x="870" y="380" width="128" height="96"/>`)}
    ${thing("cvetok", plant, `<rect x="430" y="150" width="140" height="146"/>`)}
    ${thing("chasy", clock, `<circle cx="820" cy="140" r="64"/>`)}`,
    "0 0 1000 800",
  );
}

export function roomScene(): string {
  const back = `<rect width="1000" height="800" fill="#eef0fa"/><rect y="640" width="1000" height="160" fill="#d9c3a5"/><path d="M0 640 H1000" stroke="#3b2e25" stroke-width="4" opacity=".15"/>
    <rect x="80" y="660" width="380" height="110" rx="50" fill="#9fd3ea" opacity=".6"/>`;
  const socket = `<rect x="110" y="470" width="90" height="90" rx="14" fill="#fff" ${O}/><circle cx="140" cy="515" r="9" fill="#3b2e25"/><circle cx="170" cy="515" r="9" fill="#3b2e25"/>`;
  const iron = `<path d="M260 470 L560 470" ${O} stroke-width="10"/><path d="M300 470 L360 640 M520 470 L460 640" ${O} stroke-width="8"/>
    <path d="M330 456 C330 410 380 396 460 400 L480 456 Z" fill="#6db3d4" ${O}/><path d="M360 404 C360 370 440 370 448 400" fill="none" ${O} stroke-width="10"/><circle cx="460" cy="430" r="7" fill="#e8463a"/>
    <path class="pr-steam" d="M350 390 q-10 -18 0 -36 M380 380 q-10 -18 0 -36" fill="none" stroke="#c9b8a3" stroke-width="5" stroke-linecap="round"/>`;
  const scissors = `<g transform="translate(600 720) rotate(-20)"><path d="M0 0 L80 -16 M0 -16 L80 0" ${O} stroke-width="8"/><circle cx="-14" cy="-20" r="16" fill="none" stroke="#e8463a" stroke-width="8"/><circle cx="-14" cy="6" r="16" fill="none" stroke="#e8463a" stroke-width="8"/></g>`;
  const table = `<rect x="700" y="500" width="250" height="20" rx="6" fill="#c48a4a" ${O}/><path d="M720 520 V640 M930 520 V640" ${O} stroke-width="10"/>`;
  const pills = `<rect x="740" y="452" width="40" height="50" rx="8" fill="#fff" ${O}/><rect x="736" y="440" width="48" height="16" rx="4" fill="#e8463a" ${o}/><g ${o}><ellipse cx="810" cy="494" rx="14" ry="8" fill="#ffd54a"/><ellipse cx="836" cy="490" rx="14" ry="8" fill="#e8708a"/><ellipse cx="822" cy="478" rx="14" ry="8" fill="#9fd3ea"/></g>`;
  const windowOpen = `<rect x="560" y="70" width="230" height="250" rx="10" fill="#bfe6f5" ${O}/><path d="M790 70 L880 100 V350 L790 320 Z" fill="#dff3fa" ${O}/><path d="M550 330 H800" ${O} stroke-width="12"/>
    <ellipse cx="640" cy="160" rx="34" ry="14" fill="#fff"/><ellipse cx="720" cy="230" rx="30" ry="12" fill="#fff"/>`;
  const teddy = `<g transform="translate(200 690)"><circle cx="-28" cy="-74" r="16" fill="#b98252" ${o}/><circle cx="28" cy="-74" r="16" fill="#b98252" ${o}/><ellipse cx="0" cy="-10" rx="44" ry="40" fill="#b98252" ${O}/><circle cx="0" cy="-60" r="36" fill="#b98252" ${O}/><circle cx="-12" cy="-64" r="5" fill="#3b2e25"/><circle cx="12" cy="-64" r="5" fill="#3b2e25"/><ellipse cx="0" cy="-50" rx="12" ry="9" fill="#e8c9a3"/></g>`;
  const books = `<g transform="translate(866 500)"><rect x="-10" y="-46" width="26" height="46" fill="#7cc46a" ${o}/><rect x="16" y="-56" width="26" height="56" fill="#ffb23f" ${o}/><rect x="42" y="-40" width="26" height="40" fill="#6db3d4" ${o}/></g>`;
  const ball = `<g transform="translate(380 720)"><circle r="34" fill="#fff" ${O}/><path d="M0 -34 C-20 -10 -20 10 0 34 C-10 10 -10 -10 0 -34 Z" fill="#e8463a"/><path d="M-34 -4 C-10 6 10 6 34 -4 C12 14 -12 14 -34 -4 Z" fill="#3a8fd4"/><circle r="34" fill="none" ${O}/></g>`;
  const lamp = `<path d="M60 120 H180 L150 60 H90 Z" fill="#ffd54a" ${O}/><path d="M120 120 V180" ${O}/><ellipse cx="120" cy="200" rx="60" ry="16" fill="#fff4a8" opacity=".6"/>`;
  return svg(
    `${back}${table}
    ${thing("rozetka", socket, `<rect x="96" y="456" width="118" height="118"/>`)}
    ${thing("utyug", iron, `<rect x="320" y="340" width="180" height="126"/>`)}
    ${thing("nozhnicy", scissors, `<rect x="560" y="660" width="140" height="100"/>`)}
    ${thing("tabletki", pills, `<rect x="728" y="428" width="124" height="80"/>`)}
    ${thing("okno", windowOpen, `<rect x="550" y="60" width="340" height="290"/>`)}
    ${thing("mishka", teddy, `<rect x="140" y="580" width="120" height="160"/>`)}
    ${thing("knigi", books, `<rect x="854" y="432" width="86" height="72"/>`)}
    ${thing("myach", ball, `<circle cx="380" cy="720" r="44"/>`)}
    ${thing("lampa", lamp, `<rect x="50" y="50" width="140" height="160"/>`)}`,
    "0 0 1000 800",
  );
}

export const badgeOk = `<g class="pr-badge"><circle r="26" fill="#3fae6a" stroke="#fff" stroke-width="5"/><path d="M-11 0 L-3 9 L12 -9" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
