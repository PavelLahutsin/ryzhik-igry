import type { FeedLevel } from "./feed-data";

const L = (id: string, title: string, animals: string[], foods: string[], extra: string[], ask: string, done: string): FeedLevel => ({
  id,
  world: "feed3",
  title,
  animals,
  foods,
  extra,
  ask,
  done,
});

/** Extra «Кто что ест?» boards: four animals, each treat fits only one. */
export const FEED_EXTRA: FeedLevel[] = [
  L("kf13", "Зимний дворик", ["hare", "dog", "cat", "bird"], ["carrot", "bone", "milk", "seeds"], ["hay", "cheese2"], "Угости зайку, собачку, кошку и птичку!", "Все сыты во дворике!"),
  L("kf14", "У снежной ёлки", ["squirrel", "hedgehog", "bear", "mouse"], ["nut", "apple", "honeyPot", "cheese2"], ["bone", "hay"], "Кто любит орешек, а кто яблочко?", "У ёлки все сыты!"),
  L("kf15", "Тёплый сарай", ["sheep", "horse", "chicken", "piglet"], ["grass", "oats", "grain", "cabbage"], ["bone", "milk"], "Раздай травку, овёс, зёрнышки и капусту!", "В сарае все сыты!"),
  L("kf16", "Ужин для кошки и собачки", ["cat", "dog", "mouse", "bird"], ["fish2", "bone", "cheese2", "seeds"], ["carrot", "hay"], "Что дать кошке? А собачке?", "Кошка и собачка сыты!"),
];
