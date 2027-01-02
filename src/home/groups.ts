/**
 * v22: тематические группы главной страницы («Зимние игры», «Домашние дела»…).
 * Только лёгкие данные и порядок показа — ни картинок, ни таблиц уровней,
 * чтобы стартовый бандл остался тонким (см. bundle.test.ts).
 */
import type { GameEntry } from "../games/registry";

export type HomeGroup = {
  id: string;
  title: string;
  /** Маленькая иконка-эмодзи рядом с названием (aria-hidden). */
  icon: string;
  /** Игры группы в порядке показа на главной. */
  games: readonly string[];
};

export const HOME_GROUPS: readonly HomeGroup[] = [
  { id: "zima-group", title: "Зимние игры", icon: "❄️", games: ["zima"] },
  { id: "domashnie", title: "Домашние дела", icon: "🏠", games: ["domik", "kuhnya", "odezhda", "professii", "stroyka", "sliyanie"] },
  { id: "umniki", title: "Умницы и умники", icon: "🧩", games: ["mozaika", "bukvy", "formy", "najdi-paru", "teni", "sortirovka", "labirint", "tajnaya-kartinka"] },
  { id: "tvorchestvo", title: "Творчество", icon: "🎨", games: ["raskraska", "risovalka", "tochki", "stikery"] },
  { id: "muzyka", title: "Музыка и звуки", icon: "🎶", games: ["tapni", "kto-govorit", "povtori-melodiyu", "lopni-puzyriki"] },
];

export type ShownGroup = { group: HomeGroup; games: GameEntry[] };

/**
 * Непустые группы в порядке HOME_GROUPS. Сезонная игра вне сезона не попадает
 * в `shown`, и её группа целиком исчезает с главной (пустых заголовков нет).
 */
export function visibleGroups(shown: readonly GameEntry[]): ShownGroup[] {
  const byId = new Map(shown.map((game) => [game.id, game]));
  const out: ShownGroup[] = [];
  for (const group of HOME_GROUPS) {
    const games = group.games.map((id) => byId.get(id)).filter((game): game is GameEntry => Boolean(game));
    if (games.length) out.push({ group, games });
  }
  return out;
}
