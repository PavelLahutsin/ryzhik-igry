import { OBJECTS } from "../../shared/objects";
import { INGREDIENT_ART } from "../kuhnya/art";

// Each picture is one countable thing. Use the existing isolated noun clips.
export const things = [
  { art: OBJECTS.apple.svg, voice: "v176", text: "Одно яблоко!" },
  { art: OBJECTS.star.svg, voice: "v129", text: "Две звёздочки!" },
  { art: OBJECTS.banana.svg, voice: "v178", text: "Три банана!" },
  { art: OBJECTS.carrot.svg, voice: "v180", text: "Четыре морковки!" },
  { art: OBJECTS.pear.svg, voice: "v177", text: "Пять груш!" },
  { art: OBJECTS.mushroom.svg, voice: "v183", text: "Шесть грибочков!" },
  { art: INGREDIENT_ART.lemon, voice: "v188", text: "Семь лимонов!" },
  { art: OBJECTS.fish.svg, voice: "v184", text: "Восемь рыбок!" },
  { art: INGREDIENT_ART.tomato, voice: "v181", text: "Девять помидоров!" },
];
