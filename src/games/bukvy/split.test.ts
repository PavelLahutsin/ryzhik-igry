/**
 * «Цифры и буквы»: целостность разделённых данных (abc-meta / abc-art /
 * first-levels / abc) и миниатюры меню (thumbs) без загрузки play-модулей.
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from "vitest";

// Флаги взводятся, только если play-модуль действительно запросили. Меню и
// миниатюры не должны тянуть ни trace, ни skolko/play, ни quiz-play.
const h = vi.hoisted(() => ({ loaded: { trace: false, skolko: false, quiz: false } }));
vi.mock("../risovalka/trace", () => {
  h.loaded.trace = true;
  return { play: () => () => {}, thumbArt: () => "" };
});
vi.mock("../skolko/play", () => {
  h.loaded.skolko = true;
  return { playSkolko: () => () => {}, skolkoThumb: () => document.createElement("span"), numberButtonSvg: () => "" };
});
vi.mock("./quiz-play", () => {
  h.loaded.quiz = true;
  return { playQuiz: () => () => {} };
});

import { svgNode } from "../../shared/ui";
import { SKOLKO_LEVELS } from "../skolko/levels";
import { ABC, FIRST_LETTER_LEVELS } from "./abc";
import { ABC_ART } from "./abc-art";
import { ABC_META } from "./abc-meta";
import { allLevels, isQuiz, isSkolko } from "./all";
import { FIRST_LETTER_LEVELS as FIRST_DIRECT } from "./first-levels";
import type { LetterPicture } from "./letters";
import { ABC_LEVELS, FIRST_LEVELS } from "./quiz-levels";
import { glyphThumbArt, quizThumb, skolkoThumb } from "./thumbs";
import { wordArt } from "./word-art";

const ALPHABET = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ".split("");
const NO_EXTERNAL = /http(?!:\/\/www\.w3\.org)/;

describe("abc-meta + abc-art + abc: одно и то же", () => {
  it("ABC_META — 33 буквы по порядку, свои файлы и слова", () => {
    expect(ABC_META.map((l) => l.letter)).toEqual(ALPHABET);
    expect(new Set(ABC_META.map((l) => l.file)).size).toBe(33);
    for (const l of ABC_META) {
      expect(l.file).toMatch(/^bukva-[a-z-]+$/);
      expect(l.words.length, l.letter).toBeGreaterThanOrEqual(l.letter === "Й" || l.letter === "Ъ" ? 1 : 2);
      for (const w of l.words) {
        expect(w.includes(l.letter), `${l.letter} ${w}`).toBe(true);
        if (!"ЪЫЬ".includes(l.letter)) expect(w[0], `${l.letter} ${w}`).toBe(l.letter);
      }
    }
  });

  it("у каждого слова ABC_META есть картинка: рисованная (abc-art) или уже имеющаяся", () => {
    for (const l of ABC_META)
      for (const w of l.words) expect(ABC_ART[w] ?? wordArt(w), `${l.letter} ${w}`).toBeTruthy();
  });

  it("abc-art: только нужные слова, целые SVG без внешнего и опасного", () => {
    const used = new Set(ABC_META.flatMap((l) => l.words));
    for (const [word, svg] of Object.entries(ABC_ART)) {
      expect(used.has(word), `лишняя картинка: ${word}`).toBe(true);
      expect(svg, word).toMatch(/^<svg viewBox="0 0 100 100" xmlns="http:\/\/www\.w3\.org\/2000\/svg">/);
      expect(svg, word).not.toMatch(/<script|<image|<text|href=|url\(|on\w+=|`/i);
      expect(svg, word).not.toMatch(NO_EXTERNAL);
      expect((svg.match(/<g\b/g) ?? []).length, word).toBe((svg.match(/<\/g>/g) ?? []).length);
    }
  });

  it("ABC собран из ABC_META + abc-art без потерь и подмен", () => {
    expect(ABC.length).toBe(ABC_META.length);
    ABC.forEach((l, i) => {
      const m = ABC_META[i]!;
      expect(l.letter).toBe(m.letter);
      expect(l.say).toBe(m.say);
      expect(l.file).toBe(m.file);
      expect(l.words.map((w) => w.word)).toEqual(m.words);
      l.words.forEach((w, j) => {
        expect(w.art).toBe(ABC_ART[m.words[j]!] ?? `have:${m.words[j]}`);
        expect(wordArt(w.art), `${l.letter} ${w.word}`).toBeTruthy();
      });
    });
  });

  it("уровни «Азбука-картинки» ссылаются на сами записи ABC_META и покрывают алфавит", () => {
    expect(ABC_LEVELS.flatMap((l) => l.letters)).toEqual(ABC_META);
    for (const l of ABC_LEVELS) for (const entry of l.letters) expect(ABC_META).toContain(entry);
    expect(ABC_LEVELS.length).toBe(11);
    for (const l of ABC_LEVELS) expect(l.letters.length).toBe(3);
  });

  it("abc.ts отдаёт те же FIRST_LETTER_LEVELS, что и first-levels.ts", () => {
    expect(FIRST_LETTER_LEVELS).toBe(FIRST_DIRECT);
    expect(FIRST_LEVELS.map((l) => l.id)).toEqual(FIRST_DIRECT.map((l) => l.id));
  });
});

describe("миниатюры меню рисуются из данных уровня, без play-модулей", () => {
  it("glyphThumbArt: SVG 200×200, по пути на штрих, цвет чернил и заливка", () => {
    const trace = allLevels.filter((l): l is LetterPicture => !isSkolko(l) && !isQuiz(l));
    expect(trace.length).toBeGreaterThan(0);
    for (const level of trace) {
      const svg = glyphThumbArt(level);
      expect(svg).toMatch(/^<svg viewBox="0 0 200 200" xmlns="http:\/\/www\.w3\.org\/2000\/svg">/);
      expect(svg).not.toMatch(NO_EXTERNAL);
      const node = svgNode(svg, "rv-thumb");
      expect(node.querySelector("svg")?.getAttribute("viewBox")).toBe("0 0 200 200");
      // Штрихи идут после заливки: последние N путей — это штрихи буквы/цифры.
      const all = [...node.querySelectorAll("path")];
      const paths = all.slice(all.length - level.strokes.length);
      expect(paths.length).toBe(level.strokes.length);
      paths.forEach((p, i) => {
        expect(p.getAttribute("d")).toBe(level.strokes[i]);
        expect(p.getAttribute("stroke")).toBe(level.ink);
        expect(p.getAttribute("fill")).toBe("none");
      });
      if (level.fill) expect(svg).toContain(level.fill);
    }
  });

  it("skolkoThumb: «Сколько?» — три вещи, «Где больше/меньше?» — две кучки и знак", () => {
    for (const level of SKOLKO_LEVELS) {
      const box = skolkoThumb(level);
      expect(box.classList.contains("sk-thumb")).toBe(true);
      const pics = box.querySelectorAll(".sk-thumb__i");
      if (level.mode === "count") {
        expect(pics.length).toBe(3);
        expect(box.querySelector(".sk-thumb__vs")).toBeNull();
      } else {
        expect(pics.length).toBe(2);
        expect(box.querySelector(".sk-thumb__vs")?.textContent).toBe(level.want === "more" ? ">" : "<");
      }
      for (const p of pics) expect(p.querySelector("svg, img"), level.id).not.toBeNull();
      checkPictures(box, level.id);
    }
  });

  it("quizThumb: «Азбука» — буквы, «На какую букву?» — картинка и «?»", () => {
    for (const level of [...ABC_LEVELS, ...FIRST_LEVELS]) {
      const box = quizThumb(level);
      if (level.kind === "abc") {
        expect([...box.querySelectorAll(".bq-thumb__l")].map((b) => b.textContent)).toEqual(level.letters.map((l) => l.letter));
        expect(box.querySelector("svg, img")).toBeNull();
      } else {
        expect(box.querySelector(".bq-thumb__l")?.textContent).toBe("?");
        const art = wordArt(level.rounds[0]!.word);
        expect(box.querySelector(".sk-thumb__i") !== null, level.id).toBe(Boolean(art));
      }
      checkPictures(box, level.id);
    }
  });

  it("каждый уровень меню получает миниатюру с целой картинкой, и play-модули не загружены", () => {
    for (const level of allLevels) {
      const node = isSkolko(level) ? skolkoThumb(level) : isQuiz(level) ? quizThumb(level) : svgNode(glyphThumbArt(level), "rv-thumb");
      // «Азбука-картинки» показывает буквы, остальные режимы — картинку.
      if (isQuiz(level) && level.kind === "abc") expect(node.querySelectorAll(".bq-thumb__l").length, level.id).toBe(level.letters.length);
      else expect(node.querySelector("svg, img"), level.id).not.toBeNull();
      checkPictures(node, level.id);
    }
    expect(h.loaded).toEqual({ trace: false, skolko: false, quiz: false });
  });
});

/** Каждая картинка миниатюры — локальная: целой SVG с viewBox или img с местным src. */
function checkPictures(root: Element, id: string): void {
  for (const s of root.querySelectorAll("svg")) {
    expect(s.getAttribute("viewBox"), id).toBeTruthy();
    expect(s.getAttribute("xmlns"), id).toBe("http://www.w3.org/2000/svg");
  }
  for (const img of root.querySelectorAll("img")) {
    const src = img.getAttribute("src") ?? "";
    expect(src.startsWith("/") || src.startsWith("data:"), `${id} ${src}`).toBe(true);
  }
  expect(root.innerHTML, id).not.toMatch(NO_EXTERNAL);
}
