/** The firefighter scenes: house fire, kitten in a tree, forest camp fire. */
import { INK, O, o, fx, heart, sparkle, svg, zone } from "./base";

function sky(ground = "#8fd06f"): string {
  return `<defs><linearGradient id="pr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd8f2"/><stop offset="1" stop-color="#e3f5fb"/></linearGradient></defs>
  <rect width="1000" height="800" fill="url(#pr-sky)"/><circle cx="110" cy="100" r="46" fill="#ffd54a"/>
  <g fill="#fff"><ellipse cx="330" cy="110" rx="70" ry="26"/><ellipse cx="380" cy="94" rx="44" ry="28"/><ellipse cx="760" cy="80" rx="60" ry="22"/></g>
  <path d="M0 610 Q250 584 500 604 T1000 596 V800 H0 Z" fill="${ground}"/>`;
}

function flame(id: string, x: number, y: number, s: number): string {
  return `<g class="pr-fire" data-life="${id}" transform="translate(${x} ${y}) scale(${s})"><g class="pr-fire__body">
    <path d="M0 0 C-58 0 -64 -52 -40 -86 C-34 -60 -20 -58 -18 -70 C-22 -104 0 -130 12 -150 C14 -114 52 -100 48 -56 C58 -66 60 -78 58 -86 C82 -54 66 0 0 0 Z" fill="#f04a2a" ${O}/>
    <path d="M0 -6 C-36 -6 -40 -40 -22 -60 C-14 -44 -4 -48 -4 -60 C2 -80 16 -90 20 -100 C24 -70 44 -56 36 -30 C34 -14 22 -6 0 -6 Z" fill="#ff9d2a"/>
    <path d="M2 -10 C-16 -10 -18 -30 -6 -42 C0 -34 6 -40 8 -50 C18 -40 24 -26 18 -18 C14 -12 10 -10 2 -10 Z" fill="#ffe066"/>
  </g><g class="pr-fire__smoke"><circle cx="-10" cy="-40" r="22" fill="#b8bec6"/><circle cx="14" cy="-70" r="18" fill="#cfd4da"/><circle cx="-4" cy="-100" r="14" fill="#e2e6ea"/></g></g>`;
}

function truck(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
    <rect x="0" y="40" width="290" height="110" rx="14" fill="#e8463a" ${O}/>
    <path d="M290 70 H350 L384 112 V150 H290 Z" fill="#e8463a" ${O}/><path d="M300 80 H344 L366 110 H300 Z" fill="#cdeefb" ${o}/>
    <path d="M20 26 L260 26 M20 6 L260 6 M40 6 V26 M80 6 V26 M120 6 V26 M160 6 V26 M200 6 V26 M240 6 V26" stroke="#b0b8c0" stroke-width="8" stroke-linecap="round"/>
    <rect x="22" y="66" width="70" height="44" rx="8" fill="#ffd54a" ${o}/><rect x="110" y="66" width="70" height="44" rx="8" fill="#ffd54a" ${o}/><rect x="198" y="66" width="70" height="44" rx="8" fill="#ffd54a" ${o}/>
    <rect x="0" y="120" width="384" height="12" fill="#fff" opacity=".7"/>
    <circle cx="70" cy="152" r="32" fill="${INK}"/><circle cx="70" cy="152" r="12" fill="#b0b8c0"/><circle cx="310" cy="152" r="32" fill="${INK}"/><circle cx="310" cy="152" r="12" fill="#b0b8c0"/>
    <rect class="pr-siren pr-siren--a" x="304" y="54" width="22" height="16" rx="5" fill="#3a8fd4" ${o}/><rect class="pr-siren pr-siren--b" x="330" y="54" width="22" height="16" rx="5" fill="#e8463a" ${o}/>
  </g>`;
}

export function houseFireScene(): string {
  const house = `<rect x="560" y="380" width="320" height="250" fill="#ffe0a8" ${O}/>
    <path d="M526 396 L720 220 L914 396 Z" fill="#e8463a" ${O}/>
    <rect x="596" y="440" width="96" height="84" rx="8" fill="#9fd3ea" ${O}/><path d="M644 440 V524 M596 482 H692" stroke="${INK}" stroke-width="4"/>
    <rect x="756" y="440" width="96" height="84" rx="8" fill="#9fd3ea" ${O}/><path d="M804 440 V524 M756 482 H852" stroke="${INK}" stroke-width="4"/>
    <rect x="694" y="540" width="56" height="90" rx="6" fill="#9a6a3a" ${O}/>
    <g class="pr-soot" data-soot="fire-a"><ellipse cx="660" cy="320" rx="50" ry="22" fill="${INK}" opacity=".25"/></g>
    <g class="pr-soot" data-soot="fire-b"><ellipse cx="644" cy="450" rx="44" ry="16" fill="${INK}" opacity=".25"/></g>
    <g class="pr-soot" data-soot="fire-c"><ellipse cx="804" cy="450" rx="44" ry="16" fill="${INK}" opacity=".25"/></g>`;
  const hydrant = `<g transform="translate(470 690)"><rect x="-22" y="-60" width="44" height="64" rx="10" fill="#e8463a" ${O}/><rect x="-32" y="-44" width="64" height="16" rx="6" fill="#c9302c" ${o}/><path d="M-22 -60 C-22 -84 22 -84 22 -60" fill="#e8463a" ${O}/><rect x="-30" y="2" width="60" height="12" rx="4" fill="#c9302c" ${o}/></g>`;
  const hose = fx("hose", `<path d="M316 690 C360 760 420 760 448 666" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M316 690 C360 760 420 760 448 666" fill="none" stroke="#e9cf7a" stroke-width="14" stroke-linecap="round"/>`);
  return svg(
    `${sky()}<path d="M0 700 H1000" stroke="#c9b8a3" stroke-width="60" opacity=".55"/>${house}${flame("fire-a", 660, 330, 1)}${flame("fire-b", 644, 486, 0.8)}${flame("fire-c", 804, 486, 0.8)}${truck(-40, 560)}${hydrant}${hose}
    ${fx("hearts", `${heart(640, 200, 1.3)}${heart(780, 170, 1.1)}`, true)}
    ${zone("hydrant", `<circle cx="470" cy="660" r="66"/>`)}${zone("fire-a", `<circle cx="660" cy="270" r="84"/>`)}${zone("fire-b", `<circle cx="644" cy="450" r="66"/>`)}${zone("fire-c", `<circle cx="804" cy="450" r="66"/>`)}`,
    "0 0 1000 800",
  );
}

