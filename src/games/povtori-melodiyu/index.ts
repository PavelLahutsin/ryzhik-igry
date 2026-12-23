import { audio } from "../../shared/audio";
import { centre, showTap } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { useStyles } from "../../shared/style";
import { createAutoHint } from "../../shared/autoHint";
import { confetti, hint, praiseWord } from "../../shared/ui";
import { rate } from "../../shared/stars";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { BEAT_MS, KEYS, LEVELS, WORLDS, playNote, type Melody, type MelodyLevel } from "./melodies";

/** A small clear pause so repeated plates (До–До, Ми–Ми–Ми) sound separate. */
const GAP = 60;

/** «Повтори мелодию»: Ryzhik plays a tune on the xylophone, the child repeats it. */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "povtori-melodiyu",
      title: "Повтори мелодию",
      subtitle: "Послушай мелодию и повтори её на ксилофоне",
      levels: LEVELS,
      worlds: WORLDS,
      thumb: (level) =>
        el(
          "span",
          { class: "pm-thumb", attrs: { "aria-hidden": "true" } },
          KEYS.slice(0, level.keys).map((k, i) => el("i", { style: { "--key": k.color, "--h": `${50 + i * 7}%` } })),
        ),
      caption: (level) => `${level.melodies.length} мелодии · ${level.keys === 4 ? "4 пластины" : `${level.keys} пластин`}`,
      play,
    },
    root,
  );
}

