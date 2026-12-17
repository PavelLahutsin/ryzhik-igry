import { el } from "../shared/dom";
import { SHELL_PREFIX } from "../shared/platform/web";
import { normalizeProgress } from "../shared/progress";
import { releases } from "./releases";

const KEY = `${SHELL_PREFIX}whats-new`;
const current = releases[0].version;

// Only on migration. Read before any asynchronous tile summaries: opening a
// game or the daily gift must never race a late popup. Empty saves are common.
function hasProgress(): boolean {
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const name = key.startsWith(SHELL_PREFIX) ? key.slice(SHELL_PREFIX.length) : "";
    const progress = key === "ryzhik-kartinka:progress" || name.endsWith(":progress");
    if (!progress && !name.endsWith(":found") && name !== "stikery:picture" && key !== "ryzhik:progress") continue;
    try {
      const data = JSON.parse(localStorage.getItem(key) ?? "null");
      if (progress && Object.keys(normalizeProgress(data).stars).length) return true;
      if (name.endsWith(":found") && Array.isArray(data) && data.some((id) => typeof id === "string" && id)) return true;
      if (name === "stikery:picture" && Array.isArray(data?.items) && data.items.length) return true;
      if (key === "ryzhik:progress" && (data?.stars > 0 || Object.values(data?.pictures ?? {}).some(
        (p) => p && typeof p === "object" && "status" in p && (p.status === "draft" || p.status === "done"),
      ))) return true;
    } catch { /* One unreadable save must not hide the others. */ }
  }
  return false;
}

function seenVersion(): number | null {
  const raw = localStorage.getItem(KEY);
  const n = Number(raw);
  return raw?.trim() && Number.isSafeInteger(n) && n >= 0 ? n : null;
}

function remember(): void {
  try {
    if ((seenVersion() ?? -1) < current) localStorage.setItem(KEY, String(current));
  } catch { /* Storage can be disabled. Closing the dialog must still work. */ }
}

/** Return true if the home screen should defer its music tip until dismissal. */
export function offerNews(view: HTMLElement, onDismiss: () => void): boolean {
  let seen: number | null;
  try {
    seen = seenVersion();
    if (seen !== null && seen >= current) return false;
    if (seen === null && !hasProgress()) {
      remember();
      return false;
    }
  } catch { return false; }
  showNews(view, onDismiss, seen ?? 0);
  return true;
}

/** Parent settings show the full history. Removing the owning screen is not an acknowledgement. */
export function showNews(view: HTMLElement, onDismiss?: () => void, after = 0): void {
  if (view.querySelector(".whats-new")) return;
  const previous = document.activeElement;
  const dismiss = (): void => {
    if (!dialog.isConnected) return;
    remember();
    dialog.close?.();
    dialog.remove();
    if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    onDismiss?.();
  };
  const ok = el("button", { class: "btn btn--play", text: "Понятно", attrs: { type: "button" }, on: { click: dismiss } });
  const dialog = el("dialog", { class: "whats-new", attrs: { "aria-labelledby": "news-title", "aria-modal": "true" } }, [
    el("header", {}, [
      el("h2", { text: "Что нового", attrs: { id: "news-title" } }),
      el("button", { class: "btn", text: "×", attrs: { type: "button", "aria-label": "Закрыть" }, on: { click: dismiss } }),
    ]),
    el("div", { class: "whats-new__list", attrs: { tabindex: 0 } }, releases.filter((r) => r.version > after).map((r) =>
      el("section", {}, [
        el("small", { text: "date" in r && r.date ? `Выпуск ${r.version} · ${r.date}` : `Выпуск ${r.version}` }),
        el("h3", { text: r.title }),
        el("ul", {}, r.items.map((text) => el("li", { text }))),
      ]),
    )),
    ok,
  ]);
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); dismiss(); });
  view.append(dialog);
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open", "");
  ok.focus({ preventScroll: true });
}
