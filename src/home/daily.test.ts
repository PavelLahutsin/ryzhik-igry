/** @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dailyButton, dayKey, giftFor, seasonOf } from "./daily";

/** «Подарок дня»: кнопка с картинкой, оверлей с живой картинкой на каждый день года. */

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
});

async function openGift(): Promise<{ btn: HTMLElement; overlay: HTMLElement }> {
  let overlay: HTMLElement | null = null;
  const btn = dailyButton((o) => {
    overlay = o;
    document.body.append(o);
  });
  document.body.append(btn);
  await vi.advanceTimersByTimeAsync(0);
  btn.click();
  expect(overlay).not.toBeNull();
  return { btn, overlay: overlay! };
}

function thanksOf(overlay: HTMLElement): HTMLElement {
  const btn = [...overlay.querySelectorAll("button")].find((b) => b.textContent === "Спасибо!");
  expect(btn).toBeTruthy();
  return btn!;
}

describe("daily gift button", () => {
  it("показывает картинку подарочной коробки и открывает оверлей по тапу", async () => {
    vi.setSystemTime(new Date(2028, 5, 10, 9));
    let overlay: HTMLElement | null = null;
    const btn = dailyButton((o) => {
      overlay = o;
      document.body.append(o);
    });
    expect(btn.hidden).toBe(true); // пока хранилище не ответило
    await vi.advanceTimersByTimeAsync(0);
    expect(btn.hidden).toBe(false);
    const img = btn.querySelector("img");
    expect(img).not.toBeNull();
    const src = img!.getAttribute("src") ?? "";
    expect(src.length).toBeGreaterThan(0);
    expect(src).not.toContain("undefined");
    expect(src).toContain("giftbox");
    btn.click();
    expect(btn.hidden).toBe(true);
    expect(overlay).not.toBeNull();
    expect(overlay!.getAttribute("role")).toBe("dialog");
    thanksOf(overlay!).click();
    expect(overlay!.isConnected).toBe(false);
  });

  it("весь високосный 2028 год: 366 дней, каждый подарок с живой картинкой", async () => {
    const keys = new Set<string>();
    for (let i = 0; i < 366; i++) {
      const date = new Date(2028, 0, 1 + i);
      const key = dayKey(date);
      keys.add(key);
      vi.setSystemTime(date);
      const gift = giftFor(date);
      expect(gift.text.length, key).toBeGreaterThan(0);
      expect(gift.season, key).toBe(seasonOf(date));
      const { btn, overlay } = await openGift();
      const img = overlay.querySelector(".gift__art img");
      expect(img, key).not.toBeNull();
      const src = img!.getAttribute("src") ?? "";
      expect(src.length, key).toBeGreaterThan(0);
      expect(src, key).not.toContain("undefined");
      expect(src, key).toContain(`${gift.obj}.webp`);
      expect(overlay.querySelector(".gift__text")!.textContent, key).toBe(gift.text);
      expect(btn.hidden, key).toBe(true);
      thanksOf(overlay).click();
      expect(overlay.isConnected, key).toBe(false);
      btn.remove();
    }
    expect(keys.size).toBe(366);
    expect([...keys].sort().at(-1)).toBe("2028-12-31");
  });

  it("после открытия кнопка спрятана до конца дня, а назавтра снова видна", async () => {
    vi.setSystemTime(new Date(2028, 5, 10, 9));
    const { btn, overlay } = await openGift();
    thanksOf(overlay).click();
    btn.remove();

    vi.setSystemTime(new Date(2028, 5, 10, 21));
    const again = dailyButton(() => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(again.hidden).toBe(true);

    vi.setSystemTime(new Date(2028, 5, 11, 8));
    const tomorrow = dailyButton(() => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(tomorrow.hidden).toBe(false);
  });
});
