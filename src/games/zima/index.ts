import { audio } from "../../shared/audio";
import { el, replayClass } from "../../shared/dom";
import { goHome, listenGame, navigateGame } from "../../shared/router";
import { useStyles } from "../../shared/style";
import { toolbar } from "../../shared/ui";
import { VOICE_LINES } from "../../shared/voice-lines";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { modes } from "./modes";

export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  const view = el("div", { class: "screen screen--list game--zima" });
  root.append(view);
  const menu = () => navigateGame("zima", "/");
  const stop = listenGame("zima", ([id]) => {
    const mode = modes.find(m => m.id === id);
    if (!mode) {
      view.className = "screen screen--list game--zima";
      view.replaceChildren(toolbar("Зимние игры", goHome), el("div", { class: "zm-grid" }, modes.map(m =>
        el("button", { class: "zm-card", attrs: { type: "button" }, on: { click: () => { audio.unlock(); navigateGame("zima", m.id); } } }, [
          el("span", { class: "zm-card__art", attrs: { "aria-hidden": "true" } }, [
            el("span", { class: "zm-picture", text: m.icon }),
          ]),
          el("b", { class: "zm-card__title", text: m.title }),
        ]))));
      return;
    }
    view.className = "screen screen--play game--zima";
    const build = mode.id === "build";
    let hits = 0;
    const tell = () => { audio.unlock(); audio.say(mode.line); };
    const prompt = el("p", { class: "zm-note", attrs: { "aria-live": "polite" }, text: VOICE_LINES[mode.line] });
    const field = el("div", { class: "zm-field" });
    const counter = el("p", { class: "zm-note", attrs: { role: "status" } });
    const next = el("button", { class: "btn btn--play", attrs: { type: "button" }, text: "↻ Ещё раз", on: { click: () => navigateGame("zima", mode.id) } });
    const target = el("button", { class: build ? "zm-ball" : "zm-runner", attrs: { type: "button", "aria-label": build ? "Снежок" : "Снеговик" }, text: mode.icon });
    // Holding Enter/Space must not fire a tap on every key repeat.
    target.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.repeat) e.preventDefault();
    });
    const update = () => { counter.textContent = "● ".repeat(hits) + "○ ".repeat(3 - hits); };
    const finger = el("span", { class: "zm-finger", text: "👆", attrs: { "aria-hidden": "true" } });
    target.append(finger);
    target.onclick = () => {
      if (hits >= 3) return;
      audio.unlock(); audio.play("pop"); finger.remove(); hits++; update();
      if (build) target.style.fontSize = `${52 + hits * 12}px`;
      else {
        const x = target.offsetLeft + target.offsetWidth / 2;
        field.style.setProperty("--hit-x", `${x}px`);
        replayClass(field, "is-hit");
      }
      if (hits === 3) {
        field.replaceChildren(el("span", { class: "zm-finished", text: "⛄" }));
        prompt.textContent = "Получилось!"; audio.say("v03"); view.append(next); next.focus();
      }
    };
    field.append(target); update();
    view.replaceChildren(toolbar(mode.title, menu, el("button", { class: "btn btn--back", text: "🔊", attrs: { type: "button", "aria-label": "Повтори подсказку" }, on: { click: tell } })), prompt, field, counter);
    audio.say(mode.line, { after: true });
  });
  return () => { stop(); view.remove(); };
}
