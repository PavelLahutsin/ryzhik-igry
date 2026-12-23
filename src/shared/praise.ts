/** The three praise lines, kept apart from the big voice table so the home shell stays small. */
export const PRAISE_LINES = ["v03", "v04", "v10"];

export const PRAISE_TEXT: Record<string, string> = {
  v03: "Ура, получилось!",
  v04: "Отлично получается!",
  v10: "Держи звёздочку!",
};

export function praiseLine(rand: () => number = Math.random, avoid = ""): string {
  // v13: never say the same word the card shows («Ура!» on screen → not «Ура, получилось!»).
  const word = avoid.replace(/[!.,]/g, "").trim().toLowerCase();
  const ok = word ? PRAISE_LINES.filter((id) => !PRAISE_TEXT[id]!.toLowerCase().includes(word)) : PRAISE_LINES;
  const list = ok.length ? ok : PRAISE_LINES;
  return list[Math.floor(rand() * list.length)]!;
}