function kitten(): string {
  const f = "#9aa3ad";
  return `<path d="M30 40 C70 40 74 0 60 -10" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M30 40 C70 40 74 0 60 -10" fill="none" stroke="${f}" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="0" cy="40" rx="40" ry="32" fill="${f}" ${O}/>
    <path d="M-34 -10 L-30 -58 L-4 -34 Z M34 -10 L30 -58 L4 -34 Z" fill="${f}" ${O}/>
    <circle cx="0" cy="-8" r="38" fill="${f}" ${O}/>
    <circle cx="-14" cy="-12" r="6" fill="${INK}"/><circle cx="14" cy="-12" r="6" fill="${INK}"/><ellipse cx="0" cy="2" rx="6" ry="4" fill="#f08aa0"/>
    <path class="pr-mouth pr-mouth--sad" d="M-8 16 Q0 8 8 16" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path class="pr-mouth pr-mouth--happy" d="M-10 10 Q0 22 10 10" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-20 4 L-44 0 M-20 10 L-42 14 M20 4 L44 0 M20 10 L42 14" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`;
}

function ladderArt(): string {
  const a = { x: 470, y: 760 };
  const b = { x: 700, y: 300 };
  const off = 46;
  let rungs = "";
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    rungs += `<path d="M${x} ${y} L${x + off} ${y + 10}" stroke="#c9302c" stroke-width="9" stroke-linecap="round"/>`;
  }
  return `<path d="M${a.x} ${a.y} L${b.x} ${b.y} M${a.x + off} ${a.y + 10} L${b.x + off} ${b.y + 10}" stroke="${INK}" stroke-width="14" stroke-linecap="round"/><path d="M${a.x} ${a.y} L${b.x} ${b.y} M${a.x + off} ${a.y + 10} L${b.x + off} ${b.y + 10}" stroke="#b0b8c0" stroke-width="7" stroke-linecap="round"/>${rungs}`;
}

