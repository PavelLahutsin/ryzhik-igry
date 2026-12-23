/** The clinic scene with a patient (zayka, kotik, mishka). */
import { INK, O, o, fx, heart, sparkle, svg, zone } from "./base";

export type PatientKind = "zayka" | "kotik" | "mishka";

const FUR: Record<PatientKind, string> = { zayka: "#f3eee8", kotik: "#ffa552", mishka: "#b98252" };
const LIGHT: Record<PatientKind, string> = { zayka: "#ffffff", kotik: "#ffe0c4", mishka: "#e8c9a3" };

function ears(k: PatientKind, f: string): string {
  if (k === "zayka")
    return `<g transform="rotate(-12 575 230)"><ellipse cx="575" cy="170" rx="32" ry="90" fill="${f}" ${O}/><ellipse cx="575" cy="178" rx="15" ry="62" fill="#f6b8c4"/></g><g transform="rotate(14 665 230)"><ellipse cx="665" cy="170" rx="32" ry="90" fill="${f}" ${O}/><ellipse cx="665" cy="178" rx="15" ry="62" fill="#f6b8c4"/></g>`;
  if (k === "kotik")
    return `<path d="M522 300 L536 182 L606 240 Z" fill="${f}" ${O}/><path d="M540 270 L546 210 L582 240 Z" fill="#ffc6a8"/><path d="M718 300 L704 182 L634 240 Z" fill="${f}" ${O}/><path d="M700 270 L694 210 L658 240 Z" fill="#ffc6a8"/>`;
  return `<circle cx="536" cy="246" r="38" fill="${f}" ${O}/><circle cx="536" cy="246" r="20" fill="#e8c9a3"/><circle cx="704" cy="246" r="38" fill="${f}" ${O}/><circle cx="704" cy="246" r="20" fill="#e8c9a3"/>`;
}

function patient(k: PatientKind): string {
  const f = FUR[k];
  const l = LIGHT[k];
  const whiskers =
    k === "kotik" ? `<path d="M560 372 L512 362 M560 384 L514 392 M680 372 L728 362 M680 384 L726 392" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>` : "";
  return `<g class="pr-patient is-sad">
    ${ears(k, f)}
    <ellipse cx="620" cy="548" rx="125" ry="115" fill="${f}" ${O}/>
    <ellipse cx="620" cy="568" rx="72" ry="72" fill="${l}"/>
    <ellipse cx="506" cy="560" rx="30" ry="56" fill="${f}" ${O} transform="rotate(22 506 560)"/>
    <path d="M708 548 L762 484" stroke="${INK}" stroke-width="60" stroke-linecap="round"/>
    <path d="M708 548 L762 484" stroke="${f}" stroke-width="52" stroke-linecap="round"/>
    <circle cx="764" cy="480" r="16" fill="${l}"/>
    <circle cx="620" cy="330" r="110" fill="${f}" ${O}/>
    <ellipse cx="620" cy="378" rx="52" ry="38" fill="${l}"/>
    ${whiskers}
    <g class="pr-cheeks"><circle cx="562" cy="372" r="18" fill="#ff6b6b" opacity=".55"/><circle cx="678" cy="372" r="18" fill="#ff6b6b" opacity=".55"/></g>
    <g class="pr-eyes"><circle cx="582" cy="318" r="11" fill="${INK}"/><circle cx="586" cy="314" r="3.5" fill="#fff"/><circle cx="658" cy="318" r="11" fill="${INK}"/><circle cx="662" cy="314" r="3.5" fill="#fff"/></g>
    <path class="pr-brow" d="M560 300 L598 288 M680 300 L642 288" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="620" cy="356" rx="12" ry="9" fill="${k === "zayka" ? "#f08aa0" : INK}"/>
    <path class="pr-mouth pr-mouth--sad" d="M600 392 Q620 376 640 392" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>
    <path class="pr-mouth pr-mouth--happy" d="M594 378 Q620 410 646 378 Z" fill="#c94a5a" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <g class="pr-mouth pr-mouth--open"><ellipse cx="620" cy="392" rx="20" ry="24" fill="#8a2f3a" ${o}/><ellipse cx="620" cy="404" rx="11" ry="7" fill="#e8708a"/></g>
  </g>`;
}

