import { el } from "./dom";

export function toolbar(title: string, onBack: () => void, extra?: HTMLElement): HTMLElement {
  return el("header", { class: "toolbar" }, [
    el(
      "button",
      {
        class: "btn btn--back",
        attrs: { type: "button", "aria-label": "Назад" },
        on: { click: onBack },
      },
      [el("span", { attrs: { "aria-hidden": "true" }, text: "←" })],
    ),
    el("h1", { class: "toolbar__title", text: title }),
    extra ?? el("span", { class: "toolbar__spacer" }),
  ]);
}
