import { artImg, hasArt } from "../../shared/art";
import type { Reaction } from "./logic";

/**
 * Reaction faces: shown only once a guest has tasted a dish, so they load
 * on the first feeding, not with the kitchen itself.
 */
const INK = "#3b2e25";
const O = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string): string => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

/** Round face badge next to the guest: shows the reaction even without reading. */
function faceSvg(r: Reaction): string {
  const skin: Record<Reaction, string> = {
    love: "#ffd54a",
    yum: "#ffd54a",
    ok: "#ffe08a",
    yuck: "#a6d96a",
    raw: "#c9e59a",
    sour: "#fff27a",
    spicy: "#ff7a5c",
    burnt: "#b9b4ad",
  };
  const eyes: Record<Reaction, string> = {
    love: `<path d="M30 40 c-6 -8 -16 0 -8 8 l8 8 l8 -8 c8 -8 -2 -16 -8 -8z M70 40 c-6 -8 -16 0 -8 8 l8 8 l8 -8 c8 -8 -2 -16 -8 -8z" fill="#e8463a"/>`,
    yum: `<path d="M24 44 q8 -10 16 0 M60 44 q8 -10 16 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    ok: `<circle cx="34" cy="42" r="5" fill="${INK}"/><circle cx="66" cy="42" r="5" fill="${INK}"/>`,
    yuck: `<path d="M24 36 l14 8 l-14 8 M76 36 l-14 8 l14 8" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    raw: `<circle cx="34" cy="42" r="6" fill="${INK}"/><path d="M58 42 h16" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    sour: `<path d="M22 38 l16 6 M78 38 l-16 6" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M26 46 h12 M62 46 h12" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    spicy: `<circle cx="34" cy="42" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="66" cy="42" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="34" cy="42" r="3" fill="${INK}"/><circle cx="66" cy="42" r="3" fill="${INK}"/>`,
    burnt: `<path d="M26 38 l12 10 M38 38 l-12 10 M62 38 l12 10 M74 38 l-12 10" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`,
  };
  const mouth: Record<Reaction, string> = {
    love: `<path d="M30 62 Q 50 86 70 62 Z" fill="#a3302a" ${O}/>`,
    yum: `<path d="M30 62 Q 50 82 70 62" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M52 70 q8 10 14 -2" fill="#f27aa0" stroke="${INK}" stroke-width="3"/>`,
    ok: `<path d="M36 66 Q 50 72 64 66" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    yuck: `<path d="M28 70 q6 -8 11 0 q6 8 11 0 q6 -8 11 0 q6 8 11 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
    raw: `<path d="M34 64 H66" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M46 64 v10 q6 8 12 0 v-10" fill="#f27aa0" stroke="${INK}" stroke-width="3"/>`,
    sour: `<circle cx="50" cy="68" r="6" fill="none" stroke="${INK}" stroke-width="5"/>`,
    spicy: `<ellipse cx="50" cy="70" rx="14" ry="10" fill="#a3302a" ${O}/><path d="M44 80 q6 14 12 0" fill="#ffc94a"/>`,
    burnt: `<path d="M34 70 Q 50 60 66 70" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`,
  };
  return svg(`<circle cx="50" cy="50" r="44" fill="${skin[r]}" ${O}/>${eyes[r]}${mouth[r]}`);
}

// v29: painted pictures (the svg above stays as the fallback).
export function faceArt(r: Reaction): string {
  return hasArt(`face-${r}`) ? artImg(`face-${r}`) : faceSvg(r);
}