function clinic(): string {
  return `<rect width="1000" height="800" fill="#e6f3f6"/>
  <rect y="610" width="1000" height="190" fill="#e2cfb2"/><path d="M0 610 H1000" stroke="${INK}" stroke-width="4" opacity=".15"/>
  <rect x="60" y="80" width="210" height="180" rx="16" fill="#bfe6f5" ${O}/><path d="M165 80 V260 M60 170 H270" stroke="${INK}" stroke-width="4"/>
  <path d="M40 66 H290" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M48 70 C80 140 60 220 44 290 L96 290 C110 200 104 120 96 70 Z M282 70 C250 140 270 220 286 290 L234 290 C220 200 226 120 234 70 Z" fill="#ff9d7a" ${o}/>
  <g transform="translate(880 120)"><circle r="58" fill="#fff" ${O}/><path d="M-14 -38 H14 V-14 H38 V14 H14 V38 H-14 V14 H-38 V-14 H-14 Z" fill="#e8463a"/></g>
  <g transform="translate(150 470)"><rect x="-70" y="-20" width="140" height="140" rx="16" fill="#fff" ${O}/><path d="M-70 30 H70" stroke="${INK}" stroke-width="4"/><rect x="-28" y="-40" width="56" height="24" rx="10" fill="none" ${O}/><path d="M-12 60 H12 M0 48 V72" stroke="#e8463a" stroke-width="8" stroke-linecap="round"/></g>
  <rect x="410" y="300" width="420" height="330" rx="34" fill="#8fc7e8" ${O}/><rect x="440" y="330" width="360" height="40" rx="14" fill="#fff" opacity=".35"/>`;
}

function bedFront(): string {
  return `<rect x="370" y="596" width="500" height="74" rx="22" fill="#fff" ${O}/><rect x="386" y="666" width="22" height="70" rx="6" fill="#8fc7e8" ${O}/><rect x="832" y="666" width="22" height="70" rx="6" fill="#8fc7e8" ${O}/>`;
}

