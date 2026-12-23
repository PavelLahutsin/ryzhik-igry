/**
 * v23 «Азбука-картинки»: tap a letter — Ryzhik says its sound and a word
 * («М! Мммячик»; Ё, Й, Ю, Я only the word; В and Н are letter plus word; Ь, Ъ a short phrase), and three
 * pictures on that letter show. Astra, brief 24-1/2, with fixes: «Ельник»
 * (the same as «Ель»), «Йод» (medicine), «Йоркширский терьер» (too long, looked
 * like a cat) and «подъёмный мост» dropped; Э got its own file name (it had
 * Е's «bukva-e»). Recorded lines go to public/audio/voice/words/<file>.mp3.
 *
 * The full data (with every picture) is assembled here for the tests and the
 * contact sheet. The level menu uses the light abc-meta.ts instead, and the
 * drawn pictures load lazily from abc-art.ts, so opening «Цифры и буквы»
 * never parses all the inline SVG up front.
 */
import { ABC_META } from "./abc-meta";
import { ABC_ART } from "./abc-art";

export type AbcWord = { word: string; art: string };
export type AbcLetter = { letter: string; say: string; file: string; words: AbcWord[] };

/** "have:<key>": a picture the game already has (see word-art.ts). */
export const ABC: AbcLetter[] = ABC_META.map((l) => ({
  letter: l.letter,
  say: l.say,
  file: l.file,
  words: l.words.map((word) => ({ word, art: ABC_ART[word] ?? `have:${word}` })),
}));

export { FIRST_LETTER_LEVELS, type FirstLetterLevel } from "./first-levels";
