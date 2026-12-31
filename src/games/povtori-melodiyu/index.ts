import { audio } from "../../shared/audio";
import { centre, showTap } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { reducedMotion, useStyles } from "../../shared/style";
import { createAutoHint } from "../../shared/autoHint";
import { confetti, hintStop, praiseWord, svgNode } from "../../shared/ui";
import { rate } from "../../shared/stars";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { BEAT_MS, KEYS, LEVELS, WORLDS, playNote, type Melody, type MelodyLevel } from "./melodies";

/** A small clear pause so repeated plates (До–До, Ми–Ми–Ми) sound separate. */
const GAP = 60;

/** Plate length, % of the deck: low notes lie on the long plates, as on a real xylophone. */
const plateLength = (i: number): number => 100 - i * 6;
/** Height (%) at which the upper rail passes under the peg of plate `i`: plates are centred on the deck. */
const railAt = (i: number): number => 50 - 0.38 * plateLength(i);

const SPEAKER =
  '<svg viewBox="0 0 32 32"><path d="M5 12h6l7-6v20l-7-6H5z" fill="#fff4dc" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path class="pm-wave" d="M22.5 11.5q3.6 4.5 0 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path class="pm-wave" d="M26 8.5q5.6 7.5 0 15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const EAR =
  '<svg viewBox="0 0 32 32"><path d="M9 13a8 8 0 0 1 16 0c0 5-5 6-5.6 10.200C19 26.5 16.8 28.5 14 28.500c-2.5 0-4.2-1.6-4.7-3.8" fill="#ffd9b8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 13.500a4 4 0 0 1 8 0c0 2.5-2.8 3-3.6 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
const MALLET =
  '<svg viewBox="0 0 32 32"><path d="M6 27 19 13" stroke="#b97f47" stroke-width="4.5" stroke-linecap="round"/><circle cx="22" cy="10" r="6.5" fill="#ff8a3d" stroke="currentColor" stroke-width="2.4"/><path d="M19.5 8.500a3.4 3.4 0 0 1 2.6-2" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>';
const STAR =
  '<svg viewBox="0 0 32 32"><path d="m16 4 3.7 7.7 8.3 1.1-6.1 5.9 1.5 8.400L16 23l-7.4 4.1 1.5-8.400L4 12.800l8.3-1.100z" fill="#ffc94a" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>';
/** The two little notes that fly off a plate: a single one and a joined pair. */
const FLYING = [
  '<svg viewBox="0 0 24 24"><path d="M14 3v12.600a4 3.3 0 1 1-2.6-3.100V3z"/><path d="M14 3c.4 3.2 4.4 3.6 4.4 8-1-2.2-2.6-2.7-4.4-2.900z"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M8.5 5.5 20 3v12.800a3.4 2.8 0 1 1-2.3-2.700V7.800l-6.9 1.500v9a3.4 2.8 0 1 1-2.3-2.700z"/></svg>',
];

