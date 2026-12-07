/** @vitest-environment jsdom */
import { expect, it, vi } from "vitest";
import { mount } from "./index";
import { platform } from "../../shared/platform";
vi.mock("../../shared/audio", () => ({ audio: { play: vi.fn(), unlock: vi.fn() } }));

it("still restores a cleared picture after a pause and repeated clears", async () => {
  const root = document.body.appendChild(document.createElement("div"));
  await platform.storage.set("stikery:picture", { bg: "lug", items: [{id: "sun", x: 50, y: 32}] });
  const stop = mount(root);
  try {
    await vi.waitFor(() => expect(root.querySelector(".sk-on")).toBeTruthy());
    vi.useFakeTimers();
    const button = root.querySelector<HTMLButtonElement>('[aria-label="Очистить картинку"]')!;
    button.click(); button.click(); button.click();
    vi.advanceTimersByTime(15000);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute("aria-label")).toBe("Вернуть наклейки");
    button.click();
    expect(root.querySelectorAll(".sk-on")).toHaveLength(1);
    expect(await platform.storage.get("stikery:picture")).toEqual({ bg: "lug", items: [{id: "sun", x: 50, y: 32}] });
  } finally { stop(); root.remove(); vi.useRealTimers(); }
});
