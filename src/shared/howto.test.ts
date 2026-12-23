import { describe, expect, it } from "vitest";
import { putInCorner } from "./howto";
import { HOWTO } from "./howto-data";
import { HOWTO_CARDS } from "./howto-cards";

const fakeBtn = () => {
  const classes = new Set<string>();
  return { classes, classList: { add: (c: string) => classes.add(c) } } as unknown as Element & { classes: Set<string> };
};

describe("putInCorner", () => {
  it("puts «?» next to the corner back button (Тайная картинка start)", () => {
    const placed: Element[] = [];
    const back = { after: (n: Element) => placed.push(n) };
    const root = { querySelector: (s: string) => (s === ".home-back" ? back : null) } as unknown as ParentNode;
    const btn = fakeBtn();
    expect(putInCorner(root, btn)).toBe(true);
    expect(placed).toEqual([btn]);
    expect(btn.classes.has("howto-corner")).toBe(true);
  });

  it("does nothing on a screen without a corner back", () => {
    const root = { querySelector: () => null } as unknown as ParentNode;
    expect(putInCorner(root, fakeBtn())).toBe(false);
  });
});

describe("HOWTO export compatibility (v17 chunk split)", () => {
  it("HOWTO stays a synchronous merge of every child card with its parent texts", () => {
    expect(Object.keys(HOWTO).sort()).toEqual(Object.keys(HOWTO_CARDS).sort());
    for (const [id, card] of Object.entries(HOWTO_CARDS)) {
      const full = HOWTO[id]!;
      expect(full.title).toBe(card.title);
      expect(full.steps).toEqual(card.steps);
      expect(typeof full.rules).toBe("string");
      expect(full.rules.length).toBeGreaterThan(0);
      expect(typeof full.develops).toBe("string");
    }
  });

  it("the child card chunk carries no parent-only rules/develops", () => {
    for (const card of Object.values(HOWTO_CARDS)) {
      expect((card as Record<string, unknown>).rules).toBeUndefined();
      expect((card as Record<string, unknown>).develops).toBeUndefined();
    }
  });
});
