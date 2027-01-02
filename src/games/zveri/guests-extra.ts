import type { NewLevel } from "./guests-data";

const L = (id: string, title: string, pool: string[], start: number, steps: number, shuffle: boolean, done: string): NewLevel => ({
  id,
  world: "nw-hard",
  title,
  pool,
  start,
  steps,
  shuffle,
  done,
});

/** Extra «Кто новенький?» boards: at least as many animals as the last one. */
export const GUESTS_EXTRA: NewLevel[] = [
  L("nw13", "Снежная полянка", ["penguin", "hare", "owl", "deer", "squirrel", "hedgehog", "bear", "bird", "mouse"], 3, 6, true, "На полянке все в сборе!"),
  L("nw14", "Гости у калитки", ["dog", "cat", "horse", "duck", "frog", "owl", "penguin", "raccoon", "deer", "bird"], 4, 6, true, "У калитки все в сборе!"),
  L("nw15", "Зимний хоровод", ["tiger", "lion", "elephant", "giraffe", "penguin", "owl", "deer", "raccoon", "squirrel", "hare"], 4, 6, true, "Все готовы водить хоровод!"),
];
