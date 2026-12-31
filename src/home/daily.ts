import { audio } from "../shared/audio";
import { el } from "../shared/dom";
import type { ObjectId } from "../shared/objects";
import { platform } from "../shared/platform";
import { imgArt, svgNode } from "../shared/svg";
import giftboxPic from "../shared/assets/art/giftbox.webp";

// Only the gift pictures load here — not the whole shared art table — so the
// home menu chunk stays small. Each id matches a picture in shared/assets/art.
const GIFT_PICS = import.meta.glob<string>(
  "../shared/assets/art/{apple,ball,balloon,boat,cherry,cup,drop,flower,kite,leaf,mushroom,star,sun,umbrella}.webp",
  { eager: true, import: "default" },
);
const giftPic = (id: ObjectId): string => GIFT_PICS[`../shared/assets/art/${id}.webp`]!;

/**
 * «Подарок дня»: once a day a gift box on the home screen. Inside: a drawn
 * thing and a short line for the season. Nothing to win or lose.
 */
export type Season = "winter" | "spring" | "summer" | "autumn";

export function seasonOf(d: Date): Season {
  const m = d.getMonth();
  if (m === 11 || m <= 1) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "autumn";
}

const GIFTS: Record<Season, Array<[ObjectId, string]>> = {
  winter: [
    ["star", "Зимняя звёздочка — загадай желание!"],
    ["cup", "Тёплый чай с малиной — греет лапки!"],
    ["ball", "Снежок! Только он не тает."],
    ["balloon", "Праздничный шарик — скоро праздник!"],
  ],
  spring: [
    ["flower", "Первый весенний цветочек!"],
    ["drop", "Капель! Уже весна!"],
    ["leaf", "Новый зелёный листик!"],
    ["boat", "Кораблик для весеннего ручейка!"],
  ],
  summer: [
    ["sun", "Солнышко светит — лето!"],
    ["kite", "Воздушный змей — запускай!"],
    ["cherry", "Сладкая вишенка из сада!"],
    ["ball", "Мячик — играем во дворе!"],
  ],
  autumn: [
    ["mushroom", "Грибок из осеннего леса!"],
    ["leaf", "Осенний листик — красивый!"],
    ["umbrella", "Зонтик от осеннего дождика!"],
    ["apple", "Яблочко с яблоньки!"],
  ],
};

export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** The same gift all day; changes from day to day. */
export function giftFor(d: Date): { obj: ObjectId; text: string; season: Season } {
  const season = seasonOf(d);
  const list = GIFTS[season];
  const n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000);
  const [obj, text] = list[((n % list.length) + list.length) % list.length]!;
  return { obj, text, season };
}

const KEY = "daily";

const BOX = imgArt(giftboxPic);

/** A gift button for the home header; hidden once today's gift is opened. */
export function dailyButton(onOpen: (overlay: HTMLElement) => void): HTMLElement {
  const today = dayKey(new Date());
  const btn = el("button", { class: "btn btn--back home__gift", attrs: { type: "button", "aria-label": "Подарок дня", hidden: true } }, [svgNode(BOX, "home__gift-art")]);
  void platform.storage.get<string>(KEY).then((last) => {
    btn.hidden = last === today;
  });
  btn.addEventListener("click", () => {
    btn.hidden = true;
    void platform.storage.set(KEY, today);
    onOpen(giftOverlay(giftFor(new Date())));
  });
  return btn;
}

function giftOverlay(gift: { obj: ObjectId; text: string; season: Season }): HTMLElement {
  audio.play("reveal");
  const close = (): void => {
    audio.play("click");
    overlay.remove();
  };
  const thanks = el("button", { class: "btn btn--play", attrs: { type: "button" }, on: { click: close } }, [el("span", { text: "Спасибо!" })]);
  const overlay = el("div", { class: `gift gift--${gift.season}`, attrs: { role: "dialog", "aria-modal": "true", "aria-label": "Подарок дня" } }, [
    el("div", { class: "gift__card" }, [
      el("p", { class: "gift__title", text: "Подарок дня" }),
      svgNode(imgArt(giftPic(gift.obj)), "gift__art"),
      el("p", { class: "gift__text", text: gift.text }),
      thanks,
    ]),
  ]);
  overlay.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });
  requestAnimationFrame(() => overlay.classList.add("is-open"));
  queueMicrotask(() => {
    if (overlay.isConnected) thanks.focus({ preventScroll: true });
  });
  return overlay;
}
