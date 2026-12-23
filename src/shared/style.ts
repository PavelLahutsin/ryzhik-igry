/**
 * One <style> element holds the CSS of whatever is on screen. Each game
 * brings its own stylesheet as an inline string (`?inline`), so the two
 * ported apps keep their CSS untouched without clashing with each other.
 * The shell screens (home, «Родителям», album) instead link the emitted
 * CSS files (`?url`), so the startup chunk carries no CSS strings.
 */
let node: HTMLStyleElement | null = null;
/** Screen stylesheets by URL: created once, then only toggled (no refetch, no flash). */
const links = new Map<string, HTMLLinkElement>();

export function useStyles(...sheets: string[]): void {
  for (const link of links.values()) link.disabled = true;
  if (!node) {
    node = document.createElement("style");
    node.id = "screen-style";
    document.head.append(node);
  }
  const next = sheets.join("\n");
  if (node.textContent !== next) node.textContent = next;
}

/**
 * Shell screens: apply the emitted stylesheets in the given order (base
 * first, then home). Inline game styles are emptied; useStyles() in turn
 * disables these links, so a game that swaps base.css out (раскраска)
 * never sees a single rule of it.
 */
export function useStyleUrls(...urls: string[]): void {
  if (node) node.textContent = "";
  const wanted = new Set(urls);
  for (const [url, link] of links) if (!wanted.has(url)) link.disabled = true;
  for (const url of urls) {
    let link = links.get(url);
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = url;
      links.set(url, link);
      document.head.append(link);
    }
    link.disabled = false;
  }
}

export function reducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
