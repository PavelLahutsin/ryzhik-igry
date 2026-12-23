/**
 * The kitchen backdrop and the table cloth: big drawn scenery, needed only
 * once the kitchen is on screen. Loaded lazily (see index.ts) so the game's
 * first chunk stays small; the guest and the tools appear right away.
 */
const INK = "#3b2e25";
const O = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const S = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const BUNTING = ["#ff8a3d", "#ffc94a", "#7cc46a", "#6db3d4", "#f27aa0", "#9b6cd8"];
const jar = (x: number, y: number, w: number, h: number, fill: string, lid: string, label: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="${fill}" ${S}/>` +
  `<rect x="${x - 2}" y="${y - 7}" width="${w + 4}" height="9" rx="4" fill="${lid}" ${S}/>` +
  `<rect x="${x + 4}" y="${y + h * 0.38}" width="${w - 8}" height="${h * 0.34}" rx="4" fill="#fffcf7" opacity=".9"/>${label}` +
  `<rect x="${x + 4}" y="${y + 4}" width="4" height="${h * 0.3}" rx="2" fill="#fff" opacity=".55"/>`;

/** Kitchen backdrop behind the guest (viewBox 0 0 400 300, sliced to fill). */
export const KITCHEN = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="ktk-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e3"/><stop offset="1" stop-color="#ffe7c2"/></linearGradient>
<linearGradient id="ktk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#d4f0ff"/></linearGradient>
<radialGradient id="ktk-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>
<pattern id="ktk-dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.2" fill="#ffd6a8"/><path d="M21 19 c-2 -3 -6 -1 -4 2 l4 4 l4 -4 c2 -3 -2 -5 -4 -2z" fill="#ffd1c7"/></pattern>
<pattern id="ktk-tile" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#dff3ea"/><rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="#f2fbf6"/><circle cx="12" cy="12" r="2.4" fill="#bfe6d2"/></pattern>
</defs>
<rect width="400" height="300" fill="url(#ktk-wall)"/>
<rect width="400" height="190" fill="url(#ktk-dots)" opacity=".8"/>
<rect y="186" width="400" height="114" fill="url(#ktk-tile)"/>
<path d="M0 186 H400" stroke="#e0b58a" stroke-width="6"/>
<ellipse cx="200" cy="170" rx="150" ry="120" fill="url(#ktk-glow)"/>
<path d="M-10 6 Q 100 34 210 8 Q 310 32 410 6" fill="none" stroke="#c08a52" stroke-width="2.5"/>
${BUNTING.concat(BUNTING)
  .map((c, i) => {
    const x = 6 + i * 34;
    const t = x < 205 ? (x + 21) / 220 : (x - 199) / 200;
    const y = 7 + Math.sin(Math.PI * Math.min(Math.max(t, 0), 1)) * 13;
    return `<path d="M${x} ${y} L ${x + 22} ${y + 1} L ${x + 11} ${y + 22} Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
  })
  .join("")}