function doctorFx(): string {
  return [
    fx("sweat", `<path d="M552 262 q-10 16 0 22 q10 -6 0 -22 Z M690 256 q-10 16 0 22 q10 -6 0 -22 Z" fill="#9fd3ea" ${o}/>`),
    fx("scratch", `<g data-life="paw"><path d="M744 466 L776 494 M736 480 L766 506 M756 456 L784 480" stroke="#d6303a" stroke-width="5" stroke-linecap="round"/></g>`),
    fx(
      "thermo",
      `<g transform="rotate(-24 636 392)"><rect x="632" y="384" width="120" height="17" rx="8.5" fill="#fff" ${o}/><rect x="650" y="389" width="66" height="7" rx="3.5" fill="#e8463a"/><circle cx="752" cy="392" r="12" fill="#e8463a" ${o}/></g>` +
        `<g transform="translate(830 250)"><rect x="-82" y="-36" width="164" height="66" rx="22" fill="#fff" ${O}/><text x="0" y="10" text-anchor="middle" font-size="38" font-weight="800" font-family="system-ui, sans-serif" fill="#e8463a">38,5°</text></g>`,
    ),
    fx("medicine", `<path d="M580 404 L470 470" stroke="#b0b8c0" stroke-width="12" stroke-linecap="round"/><ellipse cx="596" cy="398" rx="30" ry="16" fill="#e0e4e8" ${o}/><ellipse cx="596" cy="396" rx="19" ry="8" fill="#e8708a"/>`, true),
    fx("blanket", `<path d="M398 534 Q620 486 842 534 L858 668 L382 668 Z" fill="#ffb23f" ${O}/><path d="M420 574 Q620 534 820 574 M410 622 Q620 584 832 622" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>`),
    fx("tea", `<g transform="translate(700 410)"><path d="M-36 -10 H36 V12 C36 40 -36 40 -36 12 Z" fill="#fff" ${O}/><ellipse cx="0" cy="-10" rx="36" ry="7" fill="#c0392b" ${o}/><path d="M-14 -24 q-8 -12 0 -24 M10 -24 q-8 -12 0 -24" fill="none" stroke="#c9b8a3" stroke-width="5" stroke-linecap="round"/></g>`, true),
    fx("honey", `<g transform="translate(700 410)"><path d="M-36 -10 H36 V12 C36 40 -36 40 -36 12 Z" fill="#fff" ${O}/><ellipse cx="0" cy="-10" rx="36" ry="7" fill="#f5a623" ${o}/><path d="M-14 -24 q-8 -12 0 -24 M10 -24 q-8 -12 0 -24" fill="none" stroke="#c9b8a3" stroke-width="5" stroke-linecap="round"/></g>`, true),
    fx("clean", `${sparkle(752, 470, 1.2, "#9fd3ea")}${sparkle(786, 500, 0.8, "#9fd3ea")}${sparkle(730, 500, 0.7, "#9fd3ea")}`, true),
    fx("cream", `<path d="M740 470 C750 456 776 458 782 474 C786 490 760 500 746 492 C736 486 734 478 740 470 Z" fill="#fff" opacity=".85" ${o}/>`, true),
    fx("bandage", `<g transform="rotate(-48 764 482)"><rect x="728" y="464" width="72" height="36" rx="12" fill="#fff" ${O}/><path d="M748 466 V498 M764 466 V498 M780 466 V498" stroke="#e6dccd" stroke-width="3"/></g>`),
    fx("sticker", `<circle cx="620" cy="574" r="34" fill="#fff" ${O}/><path d="M620 548 L627 566 L646 566 L631 578 L637 597 L620 586 L603 597 L609 578 L594 566 L613 566 Z" fill="#ffd54a" ${o}/>`),
    fx("light", `<path d="M470 470 L598 372 L640 410 Z" fill="#fff4a8" opacity=".85"/><g transform="translate(440 486) rotate(-38)"><rect x="-40" y="-14" width="60" height="28" rx="6" fill="#6db3d4" ${O}/><path d="M20 -18 L40 -26 V26 L20 18 Z" fill="#9fd3ea" ${O}/></g>`, true),
    fx("spray", `<circle cx="604" cy="384" r="14" fill="#cfeaf5"/><circle cx="636" cy="378" r="10" fill="#cfeaf5"/><circle cx="620" cy="404" r="12" fill="#cfeaf5"/><circle cx="650" cy="398" r="8" fill="#cfeaf5"/>`, true),
    fx("scarf", `<path d="M528 424 Q620 470 712 424 L720 462 Q620 510 520 462 Z" fill="#e8463a" ${O}/><path d="M652 460 L662 560 L700 556 L688 452" fill="#e8463a" ${O}/><path d="M660 506 L694 502 M662 530 L696 526 M548 438 L556 474 M600 456 L602 490" stroke="#fff" stroke-width="7"/>`),
    fx("hearts", `${heart(560, 150, 1.4)}${heart(690, 128, 1.1)}${heart(800, 190, 1.2)}`, true),
  ].join("");
}

function doctorZones(): string {
  return [
    zone("mouth", `<ellipse cx="620" cy="384" rx="62" ry="48"/>`),
    zone("forehead", `<ellipse cx="620" cy="270" rx="90" ry="50"/>`),
    zone("neck", `<rect x="520" y="434" width="170" height="48" rx="20"/>`),
    zone("paw", `<circle cx="776" cy="466" r="48"/>`),
    zone("body", `<ellipse cx="620" cy="584" rx="170" ry="100"/>`),
  ].join("");
}

export function clinicScene(k: PatientKind): string {
  return svg(`${clinic()}${patient(k)}${bedFront()}${k === "zayka" ? [560, 678].map(x => `<g transform="translate(${x} 600)" pointer-events="none"><ellipse rx="39" ry="27" fill="${FUR.zayka}" ${O}/><ellipse cy="7" rx="19" ry="11" fill="#f5cbd0"/><path d="M-13 -9v4 M0 -12v5 M13 -9v4" stroke="#cb999b" stroke-width="4" stroke-linecap="round"/></g>`).join("") : ""}${doctorFx()}${doctorZones()}`, "0 0 1000 800");
}
