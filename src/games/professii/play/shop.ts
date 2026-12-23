import { audio } from "../../../shared/audio";
import { character } from "../../../shared/assets";
import { el, replayClass } from "../../../shared/dom";
import { draggable, type Point } from "../../../shared/drag";
import { showDrag } from "../../../shared/guide";
import { OBJECTS, type ObjectId } from "../../../shared/objects";
import { svgNode } from "../../../shared/ui";
import { VOICE_LINES } from "../../../shared/voice-lines";
import { basketArt, coinArt, tillArt } from "../art/shop";
import { addToCart, cartComplete, coinsNeeded, countWord, remaining, starsFor } from "../logic";
import type { ShopLevel } from "../types";
import { applyPlayStyles, calm, guideBar, mid, type Ctx } from "./shared";

/** The shop: fill the basket from the picture list, then pay at the till. */
export function playShop(ctx: Ctx, level: ShopLevel): void {
  applyPlayStyles();
  const { stage, api, later } = ctx;
  const cart: Record<string, number> = {};
  let misses = 0;
  let hints = 0;
  let paid = 0;
  const need = coinsNeeded(level.list);
  const guide = guideBar(VOICE_LINES[level.voice]!);
  guide.dots(0, need);

  const listRows = level.list.map((line) =>
    el("div", { class: "pr-list__row", attrs: { "data-id": line.id } }, [
      svgNode(OBJECTS[line.id as ObjectId].svg, "pr-list__art"),
      el("b", { class: "pr-list__n", text: `× ${line.n}` }),
      el("span", { class: "pr-list__check", text: "✓" }),
    ]),
  );
  const list = el("div", { class: "pr-list" }, [el("p", { class: "pr-list__title", text: "Список" }), ...listRows]);
  const basketItems = el("div", { class: "pr-basket__items" });
  const basket = el("div", { class: "pr-basket" }, [svgNode(basketArt(), "pr-basket__art"), basketItems]);
  const shelf = el("div", { class: "pr-shelf" });
  const area = el("div", { class: "pr-shop" }, [shelf, basket]);
  const layout = el("div", { class: "pr-layout pr-layout--shop" }, [guide.node, area, list]);
  stage.append(layout);

  const inside = (p: Point, n: Element): boolean => {
    const r = n.getBoundingClientRect();
    return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  };
  const bought = (): number => Object.values(cart).reduce((s, n) => s + n, 0);

  function take(id: string, from: HTMLElement): boolean {
    const res = addToCart(level.list, cart, id);
    if (res === "not-on-list" || res === "enough") {
      misses++;
      audio.play("boing");
      replayClass(from, "is-wrong");
      guide.say(res === "enough" ? `${OBJECTS[id as ObjectId].name}: уже хватит!` : `${OBJECTS[id as ObjectId].name}? Этого нет в списке.`);
      return false;
    }
    audio.play("pop");
    const item = svgNode(OBJECTS[id as ObjectId].svg, "pr-basket__item");
    basketItems.append(item);
    if (!calm()) {
      const a = from.getBoundingClientRect();
      const b = item.getBoundingClientRect();
      item.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(1.6)` }, { transform: "none" }], {
        duration: 420,
        easing: "cubic-bezier(.3,1.3,.5,1)",
      });
    }
    const row = listRows.find((r) => r.dataset.id === id)!;
    const left = remaining(level.list, cart, id);
    row.querySelector(".pr-list__n")!.textContent = left === 0 ? "" : `× ${left}`;
    if (res === "line-done") {
      row.classList.add("is-done");
      audio.play("ding");
      // Enough of this one: the shelf shows it is taken.
      from.classList.add("is-taken");
      from.setAttribute("aria-disabled", "true");
    }
    replayClass(row, "is-bump");
    guide.dots(bought(), need);
    guide.say(left > 0 ? `Ещё ${left}!` : "Отлично! Что дальше по списку?");
    if (cartComplete(level.list, cart)) later(pay, 900);
    return true;
  }

  for (const id of level.shelf) {
    const item = el("button", { class: "pr-shelf__item", attrs: { type: "button", "aria-label": OBJECTS[id as ObjectId].name, "data-id": id } }, [
      svgNode(OBJECTS[id as ObjectId].svg, "pr-shelf__art"),
    ]);
    shelf.append(item);
    let moved = false;
    let start: Point = { x: 0, y: 0 };
    ctx.scope.add(
      draggable(item, {
        onStart: () => {
          audio.unlock();
          moved = false;
          start = mid(item);
        },
        onMove: (p) => {
          if (Math.hypot(p.x - start.x, p.y - start.y) > 14) moved = true;
        },
        // A tap on a thing on the shelf takes it straight into the basket.
        onTap: () => {
          if (!cartComplete(level.list, cart) && !item.classList.contains("is-taken")) take(id, item);
          return true;
        },
        onDrop: (p) => {
          if (cartComplete(level.list, cart) || item.classList.contains("is-taken")) return false;
          if (!moved || inside(p, basket)) take(id, item);
          else return "none";
          return false;
        },
      }),
    );

    // Keyboard play: Enter/Space takes the thing, exactly like a tap on it.
    ctx.scope.listen(item, "keydown", (e: Event) => {
      const ke = e as KeyboardEvent;
      if (ke.repeat) return;
      if (ke.key !== "Enter" && ke.key !== " ") return;
      ke.preventDefault();
      if (cartComplete(level.list, cart) || item.classList.contains("is-taken")) return;
      audio.unlock();
      take(id, item);
    });
  }

  function pay(): void {
    guide.say(`В кассу — ${need} ${need === 1 ? "монетку" : need < 5 ? "монетки" : "монеток"}.`);
    guide.dots(0, need);
    const counter = el("b", { class: "pr-till__count", text: "0" });
    // tabindex="-1": after the last coin the keyboard lands here, not on <body>.
    const till = el("div", { class: "pr-till", attrs: { tabindex: "-1", "aria-label": "Касса" } }, [
      svgNode(tillArt(), "pr-till__art"),
      counter,
    ]);
    const cashier = el("img", { class: "pr-cashier", attrs: { src: character("mama"), alt: "", draggable: "false" } });
    const coins = el("div", { class: "pr-coins" });
    const counterArea = el("div", { class: "pr-pay" }, [el("div", { class: "pr-pay__desk" }, [cashier, till]), coins]);
    // The shelf (and maybe the focused thing on it) goes away: remember the keyboard.
    const fromShelf = shelf.contains(document.activeElement);
    shelf.replaceWith(counterArea);
    basket.classList.add("is-paying");

    /** One coin into the till — shared by the pointer drop and the keyboard. */
    const placeCoin = (coin: HTMLElement): void => {
      paid++;
      coin.classList.add("is-placed");
      coin.style.visibility = "hidden";
      counter.textContent = String(paid);
      replayClass(till, "is-bump");
      audio.play("coin");
      guide.dots(paid, need);
      guide.say(`${countWord(paid)}!`);
      if (paid === need) {
        audio.play("till");
        later(() => {
          guide.say("Спасибо за покупки!");
          audio.play("magic");
        }, 500);
        api.setHint(null);
        later(() => api.win(starsFor(misses, hints), level.done), 1900);
      }
    };

    /** Arrow keys walk the coins still lying on the desk. */
    const focusCoin = (from: HTMLElement, dir: 1 | -1): void => {
      const left = [...coins.querySelectorAll<HTMLElement>(".pr-coin:not(.is-placed)")];
      if (left.length === 0) return;
      const i = Math.max(0, left.indexOf(from));
      left[(i + dir + left.length) % left.length]?.focus();
    };

    for (let i = 0; i < need + 2; i++) {
      const coin = el("div", { class: "pr-coin", attrs: { role: "button", tabindex: "0", "aria-label": "Монетка" } }, [
        svgNode(coinArt(), "pr-coin__art"),
      ]);
      coins.append(coin);
      ctx.scope.add(
        draggable(coin, {
          onStart: () => audio.play("pick"),
          onDrop: (p) => {
            if (paid >= need) return false;
            if (!inside(p, till)) return "none";
            placeCoin(coin);
            return true;
          },
        }),
      );

      // Keyboard play: Enter/Space puts the coin into the till, like a drop there.
      ctx.scope.listen(coin, "keydown", (e: Event) => {
        const ke = e as KeyboardEvent;
        if (ke.repeat) return;
        const key = ke.key;
        if (key === "Enter" || key === " ") {
          ke.preventDefault();
          if (paid >= need || coin.classList.contains("is-placed")) return;
          audio.unlock();
          placeCoin(coin);
          // This coin just vanished: keep the keyboard on the next one.
          const next = paid < need ? coins.querySelector<HTMLElement>(".pr-coin:not(.is-placed)") : null;
          if (next) next.focus();
          else till.focus();
        } else if (key === "ArrowRight" || key === "ArrowDown" || key === "ArrowLeft" || key === "ArrowUp") {
          ke.preventDefault();
          focusCoin(coin, key === "ArrowRight" || key === "ArrowDown" ? 1 : -1);
        }
      });
    }
    if (fromShelf) coins.querySelector<HTMLElement>(".pr-coin")?.focus();
    api.setHint(() => {
      hints++;
      const coin = coins.querySelector(".pr-coin:not(.is-placed)");
      if (coin) showDrag(mid(coin), mid(till), stage);
    });
  }

  function shopHand(): void {
    if (cartComplete(level.list, cart)) {
      const coin = layout.querySelector(".pr-coin:not(.is-placed)");
      const till = layout.querySelector(".pr-till");
      if (coin && till && paid < need) showDrag(mid(coin), mid(till), stage);
      return;
    }
    const line = level.list.find((l) => remaining(level.list, cart, l.id) > 0);
    const item = line && shelf.querySelector(`[data-id="${line.id}"]`);
    if (item) {
      replayClass(item, "is-needed");
      showDrag(mid(item), mid(basket), stage);
    }
  }
  later(shopHand, 350);
  api.setDemo(shopHand);

  api.setHint(() => {
    if (cartComplete(level.list, cart)) return;
    hints++;
    shopHand();
  });
}