<g transform="translate(-34 0)">
<rect x="262" y="40" width="104" height="92" rx="12" fill="url(#ktk-sky)" ${O}/>
<circle cx="340" cy="66" r="13" fill="#ffd54a"/><path d="M334 66 q6 6 12 0" fill="none" stroke="#c07a12" stroke-width="2.5" stroke-linecap="round"/><circle cx="335" cy="61" r="1.8" fill="#c07a12"/><circle cx="345" cy="61" r="1.8" fill="#c07a12"/>
<path d="M276 96 q0 -12 12 -10 q4 -10 16 -4 q10 -2 10 8 q6 2 4 8 h-38 q-6 0 -4 -2z" fill="#fff"/>
<path d="M262 116 q26 -18 52 -4 q26 -16 52 0 v8 q0 12 -12 12 h-80 q-12 0 -12 -12z" fill="#9edc7e"/>
<path d="M314 40 V132 M262 86 H366" stroke="#fffcf7" stroke-width="6"/>
<rect x="262" y="40" width="104" height="92" rx="12" fill="none" ${O}/>
<path d="M248 30 H380" stroke="#c08a52" stroke-width="6" stroke-linecap="round"/>
<path d="M252 32 C 252 70 262 98 282 112 C 270 116 256 112 250 104 Z" fill="#f27aa0" ${S}/>
<path d="M376 32 C 376 70 366 98 346 112 C 358 116 372 112 378 104 Z" fill="#f27aa0" ${S}/>
<path d="M257 46 v40 M262 52 v36 M371 46 v40 M366 52 v36" stroke="#ffd1e0" stroke-width="3" stroke-linecap="round"/>
<rect x="254" y="132" width="120" height="10" rx="5" fill="#e0b58a" ${S}/>
<path d="M300 132 l4 -16 h18 l4 16z" fill="#e8763a" ${S}/>
<path d="M313 116 c-2 -10 -10 -14 -16 -12 c4 6 8 10 16 12z M313 116 c2 -12 10 -16 16 -14 c-4 6 -8 12 -16 14z" fill="#6fbf4a" ${S}/>
<circle cx="313" cy="104" r="6" fill="#ffc94a" ${S}/><circle cx="313" cy="104" r="2.4" fill="#e8763a"/>
</g>
<g transform="translate(30 0)">
<path d="M26 92 H150" stroke="#c08a52" stroke-width="7" stroke-linecap="round"/>
<path d="M40 95 l-4 12 M136 95 l4 12" stroke="#c08a52" stroke-width="5" stroke-linecap="round"/>
${jar(36, 58, 28, 32, "#ffb3a7", "#e8463a", `<circle cx="50" cy="78" r="5" fill="#e8463a"/>`)}
${jar(72, 50, 30, 40, "#cfe9ff", "#6db3d4", `<path d="M80 79 h14" stroke="#6db3d4" stroke-width="3" stroke-linecap="round"/><circle cx="83" cy="73" r="1.8" fill="${INK}"/><circle cx="91" cy="73" r="1.8" fill="${INK}"/>`)}
${jar(110, 62, 26, 28, "#ffe48a", "#f5a623", `<path d="M123 76 c-2 -3 -6 -1 -4 2 l4 4 l4 -4 c2 -3 -2 -5 -4 -2z" fill="#f27aa0"/>`)}
</g>
<g transform="translate(30 0)">
<path d="M50 120 H130" stroke="#9fb3c8" stroke-width="4" stroke-linecap="round"/>
<path d="M66 122 v26" stroke="#c08a52" stroke-width="5" stroke-linecap="round"/><ellipse cx="66" cy="156" rx="9" ry="7" fill="#e3eaf0" ${S}/>
<path d="M90 122 v24" stroke="#c08a52" stroke-width="5" stroke-linecap="round"/><path d="M82 146 h16 v10 q-8 6 -16 0z" fill="#e3eaf0" ${S}/>
<path d="M114 122 v22" stroke="#c08a52" stroke-width="5" stroke-linecap="round"/><path d="M108 144 l12 0 l-2 14 m-4 -14 v14 m-4 -14 l-2 14" fill="none" ${S}/>
</g>
</svg>`;

export const TABLE = `<svg viewBox="0 0 400 80" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
<defs><pattern id="ktk-cloth" width="24" height="16" patternUnits="userSpaceOnUse"><rect width="24" height="16" fill="#fff6e6"/><rect width="12" height="16" fill="#f26b5b" opacity=".55"/><rect width="24" height="8" fill="#f26b5b" opacity=".55"/></pattern></defs>
<rect x="0" y="12" width="400" height="68" fill="url(#ktk-cloth)"/>
<rect x="0" y="12" width="400" height="10" fill="#fff" opacity=".35"/>
<path d="M0 10 H400" stroke="${INK}" stroke-width="4"/>
<path d="M0 72 ${[...Array(20)].map((_, i) => `Q ${i * 20 + 10} 84 ${i * 20 + 20} 72`).join(" ")} V80 H0Z" fill="#e8463a" opacity=".85"/>
</svg>`;
