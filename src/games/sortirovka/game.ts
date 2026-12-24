import { audio } from "../../shared/audio";
import { centre, showDrag } from "../../shared/guide";
import { el, replayClass } from "../../shared/dom";
import { draggable, dropHits, dropSelectedAt, pickedNode, selectPiece, unpick } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import { mountLevelGame, type PlayApi } from "../../shared/levelgame";
import { shuffle } from "../../shared/rng";
import { useStyles } from "../../shared/style";
import { plural } from "../../shared/words";
import { hint, svgNode } from "../../shared/ui";
import baseCss from "../../shared/base.css?inline";
import css from "./style.css?inline";
import { ALL_AFTER, WORLD_ORDER, isFeed, levels as allLevels, worlds as allWorlds } from "./all";
import { basketSvg } from "./art";
import { itemCount, objOf, sizeOf, type Basket, type SortLevel } from "./levels";
import { hintFor, judge, starsFor, targetFor } from "./logic";
import { feedThumb, playFeed } from "./feed";
import { loadPack } from "./load";

/**
 * «Разложи по корзинкам»: sort things by colour, then by kind; later by
 * size, by a number (exactly that many), and by two features at once.
 */
export function mount(root: HTMLElement): () => void {
  useStyles(baseCss, css);
  return mountLevelGame(
    {
      id: "sortirovka",
      title: "Разложи по корзинкам",
      subtitle: "По цвету, по виду, по размеру и по смыслу",
      levels: allLevels,
      worlds: allWorlds,
      worldOrder: WORLD_ORDER,
      after: ALL_AFTER,
      thumb: (level) => {
        if (isFeed(level)) return feedThumb(level);
        const box = el("span", { class: "so-thumb" });
        for (const basket of level.baskets.slice(0, 4)) box.append(svgNode(basketSvg(basket.color), "so-thumb__basket"));
        return box;
      },
      caption: (level) => (isFeed(level) ? plural(level.animals.length, ["зверёк", "зверька", "зверят"]) : plural(itemCount(level), ["картинка", "картинки", "картинок"])),
      play: (stage, level, index, api) => (isFeed(level) ? playFeed(stage, level, index, api) : play(stage, level, index, api)),
    },
    root,
  );
}

/** Name and picture of a thing (loaded lazily from ./things, see play). */
type ThingArt = (id: string) => { name: string; svg: string };

function basketNode(basket: Basket, thingArt: ThingArt): HTMLElement {
  const size = basket.size ? ` is-${basket.size}` : "";
  const label =
    basket.need !== undefined
      ? el("span", { class: "so-basket__label so-basket__dots", attrs: { "aria-hidden": "true" } }, Array.from({ length: basket.need }, () => el("i")))
      : basket.label
        ? svgNode(thingArt(basket.label).svg, `so-basket__label${size}`)
        : el("span", { class: `so-basket__label so-basket__swatch${size}`, style: { background: basket.color } });
  const name = basket.need !== undefined ? el("b", { class: "so-basket__num", text: basket.name }) : el("span", { text: basket.name });
  return el("div", { class: `so-basket${basket.need !== undefined ? " so-basket--count" : ""}`, style: { "--tint": basket.color }, attrs: { "data-id": basket.id, role: "button", tabindex: "0", "data-drop": "", "aria-label": `Корзинка: ${basket.name}` } }, [
    el("span", { class: "so-basket__in" }),
    svgNode(basketSvg(basket.color), "so-basket__art"),
    el("span", { class: "so-basket__name" }, [label, name]),
  ]);
}

function play(stage: HTMLElement, level: SortLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  // The thing pictures (things.ts) are only needed once a level is open, not
  // on the level list; they resolve to the bundled painted art, no shape pack.
  loadPack(
    stage,
    () => import("./things"),
    ({ thingArt }) => build(stage, level, api, thingArt, scope),
    () => scope.disposed,
  );
  return () => scope.dispose();
}

