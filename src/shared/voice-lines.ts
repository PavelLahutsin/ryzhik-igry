/**
 * Recorded voice of Ryzhik and recorded music, both optional. Files go to
 * public/audio/voice/vNN.mp3 and public/audio/music/mNN.mp3 (ids as in
 * prompts/ryzhik-igry-prompts.md). Missing files are fine: the games keep
 * their synthesized sounds and say nothing.
 *
 * The big line tables live in voice-data.ts so they load with the games,
 * not with the home menu.
 */
export { VOICE_LINES, VOICE_WHEN, voiceIdFor } from "./voice-data";
export { PRAISE_LINES, praiseLine } from "./praise";

/** v13: the game's name, said when it opens (when its «Как играть» is not shown). */
export const TITLE_VOICE: Record<string, string> = {
  "domik": "v43",
  "kuhnya": "v44",
  "risovalka": "v45",
  "bukvy": "v46",
  "tochki": "v47",
  "professii": "v48",
  "stroyka": "v49",
  "formy": "v50",
  "tajnaya-kartinka": "v51",
  "mozaika": "v52",
  "sliyanie": "v53",
  "najdi-paru": "v54",
  "teni": "v55",
  "odezhda": "v56",
  "sortirovka": "v57",
  "labirint": "v58",
  "raskraska": "v59",
  "tapni": "v165",
  "stikery": "v61",
  "zima": "v65",
};

/** «Как играть» card of each game: Ryzhik explains. */
export const HOWTO_VOICE: Record<string, string> = {
  "tajnaya-kartinka": "v13",
  mozaika: "v15",
  sliyanie: "v16",
  "najdi-paru": "v18",
  teni: "v19",
  // Своей записи пока нет — v60 «Нажми и послушай!».
  "povtori-melodiyu": "v60",
  // Своей записи пока нет — v60 «Нажми и послушай!».
  "lopni-puzyriki": "v60",
  odezhda: "v20",
  sortirovka: "v22",
  labirint: "v23",
  domik: "v222",
  kuhnya: "v167",
  risovalka: "v28",
  bukvy: "v68",
  tochki: "v29",
  professii: "v30",
  stroyka: "v34",
  formy: "v36",
  tapni: "v166",
  // No own recording yet: Ryzhik's «Нажми и послушай!» fits the sound game.
  "kto-govorit": "v60",
  stikery: "v64",
  zima: "v65",
};

/** Background music per game (m12 is the win jingle). The coloring book keeps its own sounds. */
export const MUSIC_FILES: Record<string, string> = {
  home: "m01",
  "tajnaya-kartinka": "m02",
  labirint: "m02",
  mozaika: "m03",
  "najdi-paru": "m03",
  teni: "m03",
  formy: "m03",
  sortirovka: "m03",
  sliyanie: "m04",
  odezhda: "m05",
  domik: "m06",
  "domik-night": "m07",
  kuhnya: "m08",
  // No professii entry: use its local synth score instead of the former m09.
  stroyka: "m10",
  risovalka: "m11",
  bukvy: "m11",
  tochki: "m11",
  tapni: "m13",
  stikery: "m14",
  zima: "m15",
  /** The short «Передохнём» break between levels (src/shared/toys.ts). */
  break: "m16",
};
export const WIN_JINGLE = "m12";
