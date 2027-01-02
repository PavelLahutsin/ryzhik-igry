import { bootWhenReady } from "../shared/preload";
import { audio } from "../shared/audio";
import ryzhikHero from "./ryzhik-hero.webp";
import starPic from "../shared/assets/art/star.webp";
import { el } from "../shared/dom";
import { gameOf, navigate } from "../shared/router";
import { TITLE_VOICE } from "../shared/voice-lines";
import { tipOnce } from "../shared/tips";
import { dailyButton } from "./daily";
import { imgArt, svgNode } from "../shared/svg";
import { freshKey, games, type GameEntry, type Summary } from "../games/registry";
import { loadPlayed, pickToday, type Played } from "../shared/played";
import { pausePrefetch, schedulePrefetch } from "../shared/prefetch";
import { visibleGroups } from "./groups";

let greeted = false;

/** Home menu: one big tile per game with its progress. No ads, no store, no timers. */
export function renderHome(root: HTMLElement): () => void {
  let gone = false;
  // v13: a seasonal entry («Зима») shows only in its season.
  const shown = games.filter((g) => !g.season || g.season());
  // v22: the menu is laid out in themed groups; an empty seasonal group is dropped.
  const grouped = visibleGroups(shown);
  const eager = new Set(grouped.flatMap((g) => g.games).slice(0, 6).map((game) => game.id));
  // v22: the menu button switches only the music. It used to switch off every
  // sound, so a parent who wanted quiet music lost the animals and the voice
  // too. All sounds off stays in «Родителям».
  const soundIcon = el("span", { attrs: { "aria-hidden": "true" }, text: "🎵" });
  const paintSound = (): void => {
    const on = audio.audible;
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Музыка включена" : "Музыка выключена");
    soundBtn.classList.toggle("is-off", !on);
  };
  const soundBtn = el(
    "button",
    {
      class: "btn btn--back home__sound",
      attrs: { type: "button", "aria-label": "Музыка" },
      on: {
        click: () => {
          audio.unlock();
          audio.toggleMenuMusic();
          paintSound();
          audio.play("tap");
        },
      },
    },
    [soundIcon],
  );
  paintSound();
  // Storage is read asynchronously; repaint once it has applied (v21 may have sounds off).
  const soundTimer = window.setTimeout(() => {
    if (!gone) paintSound();
  }, 0);
  const gift = dailyButton((overlay) => view.append(overlay));
  const total = el("span", { class: "home__chip", attrs: { hidden: true } });
  // v13: «Во что поиграем сегодня?» and «Недавно играли» fill in once the progress is read.
  const today = el("section", { class: "home__today", attrs: { hidden: true, "aria-label": "Во что поиграем сегодня?" } });
  const recentRow = el("section", { class: "home__recent", attrs: { hidden: true, "aria-label": "Недавно играли" } });
  const view = el("div", { class: "screen screen--home" }, [
    el("header", { class: "home__head" }, [
      el("img", {
        class: "home__hero",
        attrs: {
          src: ryzhikHero,
          alt: "Лисёнок Рыжик машет лапкой",
          draggable: "false",
          width: "192",
          height: "270",
          decoding: "async",
          fetchpriority: "high",
        },
      }),
      el("div", { class: "home__text" }, [
        el("p", { class: "eyebrow", text: "Лисёнок Рыжик" }),
        el("h1", { class: "title", text: "Игры с Рыжиком" }),
        total,
      ]),
      el("div", { class: "home__tools" }, [gift, soundBtn]),
    ]),
    today,
    recentRow,
    el(
      "main",
      { class: "home__main" },
      grouped.map(({ group, games: list }) =>
        el("section", { class: "home__group", attrs: { "data-group": group.id, "aria-labelledby": `group-${group.id}` } }, [
          el("h2", { class: "home__group-title", attrs: { id: `group-${group.id}` } }, [
            el("span", { class: "home__group-icon", attrs: { "aria-hidden": "true" }, text: group.icon }),
            group.title,
          ]),
          el("div", { class: "home__grid" }, list.map((game) => tile(game, eager.has(game.id)))),
        ]),
      ),
    ),
    el("footer", { class: "home__foot" }, [
      el("span", { text: "Без рекламы и интернета. Прогресс хранится только на этом устройстве." }),
      el(
        "button",
        { class: "btn btn--play home__album", attrs: { type: "button" }, on: { click: () => navigate("/albom") } },
        [svgNode(imgArt(starPic), "home__album-icon"), el("span", { text: "Мои наклейки" })],
      ),
      el("button", {
        class: "btn btn--parent",
        attrs: { type: "button" },
        text: "Для родителей",
        on: { click: () => navigate("/roditelyam") },
      }),
    ]),
  ]);
  root.append(view);
  // Only the fox in the header waits: the tiles below the fold stay lazy on a slow phone.
  const head = view.querySelector<HTMLElement>(".home__head") ?? view;
  const boot = bootWhenReady(head);
  // Game files download later, in small batches, and only on a fast connection.
  void boot.then(() => {
    if (!gone) schedulePrefetch();
  });
  // Ryzhik greets (when his voice is recorded): hello first, then «Выбирай игру!».
  audio.say(greeted ? "v11" : "v01");
  greeted = true;
  let tipTimer: number | undefined;
  const scheduleMusicTip = (): void => {
    tipTimer = window.setTimeout(() => {
      if (!gone && !view.querySelector('[role="dialog"]')) {
        tipOnce("music-button", soundBtn, "Здесь музыка: включить или выключить. Звуки игр остаются");
      }
    }, 1500);
  };
  // «Что нового» (with the release history) loads after the menu is on screen.
  void import("./whats-new")
    .then(({ offerNews }) => {
      if (gone) return;
      if (!offerNews(view, scheduleMusicTip)) scheduleMusicTip();
    })
    .catch(() => {
      if (!gone) scheduleMusicTip();
    });

  let stars = 0;
  const sums = new Map<string, Summary>();
  const playedP = loadPlayed();
  void playedP.then((played) => {
    if (gone) return;
    fillRecent(recentRow, played);
    for (const game of shown) {
      const key = freshKey(game);
      if (key && !played.opened.includes(key)) {
        view.querySelector(`[data-game="${game.id}"] .game-tile__art`)?.append(el("span", { class: "game-tile__new", text: game.fresh!.text }));
      }
    }
  });
  const sumP = shown.map((game) => game.summary());
  const summaries = shown.map((game, i) => sumP[i]!.then((s) => void sums.set(game.id, s)).catch(() => undefined));
  void Promise.all([playedP, Promise.all(summaries)]).then(([played]) => {
    if (gone) return;
    const list = shown.filter((g) => sums.has(g.id)).map((g) => ({ id: g.id, got: sums.get(g.id)!.got, max: sums.get(g.id)!.max }));
    const firstVisit = !played.opened.length && !played.recent.length;
    const choices = firstVisit ? list.filter((g) => ["tapni", "domik", "raskraska"].includes(g.id)) : list;
    const pick = pickToday(choices, played, Math.floor(Date.now() / 86_400_000));
    const game = pick && shown.find((g) => g.id === pick.id);
    if (!game || !pick) return;
    const s = sums.get(game.id)!;
    today.replaceChildren(
      el("p", { class: "home__today-ask", text: "Во что поиграем сегодня?" }),
      el("button", { class: "home__today-card", style: { "--tile": game.color }, attrs: { type: "button" }, on: { click: () => open(game) } }, [
        el("img", { class: game.art.figure ? "is-figure" : "", attrs: { src: game.art.src, alt: "", draggable: "false" } }),
        el("span", { class: "home__today-text" }, [
          el("b", { text: game.title }),
          el("span", { text: pick.why === "new" ? "Ещё не играли — попробуем?" : `${unitLine(s)} — продолжим?` }),
        ]),
        el("span", { class: "home__today-go", attrs: { "aria-hidden": "true" }, text: "▶" }),
      ]),
    );
    today.hidden = false;
  });
  for (const [i, game] of shown.entries()) {
    void Promise.all([sumP[i]!, playedP])
      .then(([summary, played]) => {
        if (gone) return;
        if (summary.unit === "stars") {
          stars += summary.got;
          total.textContent = `★ ${stars}`;
          total.hidden = stars === 0;
        }
        const node = view.querySelector<HTMLElement>(`[data-game="${game.id}"] .game-tile__progress`);
        const hideZero = summary.got === 0 && (summary.unit === "stars" || summary.unit === "finds") && !played.opened.includes(game.id);
        if (node && !hideZero) fillProgress(node, summary);
      })
      .catch(() => undefined);
  }
  return () => {
    gone = true;
    boot.stop();
    pausePrefetch();
    clearTimeout(tipTimer);
    clearTimeout(soundTimer);
    clearTimeout(openTimer);
    view.remove();
  };
}