function play(stage: HTMLElement, level: MelodyLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  // Round transitions and the cancellable melody playback live in their own
  // scopes: a wrong note or «Послушать ещё» restarts the demo without ever
  // letting two playbacks overlap.
  let roundScope = createScope();
  let demoScope = createScope();
  scope.add(() => {
    roundScope.dispose();
    demoScope.dispose();
  });
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  let round = 0;
  let melody: Melody = level.melodies[0]!;
  let pos = 0;
  let playingDemo = false;
  let transitioning = false;

  const listenBtn = el(
    "button",
    {
      class: "btn btn--play pm-listen",
      attrs: { type: "button" },
      on: {
        click: () => {
          if (transitioning) return;
          audio.unlock();
          audio.play("tap");
          playDemo();
        },
      },
    },
    [el("span", { attrs: { "aria-hidden": "true" }, text: "🔊" }), el("span", { text: "Послушать ещё" })],
  );
  const roundNum = el("span", { class: "pm-round__num", text: "1" });
  const roundLabel = el("span", { class: "pm-round" }, [roundNum, el("span", { text: ` из ${level.melodies.length}` })]);
  const note = el("p", { class: "pm-note", text: "Слушай мелодию…" });
  const song = el("p", { class: "pm-song" });
  const dots = el("div", { class: "pm-dots", attrs: { "aria-hidden": "true" } });
  let dotEls: HTMLElement[] = [];

  const keyEls: HTMLElement[] = [];
  const xylo = el("div", { class: "pm-xylo", style: { "--n": String(level.keys) } });
  KEYS.slice(0, level.keys).forEach((k, i) => {
    const key = el(
      "button",
      {
        class: "pm-key",
        attrs: { type: "button", "data-note": String(i), "aria-label": `Нота ${k.name}` },
        style: { "--key": k.color, "--h": `${64 + i * 6}%` },
        on: { click: () => press(i) },
      },
      [el("span", { class: "pm-key__name", text: k.name })],
    );
    keyEls.push(key);
    xylo.append(key);
  });
  stage.append(el("div", { class: "pm-top" }, [listenBtn, roundLabel]), note, song, dots, xylo);

  scope.listen(window, "keydown", (event) => {
    const e = event as KeyboardEvent;
    // A held key auto-repeats: only a fresh press plays a plate.
    if (e.repeat) return;
    const k = e.key;
    if (k >= "1" && k <= "7") press(Number(k) - 1);
  });

  function buildDots(): void {
    dotEls = melody.notes.map(() => el("i"));
    dots.replaceChildren(...dotEls);
  }

  function clearProgress(): void {
    pos = 0;
    for (const d of dotEls) d.classList.remove("is-done");
    for (const k of keyEls) k.classList.remove("is-playing", "is-hinted");
  }

  /** Plays the melody from the start; cancels any playback still scheduled. */
  function playDemo(): void {
    demoScope.dispose();
    demoScope = createScope();
    playingDemo = true;
    clearProgress();
    xylo.classList.add("is-demo");
    note.textContent = "Слушай мелодию…";
    // Each note starts after the previous beats have passed; its sound and
    // glow last the note's own length minus the little separating pause.
    let at = 0;
    melody.notes.forEach((n, i) => {
      const beatMs = melody.beats[i]! * BEAT_MS;
      const ringMs = Math.max(120, beatMs - GAP);
      demoScope.later(() => {
        const key = keyEls[n]!;
        playNote(n, ringMs / 1000);
        key.classList.add("is-playing");
        demoScope.later(() => key.classList.remove("is-playing"), ringMs);
      }, at);
      at += beatMs;
    });
    demoScope.later(() => {
      playingDemo = false;
      xylo.classList.remove("is-demo");
      note.textContent = "Теперь повтори!";
    }, at + 150);
  }

  function startRound(): void {
    melody = level.melodies[round]!;
    transitioning = false;
    roundNum.textContent = String(round + 1);
    roundLabel.setAttribute("aria-label", `Мелодия ${round + 1} из ${level.melodies.length}`);
    song.textContent = melody.title ? `♪ «${melody.title}»` : "";
    buildDots();
    demoScope.dispose();
    demoScope = createScope();
    playingDemo = true;
    xylo.classList.add("is-demo");
    note.textContent = "Слушай мелодию…";
    demoScope.later(playDemo, 500);
  }

  function roundDone(): void {
    transitioning = true;
    audio.play("sparkle");
    try {
      // A warm До–Ми–Соль chord on the wooden plates, whatever the level's keys.
      audio.xyloChord([KEYS[0]!.freq, KEYS[2]!.freq, KEYS[4]!.freq], 1.2);
    } catch {
      // no AudioContext — the sparkle alone is fine
    }
    const burst = confetti(18);
    stage.append(burst);
    roundScope.later(() => burst.remove(), 2600);
    if (round === level.melodies.length - 1) {
      hint(stage, `${praiseWord()} Все мелодии сыграны!`, 1300);
      roundScope.later(() => api.win(rate(misses, hints)), 900);
      return;
    }
    hint(stage, `${praiseWord()} Дальше — новая мелодия!`, 1300);
    round++;
    roundScope.later(startRound, 1400);
  }

  function press(i: number): void {
    if (i < 0 || i >= level.keys || playingDemo || transitioning) return;
    audio.unlock();
    const key = keyEls[i]!;
    playNote(i);
    if (i === melody.notes[pos]) {
      replayClass(key, "is-hit");
      autoHint.reset();
      dotEls[pos]?.classList.add("is-done");
      pos++;
      if (pos === melody.notes.length) roundDone();
      return;
    }
    misses++;
    replayClass(key, "is-wrong");
    audio.play("boing");
    hint(stage, "Послушай ещё разок!");
    // A wrong note cancels a replay already scheduled by an earlier miss.
    demoScope.dispose();
    demoScope = createScope();
    playingDemo = true;
    clearProgress();
    xylo.classList.add("is-demo");
    note.textContent = "Слушай ещё раз…";
    demoScope.later(playDemo, 600);
  }

  function showHint(): void {
    if (playingDemo || transitioning) return;
    const n = melody.notes[pos];
    if (n === undefined) return;
    const key = keyEls[n]!;
    if (autoHint.recordShown(key)) hints++;
    replayClass(key, "is-hinted");
    playNote(n);
  }
  api.setHint(showHint);
  api.setDemo(() => {
    if (!transitioning) showTap(centre(listenBtn), stage);
  });

  startRound();
  return scope.dispose;
}
