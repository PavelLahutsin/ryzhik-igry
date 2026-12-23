import { el } from "./dom";

const URL_IN_CSS = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/g;
const SRC_IN_MARKUP = /\bsrc=["']([^"']+)["']/g;

/** How long one picture may stall the start of a game. A broken file must not trap the child. */
const PICTURE_WAIT_MS = 20000;
/** Show the waiting line only when pictures are not already here. */
const BOOT_AFTER_MS = 180;

let bootSerial = 0;
const bootToken = new WeakMap<HTMLElement, number>();

function usable(url: string): boolean {
  return url.length > 0 && !url.startsWith("data:") && !url.startsWith("blob:");
}

function unique(urls: readonly string[]): string[] {
  return [...new Set(urls.filter(usable))];
}

function urlsInCss(css: string): string[] {
  const urls: string[] = [];
  for (const match of css.matchAll(URL_IN_CSS)) {
    const url = match[1] || match[2] || match[3] || "";
    if (usable(url)) urls.push(url);
  }
  return urls;
}

/** `src` values inside an HTML snippet (a prop picture that is not on screen yet). */
export function urlsInMarkup(markup: string): string[] {
  const urls: string[] = [];
  for (const match of markup.matchAll(SRC_IN_MARKUP)) {
    const url = match[1] ?? "";
    if (usable(url)) urls.push(url);
  }
  return urls;
}

/** Picture addresses already painted inside `root` (`<img>` and inline `url(...)`). */
export function imageUrlsIn(root: ParentNode): string[] {
  const urls: string[] = [];
  const take = (node: Element): void => {
    if (node instanceof HTMLImageElement) {
      const src = node.getAttribute("src") ?? "";
      if (usable(src)) urls.push(src);
    }
    if (node instanceof HTMLElement && node.style.cssText) urls.push(...urlsInCss(node.style.cssText));
  };
  if (root instanceof Element) take(root);
  root.querySelectorAll("*").forEach(take);
  return unique(urls);
}

/**
 * Fetch and decode one picture. Resolves even when the file fails or the
 * environment cannot load images (tests), so play is never stuck.
 */
export function loadImage(url: string, timeoutMs = PICTURE_WAIT_MS): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (): void => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      // Detach so a late load/error (or a decode resolving after the timeout)
      // cannot re-enter finish or keep the element alive through its handlers.
      img.onload = null;
      img.onerror = null;
      resolve(img);
    };
    const timer = window.setTimeout(finish, timeoutMs);
    const decode = (): void => {
      try {
        const job = typeof img.decode === "function" ? img.decode() : null;
        if (job && typeof job.then === "function") {
          job.then(finish, finish);
          return;
        }
      } catch {
        // decode() is missing or refused: the load event is enough.
      }
      finish();
    };
    img.onload = () => decode();
    img.onerror = () => finish();
    try {
      img.src = url;
    } catch {
      finish();
      return;
    }
    if (img.complete && img.naturalWidth > 0) decode();
    else if (img.complete || typeof img.decode !== "function") finish();
  });
}

/** Decode every picture. Duplicates are fetched once. */
export function preloadImages(urls: readonly string[], timeoutMs = PICTURE_WAIT_MS): Promise<void> {
  const list = unique(urls);
  if (list.length === 0) return Promise.resolve();
  return Promise.all(list.map((url) => loadImage(url, timeoutMs))).then(() => undefined);
}

/** A wait for pictures. `stop` drops it when the child leaves, so no timer is left behind. */
export type Boot = Promise<void> & { stop: () => void };

const bootStop = new WeakMap<HTMLElement, () => void>();

/**
 * Hide `host` until its pictures (and `extra` ones not on screen yet) are
 * decoded, with a short line for the child if that takes a moment.
 * A later call on the same host replaces the earlier wait.
 */
export function bootWhenReady(host: HTMLElement, extra: readonly string[] = [], also?: Promise<unknown>): Boot {
  bootStop.get(host)?.();
  const urls = unique([...imageUrlsIn(host), ...extra]);
  const mine = ++bootSerial;
  bootToken.set(host, mine);
  let stopped = false;
  let show = 0;
  // Only the overlay this call created: a game may paint its own `.boot`
  // inside the host (a lazy chunk wait), and that one belongs to the game.
  let overlay: HTMLElement | null = null;
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    window.clearTimeout(show);
    if (bootStop.get(host) === stop) bootStop.delete(host);
    if (bootToken.get(host) !== mine) return;
    overlay?.remove();
    overlay = null;
    host.classList.remove("is-booting");
    host.removeAttribute("aria-busy");
  };
  bootStop.set(host, stop);
  const done = (
    urls.length === 0 && !also
      ? Promise.resolve()
      : // `also` may fail (a broken extra file): the wait still ends, so the
        // host never stays hidden and no rejection escapes to the caller.
        Promise.all([preloadImages(urls), (also ?? Promise.resolve()).catch(() => undefined)]).then(() => undefined)
  ).then(() => {
    if (!stopped) stop();
  }) as Boot;
  done.stop = stop;
  if (urls.length === 0 && !also) return done;
  host.classList.add("is-booting");
  host.setAttribute("aria-busy", "true");
  show = window.setTimeout(() => {
    if (stopped || bootToken.get(host) !== mine || !host.isConnected) return;
    overlay = el("div", { class: "boot", attrs: { role: "status", "aria-live": "polite" } }, [
      el("p", { class: "boot__text", text: "Секундочку…" }),
    ]);
    host.append(overlay);
  }, BOOT_AFTER_MS);
  return done;
}
