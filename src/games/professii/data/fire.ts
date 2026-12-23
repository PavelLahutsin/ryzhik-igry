import type { GuidedLevel } from "../types";

/** «Пожарный спешит на помощь» — the firefighter levels. */
export const fire: GuidedLevel[] = [
  {
    id: "pozhar-dom",
    world: "fire",
    kind: "steps",
    title: "Пожар в домике",
    icon: "water",
    scene: "house-fire",
    voice: "v299",
    tools: ["hose", "water", "ladder", "bucket"],
    steps: [
      { tool: "hose", zone: "hydrant", kind: "use", say: "Подключи шланг к красной колонке с водой.", show: ["hose"], done: "Вода пошла!" },
      { tool: "water", zone: "fire-a", kind: "rub", say: "Туши огонь на крыше! Води струёй по пламени." },
      { tool: "water", zone: "fire-b", kind: "rub", say: "Огонь в левом окошке! Туши!" },
      { tool: "water", zone: "fire-c", kind: "rub", say: "И в правом окошке — последний!", show: ["hearts"] },
    ],
    done: "Огонь потушен! Все целы! Ура пожарным!",
  },
  {
    id: "pozhar-kotik",
    world: "fire",
    kind: "steps",
    title: "Котёнок на дереве",
    icon: "ladder",
    scene: "cat-tree",
    voice: "v300",
    tools: ["ladder", "glove", "milk", "hose"],
    steps: [
      { tool: "ladder", zone: "tree", kind: "use", say: "Поставь лестницу к дереву.", show: ["ladder"] },
      { tool: "glove", zone: "cat", kind: "use", say: "Подай перчатки пожарному. Он снимет котёнка.", show: ["catdown"], done: "Котёнок на земле!" },
      { tool: "milk", zone: "cat", kind: "use", say: "Угости котёнка молочком.", show: ["milk", "hearts", "cathappy"] },
    ],
    done: "Котёнок спасён! Мур-мур!",
  },
  {
    id: "pozhar-les",
    world: "fire",
    kind: "steps",
    title: "Костёр в лесу",
    icon: "bucket",
    scene: "forest-fire",
    voice: "v301",
    tools: ["bucket", "shovel", "hose", "glove"],
    steps: [
      { tool: "bucket", zone: "pond", kind: "use", say: "Поднеси ведёрко к пруду.", show: ["splash"], done: "Полное ведро!" },
      { tool: "bucket", zone: "fire-a", kind: "rub", say: "Заливай костёр водой!" },
      { tool: "bucket", zone: "fire-b", kind: "rub", say: "Огонь в траве! Заливай и его." },
      { tool: "shovel", zone: "embers", kind: "rub", say: "Засыпь угольки песком.", show: ["sand", "hearts"] },
    ],
    done: "Лес спасён! Звери говорят: спасибо!",
  },
];
