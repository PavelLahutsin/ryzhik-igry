/**
 * Оболочка экранов: игры держат CSS в <style id="screen-style">, меню —
 * во внешних <link>. Одновременно активен только один набор, поэтому
 * раскраска не видит ни одного правила base.css, а возврат в меню
 * включает уже загруженные листы без повторного запроса.
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import { useStyles, useStyleUrls } from "./style";

const links = (): HTMLLinkElement[] => [...document.head.querySelectorAll<HTMLLinkElement>("link[rel=stylesheet]")];
const screen = (): HTMLStyleElement | null => document.head.querySelector("#screen-style");

describe("style: экраны меню и игр не смешиваются", () => {
  it("useStyleUrls создаёт link по порядку и очищает inline-стили", () => {
    useStyles("body{color:red}");
    useStyleUrls("/base.css", "/home.css");
    const ls = links();
    expect(ls.map((l) => l.getAttribute("href"))).toEqual(["/base.css", "/home.css"]);
    expect(ls.every((l) => !l.disabled)).toBe(true);
    expect(screen()!.textContent).toBe("");
  });

  it("useStyles отключает внешние link (раскраска без base.css)", () => {
    useStyles(".rk{}");
    expect(links().every((l) => l.disabled)).toBe(true);
    expect(screen()!.textContent).toBe(".rk{}");
  });

  it("возврат в меню включает те же link без дублей", () => {
    const before = links();
    useStyleUrls("/base.css", "/home.css");
    expect(links()).toEqual(before);
    expect(links().every((l) => !l.disabled)).toBe(true);
    expect(screen()!.textContent).toBe("");
  });

  it("для загрузки игры виден только base.css", () => {
    useStyleUrls("/base.css");
    const [base, home] = links();
    expect(base!.disabled).toBe(false);
    expect(home!.disabled).toBe(true);
  });
});

describe("style: полный маршрут переключений", () => {
  const BASE = "/base.css";
  const HOME = "/home.css";
  const enabledHrefs = (): Array<string | null> => links().filter((l) => !l.disabled).map((l) => l.getAttribute("href"));

  it("дом → загрузка игры → раскраска → дом → игра с baseCss → родителям → раскраска", () => {
    // Дом: оба листа меню активны, inline-стили пусты.
    useStyleUrls(BASE, HOME);
    expect(enabledHrefs()).toEqual([BASE, HOME]);
    expect(screen()!.textContent).toBe("");

    // Загрузка игры: виден только base.css.
    useStyleUrls(BASE);
    expect(enabledHrefs()).toEqual([BASE]);

    // Раскраска: ни одного активного link, только её inline-CSS.
    useStyles(".rk{fill:red}");
    expect(enabledHrefs()).toEqual([]);
    expect(screen()!.textContent).toBe(".rk{fill:red}");

    // Снова дом: те же листы включаются без повторного запроса.
    useStyleUrls(BASE, HOME);
    expect(enabledHrefs()).toEqual([BASE, HOME]);
    expect(screen()!.textContent).toBe("");

    // Обычная игра держит base.css и свой CSS строками (?inline).
    useStyles("body{}", ".game{}");
    expect(enabledHrefs()).toEqual([]);
    expect(screen()!.textContent).toBe("body{}\n.game{}");

    // «Родителям»: снова листы меню.
    useStyleUrls(BASE, HOME);
    expect(enabledHrefs()).toEqual([BASE, HOME]);
    expect(screen()!.textContent).toBe("");

    // И снова раскраска: base/home полностью погашены.
    useStyles(".rk2{}");
    expect(enabledHrefs()).toEqual([]);
    expect(screen()!.textContent).toBe(".rk2{}");
  });

  it("после всех переключений нет дублей link", () => {
    useStyleUrls(BASE, HOME);
    useStyleUrls(BASE);
    useStyles(".x{}");
    useStyleUrls(BASE, HOME);
    useStyles(".y{}");
    useStyleUrls(BASE, HOME);
    expect(links().map((l) => l.getAttribute("href"))).toEqual([BASE, HOME]);
  });

  it("useStyleUrls() без аргументов гасит все link и очищает #screen-style", () => {
    useStyles(".game{}");
    useStyleUrls();
    expect(links().every((l) => l.disabled)).toBe(true);
    expect(screen()!.textContent).toBe("");
  });
});