function build(stage: HTMLElement, level: SortLevel, api: PlayApi, thingArt: ThingArt, scope: ReturnType<typeof createScope>): void {
  const count = itemCount(level);
  const sorted = new Set<number>();
  const fills = new Map<string, number>();
  let misses = 0;
  let hints = 0;

  const baskets = new Map<string, HTMLElement>();
  const row = el("div", { class: `so-baskets so-baskets--${level.baskets.length}` });
  for (const basket of level.baskets) {
    const node = basketNode(basket, thingArt);
    baskets.set(basket.id, node);
    row.append(node);
  }

  // Things by index: the same thing can lie twice (three apples, big and small).
  const order = shuffle(level.baskets.flatMap((b) => b.items as string[]));
  const table = el("div", { class: "so-table" });
  const items = order.map((key, n) => {
    const obj = thingArt(objOf(key));
    const size = sizeOf(key);
    const label = size ? `${obj.name}, ${size === "big" ? "большое" : "маленькое"}` : obj.name;
    const node = el("div", { class: `so-item${size ? ` so-item--${size}` : ""}`, attrs: { "data-id": key, "data-n": n, role: "button", tabindex: "0", "aria-label": label } }, [svgNode(obj.svg, "so-item__art")]);
    table.append(node);
    // Keyboard: Enter/Space picks the thing up (or puts it down again).
    scope.listen(node, "keydown", (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      audio.unlock();
      if (pickedNode() === node) unpick();
      else if (selectPiece(node)) audio.play("pick");
    });
    scope.add(
      draggable(node, {
        onStart: () => {
          audio.unlock();
          audio.play("pick");
        },
        onMove: (center) => {
          const hit = hitBasket(center);
          for (const [bid, b] of baskets) b.classList.toggle("is-over", bid === hit);
        },
        // An interrupted touch (cancel, blur, a hidden tab, dispose) must not
        // leave the basket glowing under a thing that went back.
        onCancel: () => {
          for (const b of baskets.values()) b.classList.remove("is-over");
        },
        onDrop: (center) => {
          for (const b of baskets.values()) b.classList.remove("is-over");
          const target = hitBasket(center, (b) => judge(level, key, b, fills.get(b) ?? 0) === "placed");
          const result = judge(level, key, target, target ? fills.get(target) ?? 0 : 0);
          const basket = target ? baskets.get(target) : undefined;
          if (result === "placed") {
            sorted.add(n);
            if (target) fills.set(target, (fills.get(target) ?? 0) + 1);
            basket?.querySelector(".so-basket__in")?.append(svgNode(obj.svg, `so-basket__thing${size ? ` is-${size}` : ""}`));
            if (basket) {
              replayClass(basket, "is-got");
              const b = level.baskets.find((x) => x.id === target);
              if (b?.need !== undefined) basket.classList.toggle("is-full", fills.get(target!) === b.need);
            }
            node.classList.add("is-placed");
            audio.play("snap");
            if (sorted.size === count) {
              row.classList.add("is-done");
              api.win(starsFor(misses, count, hints), "Всё разложено по местам!");
            }
            return true;
          }
          if (result === "wrong" || result === "full") {
            misses++;
            audio.play("miss");
            if (basket) replayClass(basket, "is-wrong");
            if (result === "full") {
              hint(stage, `Тут уже ${level.baskets.find((b) => b.id === target)!.need} — хватит! Положи в другую`, 2200);
            } else {
              const own = level.baskets.find((b) => b.id === targetFor(level, key, fills));
              hint(stage, own ? `${label} — не сюда. Ищи корзинку «${own.name}»!` : `${obj.name} — не сюда.`, 2200);
            }
            return false;
          }
          return "none";
        },
      }),
    );
    return node;
  });

  // The browser took the touch away mid-drag: clear the basket highlight too.
  scope.listen(table, "pointercancel", () => {
    for (const b of baskets.values()) b.classList.remove("is-over");
  });

  // Keyboard: put the picked thing into this basket (the same drop as tap-tap).
  for (const node of baskets.values()) {
    scope.listen(node, "keydown", (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      if (e.repeat) return;
      const p = pickedNode();
      if (p && items.some((item) => item === p)) dropSelectedAt(centre(node));
    });
  }

  function hitBasket(center: { x: number; y: number }, ok?: (basket: string) => boolean): string | null {
    const list = [...baskets.entries()];
    // A basket that takes the thing: anywhere on it; any other basket only on
    // the basket itself (0.45 of its size) — beside it is no mistake.
    const hit = dropHits(center, list.map(([, node]) => node.getBoundingClientRect()));
    const i = hit.box >= 0 && ok?.(list[hit.box]![0]) ? hit.box : hit.zone;
    return i >= 0 ? list[i]![0] : null;
  }

  stage.append(el("p", { class: "so-ask", text: level.ask }), row, table);

  // Hint: one thing and its basket glow together.
  // The hand carries a thing to its basket.
  const indexes = order.map((_, n) => n);
  api.setDemo(() => {
    const n = hintFor(indexes, sorted);
    if (n === null) return;
    const basket = baskets.get(targetFor(level, order[n]!, fills)!);
    if (basket) showDrag(centre(items[n]!), centre(basket));
  });
  api.setHint(() => {
    const n = hintFor(indexes, sorted);
    if (n === null) return;
    hints++;
    for (const node of [items[n], baskets.get(targetFor(level, order[n]!, fills)!)]) {
      if (!node) continue;
      replayClass(node, "is-hinted");
    }
  });
}
