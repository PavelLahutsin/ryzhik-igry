import { audio } from "../../shared/audio";
import { ABC_META } from "./abc-meta";

// The original words/bukva-* lines demonstrate sounds, not letter names.
const names = "а|бэ|вэ|гэ|дэ|е|ё|жэ|зэ|и|и краткое|ка|эль|эм|эн|о|пэ|эр|эс|тэ|у|эф|ха|цэ|че|ша|ща|твёрдый знак|ы|мягкий знак|э|ю|я".split("|");
export function letterName(ch: string): string {
  return names[ABC_META.findIndex((l) => l.letter === ch.toUpperCase())] ?? ch;
}
export function nameVoice(ch: string): string | undefined {
  const entry = ABC_META.find((l) => l.letter === ch.toUpperCase());
  return entry && `words/name-${entry.file}`;
}

export function sayName(ch: string): void {
  const id = nameVoice(ch);
  if (id && audio.hasVoice(id)) audio.say(id);
  else if (!audio.readLocal(`Буква ${letterName(ch)}`)) audio.say("v155");
}
