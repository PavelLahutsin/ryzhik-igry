import { describe, expect, it } from "vitest";
import { INTROS } from "./data/levels";
import { HINT, WORLD_HINT } from "./screens/game";
import { PRAISE } from "./screens/win";

describe("clear child-facing instructions", () => {
  it("explains the first path without calling it a piece of the field", () => {
    expect(INTROS.howto.text).toBe("Проведи пальцем по полю и замкни дорожку — откроется часть картинки!");
    expect(INTROS.howto.text).not.toContain("кусочек поля");
  });
  it("explains touch and keyboard controls and repeats the goal when a level opens", () => {
    expect(HINT).toContain("пальцем по полю");
    expect(HINT).toContain("стрелки на клавиатуре");
    expect(WORLD_HINT).toContain("замкни её");
  });
  it("uses kind, simple result messages for each star count", () => {
    expect(PRAISE[3]).toBe("Ура! Картинка открыта, и три звезды твои!");
    expect(PRAISE[2]).toBe("Картинка открыта, и у тебя две звезды!");
    expect(PRAISE[1]).toBe("Картинка открыта, и у тебя есть звезда!");
    expect(Object.values(PRAISE).join(" ")).not.toMatch(/укус|будет 3/);
  });
});