function fillProgress(node: HTMLElement, summary: Summary): void {
  if (summary.unit === "free") {
    node.replaceChildren();
    return;
  }
  const share = summary.max > 0 ? Math.round((summary.got / summary.max) * 100) : 0;
  node.replaceChildren(
    el("span", { class: "game-tile__bar" }, [el("i", { style: { width: `${share}%` } })]),
    el("span", {
      class: "game-tile__stars",
      text:
        summary.unit === "stars"
          ? `★ ${summary.got}/${summary.max}`
          : summary.unit === "finds"
            ? `✦ ${summary.got}/${summary.max}`
            : `${summary.got}/${summary.max}`,
    }),
  );
  node.setAttribute(
    "aria-label",
    summary.unit === "stars"
      ? `Звёзд: ${summary.got} из ${summary.max}`
      : summary.unit === "finds"
        ? `Найдено: ${summary.got} из ${summary.max}`
        : `Готово картинок: ${summary.got} из ${summary.max}`,
  );
}

/** A tile was tapped and the game is about to open (one tap, not three). */
let opening = 0;
let openTimer = 0;
/** How long the tile shows it was chosen while Ryzhik starts saying the name. */
export const OPEN_DELAY_MS = 650;

/**
 * v22: the tapped tile says the game's name right away (inside the tap, so
 * phones allow the sound), bounces, and the game opens a moment later while
 * the name keeps playing. No second tap needed, so a toddler is never stuck.
 */