export function catTreeScene(): string {
  const tree = `<path d="M600 700 C610 560 600 420 610 300 L670 300 C680 420 670 560 690 700 Z" fill="#9a6a3a" ${O}/>
    <path d="M660 330 C720 300 760 300 820 290" stroke="${INK}" stroke-width="28" stroke-linecap="round"/><path d="M660 330 C720 300 760 300 820 290" stroke="#9a6a3a" stroke-width="20" stroke-linecap="round"/>
    <g fill="#5fae4e" ${O}><circle cx="560" cy="210" r="110"/><circle cx="720" cy="160" r="120"/><circle cx="850" cy="230" r="90"/><circle cx="660" cy="250" r="90"/></g>
    <g fill="#7cc46a"><circle cx="540" cy="190" r="60"/><circle cx="720" cy="130" r="64"/><circle cx="850" cy="210" r="44"/></g>
    <g fill="#e8463a"><circle cx="600" cy="150" r="10"/><circle cx="790" cy="110" r="10"/><circle cx="880" cy="250" r="10"/><circle cx="520" cy="250" r="10"/></g>`;
  return svg(
    `${sky()}${tree}${truck(-60, 560)}${fx("ladder", ladderArt())}
    <g class="pr-kitten is-sad"><g transform="translate(780 236)">${kitten()}</g></g>
    ${fx("milk", `<g transform="translate(470 700)"><path d="M-50 -10 H50 C48 16 30 26 0 26 C-30 26 -48 16 -50 -10 Z" fill="#6db3d4" ${O}/><ellipse cx="0" cy="-10" rx="50" ry="10" fill="#fff" ${o}/></g>`)}
    ${fx("hearts", `${heart(540, 520, 1.2)}${heart(620, 480, 1)}${heart(460, 470, 0.9)}`, true)}
    ${zone("tree", `<rect x="560" y="260" width="140" height="440" rx="40"/>`)}
    <g class="pr-kitten-zone">${zone("cat", `<circle cx="780" cy="236" r="78"/>`)}</g>`,
    "0 0 1000 800",
  );
}

export function forestFireScene(): string {
  const firs = [120, 300, 860, 980]
    .map((x, i) => `<g transform="translate(${x} ${430 + (i % 2) * 30})"><path d="M0 -190 L70 -60 H40 L90 40 H-90 L-40 -60 H-70 Z" fill="#3f8f4a" ${O}/><rect x="-12" y="40" width="24" height="40" fill="#9a6a3a" ${o}/></g>`)
    .join("");
  const camp = `<g transform="translate(600 600)"><ellipse cx="0" cy="20" rx="90" ry="26" fill="#c9b8a3" opacity=".6"/>
    <g fill="#9aa3ad" ${o}><ellipse cx="-70" cy="16" rx="22" ry="16"/><ellipse cx="-30" cy="30" rx="22" ry="16"/><ellipse cx="20" cy="32" rx="22" ry="16"/><ellipse cx="66" cy="18" rx="22" ry="16"/></g>
    <path d="M-50 10 L50 -10 M-50 -10 L50 10" stroke="#7a4a2a" stroke-width="16" stroke-linecap="round"/>
    <g class="pr-embers" data-life="embers"><circle cx="-20" cy="2" r="9" fill="#ff7a2a"/><circle cx="10" cy="-2" r="8" fill="#ffb23f"/><circle cx="30" cy="6" r="7" fill="#ff7a2a"/><circle cx="-4" cy="10" r="6" fill="#e8463a"/></g>
    <g class="pr-sand"><ellipse cx="0" cy="2" rx="62" ry="24" fill="#e2c58e" ${o}/></g></g>`;
  return svg(
    `${sky("#7cc46a")}${firs}<ellipse cx="190" cy="690" rx="170" ry="62" fill="#6db3d4" ${O}/><ellipse cx="150" cy="676" rx="70" ry="16" fill="#fff" opacity=".5"/>
    ${camp}${flame("fire-a", 600, 600, 1.05)}${flame("fire-b", 840, 690, 0.75)}
    ${fx("splash", `${sparkle(150, 640, 1.4, "#fff")}${sparkle(230, 660, 1, "#fff")}${sparkle(200, 620, 0.8, "#fff")}`, true)}
    ${fx("hearts", `${heart(520, 300, 1.2)}${heart(640, 260, 1)}${heart(760, 300, 1.2)}`, true)}
    ${zone("pond", `<ellipse cx="190" cy="690" rx="180" ry="80"/>`)}${zone("embers", `<ellipse cx="600" cy="620" rx="100" ry="38"/>`)}${zone("fire-a", `<circle cx="600" cy="505" r="75"/>`)}${zone("fire-b", `<circle cx="840" cy="640" r="70"/>`)}`,
    "0 0 1000 800",
  );
}