type Phase = "listen" | "play" | "done";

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
          KEYS.slice(0, level.keys).map((k, i) => el("i", { style: { "--key": k.color, "--h": `${plateLength(i)}%` } })),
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
  let stopHint = (): void => {};
  scope.add(() => {
    stopHint();
    roundScope.dispose();
    demoScope.dispose();
  });
  const say = (text: string, ms?: number): void => {
    stopHint();
    stopHint = hintStop(stage, text, ms);
  };
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  const calm = reducedMotion();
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
    [svgNode(SPEAKER, "pm-listen__icon"), el("span", { text: "Послушать ещё" })],
  );
  const roundNum = el("span", { class: "pm-round__num", text: "1" });
  const roundLabel = el("span", { class: "pm-round" }, [roundNum, el("span", { text: ` из ${level.melodies.length}` })]);
  const note = el("p", { class: "pm-note", text: "Слушай мелодию…" });
  const song = el("p", { class: "pm-song" });
  const dots = el("div", { class: "pm-dots", attrs: { "aria-hidden": "true" } });
  let dotEls: HTMLElement[] = [];

  const keyEls: HTMLElement[] = [];
  const xylo = el("div", { class: "pm-xylo", attrs: { "data-keys": String(level.keys) }, style: { "--n": String(level.keys) } });
  // Two decks lie side by side as one instrument; on a narrow phone, where all
  // the plates would not fit at a finger's width, they stand one above the other.
  const split = Math.ceil(level.keys / 2);
  const decks = [
    { from: 0, count: split },
    { from: split, count: level.keys - split },
  ].map(({ from, count }) =>
    el("div", {
      class: "pm-deck",
      style: {
        "--count": String(count),
        "--r0": `${railAt(from - 0.5)}%`,
        "--r1": `${railAt(from + count - 0.5)}%`,
        "--own-r0": `${railAt(-0.5)}%`,
        "--own-r1": `${railAt(count - 0.5)}%`,
      },
    }),
  );
  xylo.append(...decks);
  KEYS.slice(0, level.keys).forEach((k, i) => {
    const key = el(
      "button",
      {
        class: "pm-key",
        attrs: { type: "button", "data-note": String(i), "aria-label": `Нота ${k.name}` },
        style: { "--key": k.color, "--h": `${plateLength(i)}%`, "--own-h": `${plateLength(i < split ? i : i - split)}%` },
        on: { click: () => press(i) },
      },
      [el("span", { class: "pm-key__name", text: k.name })],
    );
    keyEls.push(key);
    decks[i < split ? 0 : 1]!.append(key);
  });
  const cue = el("div", { class: "pm-cue" }, [
    el("div", { class: "pm-state" }, [
      svgNode(EAR, "pm-state__icon pm-state__icon--listen"),
      svgNode(MALLET, "pm-state__icon pm-state__icon--play"),
      svgNode(STAR, "pm-state__icon pm-state__icon--done"),
      note,
    ]),
    song,
  ]);
  const board = el("div", { class: "pm-board" }, [el("div", { class: "pm-top" }, [listenBtn, roundLabel, cue]), dots, xylo]);
  stage.append(board);

  /** Whose turn it is, told by picture and colour as well as by words. */
  function setPhase(phase: Phase, text: string): void {
    board.dataset.phase = phase;
    xylo.classList.toggle("is-demo", phase === "listen");
    note.textContent = text;
    markNext();
  }

  /** Rings the bead of the note to play now; only while it is the child's turn. */
  function markNext(): void {
    dotEls.forEach((d, i) => d.classList.toggle("is-next", board.dataset.phase === "play" && i === pos));
  }

  /** Little notes fly off a plate; nothing is drawn when less motion is asked for. */
  function flyNotes(key: HTMLElement, count: number): void {
    if (calm) return;
    const burst = el(
      "span",
      { class: "pm-fly", attrs: { "aria-hidden": "true" } },
      Array.from({ length: count }, (_, i) => {
        const node = svgNode(FLYING[i % FLYING.length]!, "pm-fly__note");
        node.style.setProperty("--dx", `${(i - (count - 1) / 2) * 26}px`);
        node.style.setProperty("--tilt", `${(i % 2 ? 1 : -1) * (12 + i * 4)}deg`);
        node.style.setProperty("--wait", `${i * 70}ms`);
        return node;
      }),
    );
    key.append(burst);
    scope.later(() => burst.remove(), 1150);
  }

  scope.listen(window, "keydown", (event) => {
    const e = event as KeyboardEvent;
    // A held key auto-repeats: only a fresh press plays a plate.
    if (e.repeat) return;
    const k = e.key;
    if (k >= "1" && k <= "7") press(Number(k) - 1);
  });

  function buildDots(): void {
    dotEls = melody.notes.map((n) => el("i", { style: { "--key": KEYS[n]!.color } }));
    dots.replaceChildren(...dotEls);
  }

  function clearProgress(): void {
    pos = 0;
    for (const d of dotEls) d.classList.remove("is-done", "is-now");
    for (const k of keyEls) k.classList.remove("is-playing", "is-hinted");
  }

  /** Plays the melody from the start; cancels any playback still scheduled. */
  function playDemo(): void {
    demoScope.dispose();
    demoScope = createScope();
    playingDemo = true;
    clearProgress();
    setPhase("listen", "Слушай мелодию…");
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
        dotEls[i]?.classList.add("is-now");
        flyNotes(key, 1);
        demoScope.later(() => {
          key.classList.remove("is-playing");
          dotEls[i]?.classList.remove("is-now");
        }, ringMs);
      }, at);
      at += beatMs;
    });
    demoScope.later(() => {
      playingDemo = false;
      setPhase("play", "Теперь повтори!");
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
    setPhase("listen", "Слушай мелодию…");
    demoScope.later(playDemo, 500);
  }

  function roundDone(): void {
    transitioning = true;
    setPhase("done", "Получилось!");
    [...new Set(melody.notes)].forEach((n) => flyNotes(keyEls[n]!, 2));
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
      say(`${praiseWord()} Все мелодии сыграны!`, 1300);
      roundScope.later(() => api.win(rate(misses, hints)), 900);
      return;
    }
    say(`${praiseWord()} Дальше — новая мелодия!`, 1300);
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
      flyNotes(key, 3);
      dotEls[pos]?.classList.add("is-done");
      pos++;
      if (pos === melody.notes.length) roundDone();
      else markNext();
      return;
    }
    misses++;
    replayClass(key, "is-wrong");
    audio.play("boing");
    say("Послушай ещё разок!");
    // A wrong note cancels a replay already scheduled by an earlier miss.
    demoScope.dispose();
    demoScope = createScope();
    playingDemo = true;
    clearProgress();
    setPhase("listen", "Слушай ещё раз…");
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

  // In the background the tune goes quiet. On return the child hears it again from the start.
  let replayOnShow = false;
  scope.listen(document, "visibilitychange", () => {
    if (document.hidden) {
      if (!playingDemo || transitioning) return;
      replayOnShow = true;
      demoScope.dispose();
      demoScope = createScope();
      clearProgress();
      setPhase("listen", "Слушай мелодию…");
      return;
    }
    if (!replayOnShow || transitioning) return;
    replayOnShow = false;
    playDemo();
  });

  startRound();
  return scope.dispose;
}