function open(game: GameEntry, from?: HTMLElement): void {
  if (opening && Date.now() - opening < 1500) return;
  audio.unlock();
  audio.play("tap");
  const line = TITLE_VOICE[game.id];
  const speaks = Boolean(line && audio.enabled && audio.hasVoice(line));
  if (speaks) audio.say(line!);
  if (!speaks) {
    navigate(`/${game.id}/`);
    return;
  }
  opening = Date.now();
  from?.classList.add("is-opening");
  window.clearTimeout(openTimer);
  openTimer = window.setTimeout(() => {
    openTimer = 0;
    opening = 0;
    if (!gameOf(window.location.hash)) navigate(`/${game.id}/`);
  }, OPEN_DELAY_MS);
}

function unitLine(s: Summary): string {
  return s.unit === "stars" ? `★ ${s.got} из ${s.max}` : s.unit === "finds" ? `Найдено ${s.got} из ${s.max}` : `Готово ${s.got} из ${s.max}`;
}

/** «Недавно играли»: the last games, small, one tap back in. */
function fillRecent(row: HTMLElement, played: Played): void {
  const list = played.recent.map((id) => games.find((g) => g.id === id)).filter((g): g is GameEntry => !!g);
  if (list.length < 2) return;
  row.replaceChildren(
    el("p", { class: "home__recent-title", text: "Недавно играли" }),
    el(
      "div",
      { class: "home__recent-list" },
      list.map((game) =>
        el("button", { class: "home__recent-item", style: { "--tile": game.color }, attrs: { type: "button", "data-recent": game.id }, on: { click: () => open(game) } }, [
          el("img", { class: game.art.figure ? "is-figure" : "", attrs: { src: game.art.src, alt: "", draggable: "false" } }),
          el("span", { text: game.title }),
        ]),
      ),
    ),
  );
  row.hidden = false;
}

function tile(game: GameEntry, eager = false): HTMLElement {
  return el(
    "button",
    {
      class: `game-tile${game.wide ? " game-tile--wide" : ""}`,
      style: { "--tile": game.color },
      attrs: { type: "button", "data-game": game.id, "aria-label": `${game.title}. ${game.note}` },
      on: {
        click: (e: Event) => open(game, e.currentTarget as HTMLElement),
      },
    },
    [
      el("span", { class: "game-tile__art" }, [
        el("img", {
          class: game.art.figure ? "is-figure" : "",
          attrs: {
            src: game.art.src,
            alt: "",
            draggable: "false",
            decoding: "async",
            loading: eager ? "eager" : "lazy",
            width: "480",
            height: "360",
          },
        }),
      ]),
      el("span", { class: "game-tile__body" }, [
        el("span", { class: "game-tile__name", text: game.title }),
        el("span", { class: "game-tile__note", text: game.note }),
        el("span", { class: "game-tile__progress" }),
      ]),
    ],
  );
}
