/** The shop props: basket, coin and till. */
import { artImg, hasArt } from "../../../shared/art";
import { INK, O, svg } from "./base";

function basketSvg(): string {
  return svg(
    `<path d="M40 60 C40 10 160 10 160 60" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M40 60 C40 10 160 10 160 60" fill="none" stroke="#c48a4a" stroke-width="6" stroke-linecap="round"/>
    <path d="M14 60 H186 L166 150 H34 Z" fill="#e2a85a" ${O}/><path d="M30 86 H170 M36 114 H164 M70 60 L76 150 M100 60 V150 M130 60 L124 150" stroke="#b77c3a" stroke-width="5"/>`,
    "0 0 200 160",
  );
}

function coinSvg(): string {
  return svg(`<circle cx="50" cy="50" r="40" fill="#ffd54a" ${O}/><circle cx="50" cy="50" r="28" fill="none" stroke="#e0a91a" stroke-width="5"/><path d="M44 36 h14 M50 36 V66 M42 66 h16" stroke="#b07a10" stroke-width="6" stroke-linecap="round"/>`);
}

function tillSvg(): string {
  return svg(
    `<rect x="20" y="70" width="160" height="80" rx="12" fill="#6db3d4" ${O}/><rect x="40" y="20" width="120" height="50" rx="10" fill="#e9eef5" ${O}/><rect x="56" y="32" width="88" height="26" rx="6" fill="#2f3b45"/>
    <rect x="70" y="84" width="60" height="12" rx="6" fill="${INK}"/><g fill="#fff">${[0, 1, 2].map((i) => `<rect x="${44 + i * 40}" y="108" width="30" height="16" rx="4"/>`).join("")}</g>`,
    "0 0 200 160",
  );
}

export const basketArt = (): string => (hasArt("wickerBasket") ? artImg("wickerBasket") : basketSvg());
export const coinArt = (): string => (hasArt("coin") ? artImg("coin") : coinSvg());
export const tillArt = (): string => (hasArt("till") ? artImg("till") : tillSvg());
