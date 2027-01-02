import type { LevelInfo } from "../../shared/levelgame";

/**
 * Lightweight level metadata for the picker and the level list. The heavy
 * scene payloads and art live in per-job chunks loaded on demand; this is
 * all the entry needs to draw the cards and route to a level.
 */
export type LevelMeta = LevelInfo & {
  world: string;
  kind: "steps" | "shop" | "safety";
  icon: string;
};

export const worlds = [
  { id: "doctor", title: "Ветеринар лечит зайку", color: "#6db3d4" },
  { id: "fire", title: "Пожарный спешит на помощь", color: "#e8463a" },
  { id: "shop", title: "Продавец собирает корзинку", color: "#7cc46a" },
  { id: "safety", title: "Спасатель бережёт дом", color: "#ffb23f" },
  { id: "shop2", title: "Новые покупки", color: "#7cc46a" },
];

export const levels: LevelMeta[] = [
  { id: "vrach-zayka", world: "doctor", kind: "steps", title: "Зайка простыл", icon: "thermo" },
  { id: "vrach-kotik", world: "doctor", kind: "steps", title: "Лапка у котёнка", icon: "bandage" },
  { id: "vrach-mishka", world: "doctor", kind: "steps", title: "У Мишутки болит горлышко", icon: "light" },
  { id: "pozhar-dom", world: "fire", kind: "steps", title: "Пожар в домике", icon: "water" },
  { id: "pozhar-kotik", world: "fire", kind: "steps", title: "Котёнок на дереве", icon: "ladder" },
  { id: "pozhar-les", world: "fire", kind: "steps", title: "Костёр в лесу", icon: "bucket" },
  { id: "magazin-1", world: "shop", kind: "shop", title: "За фруктами", icon: "apple" },
  { id: "magazin-2", world: "shop", kind: "shop", title: "Считаем покупки", icon: "pear" },
  { id: "magazin-3", world: "shop", kind: "shop", title: "К празднику", icon: "balloon" },
  { id: "magazin-4", world: "shop", kind: "shop", title: "На пикник", icon: "cup" },
  { id: "magazin-5", world: "shop", kind: "shop", title: "Для зайчат", icon: "carrot" },
  { id: "magazin-6", world: "shop", kind: "shop", title: "На площадку", icon: "ball" },
  { id: "magazin-7", world: "shop", kind: "shop", title: "В кукольное кафе", icon: "cup" },
  { id: "magazin-8", world: "shop", kind: "shop", title: "Для макета города", icon: "house" },
  { id: "dom-kuhnya", world: "safety", kind: "safety", title: "Опасности на кухне", icon: "plita" },
  { id: "dom-komnata", world: "safety", kind: "safety", title: "Опасности в комнате", icon: "rozetka" },
  { id: "magazin-9", world: "shop2", kind: "shop", title: "Яблоки и груша", icon: "apple" },
  { id: "magazin-10", world: "shop2", kind: "shop", title: "Морковка и грибы", icon: "carrot" },
  { id: "magazin-11", world: "shop2", kind: "shop", title: "Шарики, звёздочки и мяч", icon: "balloon" },
  { id: "magazin-12", world: "shop2", kind: "shop", title: "Рыбки и лодочка", icon: "fish" },
  { id: "magazin-13", world: "shop2", kind: "shop", title: "Цветы и листья", icon: "flower" },
  { id: "magazin-14", world: "shop2", kind: "shop", title: "Чашки, вишенки и банан", icon: "cup" },
];
