/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { draggable, freeDrag, pickedNode, pointerTrack, selectPiece, unpick } from "./drag";

const pe = (type: string, pointerId: number, x = 0, y = 0): PointerEvent =>
  Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
    pointerId,
    clientX: x,
    clientY: y,
  }) as unknown as PointerEvent;

function piece(): HTMLElement {
  const node = document.createElement("div");
  node.setPointerCapture = vi.fn();
  document.body.append(node);
  return node;
}

afterEach(() => {
  unpick();
  vi.useRealTimers();
  document.body.replaceChildren();
});

describe("draggable: dispose посреди касания", () => {
  it("снимает is-dragging и transform, если палец ещё на фигуре", () => {
    const node = piece();
    const dispose = draggable(node, { onDrop: () => true });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    expect(node.classList.contains("is-dragging")).toBe(true);
    expect(node.style.transform).toBe("translate(40px, 30px) scale(1.08)");
    dispose();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("после dispose pointerup не вызывает onDrop и новый down не начинает перетаскивание", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    const dispose = draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    dispose();
    node.dispatchEvent(pe("pointerup", 1, 40, 30));
    expect(onDrop).not.toHaveBeenCalled();
    node.dispatchEvent(pe("pointerdown", 2, 10, 10));
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("dispose выбранной (tap-tap) фигуры снимает выбор и слушатели на document", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    const dispose = draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    expect(pickedNode()).toBe(node);
    dispose();
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
    document.body.dispatchEvent(pe("pointerdown", 1, 10, 10));
    document.body.dispatchEvent(pe("pointerup", 1, 10, 10));
    expect(onDrop).not.toHaveBeenCalled();
  });
});

describe("draggable: pointercancel и мультитач", () => {
  it("pointercancel после движения возвращает фигуру без onDrop (не ошибка)", () => {
    const onDrop = vi.fn(() => false);
    const node = piece();
    draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 60, 20));
    node.dispatchEvent(pe("pointercancel", 1, 60, 20));
    expect(onDrop).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("pointercancel без движения не вызывает onDrop и не выбирает фигуру", () => {
    const onDrop = vi.fn(() => "none" as const);
    const node = piece();
    draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 5, 5));
    node.dispatchEvent(pe("pointercancel", 1, 5, 5));
    expect(onDrop).not.toHaveBeenCalled();
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-dragging")).toBe(false);
  });

  it("второй палец не двигает и не завершает чужое перетаскивание", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointerdown", 2, 50, 50));
    node.dispatchEvent(pe("pointermove", 2, 90, 90));
    expect(node.style.transform).toBe("");
    node.dispatchEvent(pe("pointerup", 2, 90, 90));
    expect(onDrop).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(true);
    node.dispatchEvent(pe("pointermove", 1, 30, 0));
    expect(node.style.transform).toBe("translate(30px, 0px) scale(1.08)");
    node.dispatchEvent(pe("pointerup", 1, 30, 0));
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
  });
});

describe("freeDrag: dispose и pointercancel", () => {
  it("dispose посреди движения снимает is-dragging и transform", () => {
    const node = piece();
    const dispose = freeDrag(node, { onDrop: () => {} });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 30, 30));
    expect(node.classList.contains("is-dragging")).toBe(true);
    expect(node.style.transform).toBe("translate(30px, 30px) scale(1.06)");
    dispose();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("pointercancel после движения не вызывает onDrop", () => {
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onTap });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("pointercancel", 1, 40, 0));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("pointercancel короткого касания не вызывает onTap", () => {
    const onTap = vi.fn();
    const node = piece();
    freeDrag(node, { onTap });
    node.dispatchEvent(pe("pointerdown", 1, 5, 5));
    node.dispatchEvent(pe("pointercancel", 1, 5, 5));
    expect(onTap).not.toHaveBeenCalled();
  });

  it("второй палец игнорируется, первый доводит перетаскивание до конца", () => {
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onTap });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointerdown", 2, 40, 40));
    node.dispatchEvent(pe("pointermove", 2, 80, 80));
    expect(node.style.transform).toBe("");
    node.dispatchEvent(pe("pointerup", 2, 80, 80));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    node.dispatchEvent(pe("pointermove", 1, 30, 0));
    node.dispatchEvent(pe("pointerup", 1, 30, 0));
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop.mock.calls[0]![1]).toEqual({ x: 30, y: 0 });
    expect(onTap).not.toHaveBeenCalled();
  });
});

describe("pointerTrack: dispose и чужой pointerId", () => {
  it("dispose посреди касания останавливает move и up", () => {
    const move = vi.fn();
    const up = vi.fn();
    const node = piece();
    const stop = pointerTrack(node, { down: () => {}, move, up });
    node.dispatchEvent(pe("pointerdown", 1));
    node.dispatchEvent(pe("pointermove", 1));
    expect(move).toHaveBeenCalledTimes(1);
    stop();
    node.dispatchEvent(pe("pointermove", 1));
    node.dispatchEvent(pe("pointerup", 1));
    node.dispatchEvent(pe("pointercancel", 1));
    expect(move).toHaveBeenCalledTimes(1);
    expect(up).not.toHaveBeenCalled();
  });

  it("чужой pointerup/pointercancel не завершает отслеживаемое касание", () => {
    const move = vi.fn();
    const up = vi.fn();
    const node = piece();
    pointerTrack(node, { down: () => true, move, up });
    node.dispatchEvent(pe("pointerdown", 1));
    node.dispatchEvent(pe("pointerup", 2));
    node.dispatchEvent(pe("pointercancel", 2));
    expect(up).not.toHaveBeenCalled();
    node.dispatchEvent(pe("pointermove", 1));
    expect(move).toHaveBeenCalledTimes(1);
    node.dispatchEvent(pe("pointercancel", 1));
    expect(up).toHaveBeenCalledTimes(1);
  });
});

describe("tap-tap: таймеры и мультитач", () => {
  it("тап-дроп вызывает onDrop, съедает следующий click и убирает ловушку через 400 мс", () => {
    vi.useFakeTimers();
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 5, 5));
    node.dispatchEvent(pe("pointerup", 1, 5, 5));
    expect(pickedNode()).toBe(node);
    document.body.dispatchEvent(pe("pointerdown", 1, 100, 100));
    document.body.dispatchEvent(pe("pointerup", 1, 100, 100));
    expect(onDrop).toHaveBeenCalledWith({ x: 100, y: 100 });
    expect(pickedNode()).toBeNull();
    const click = new Event("click", { bubbles: true, cancelable: true });
    document.body.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    vi.advanceTimersByTime(400);
    const click2 = new Event("click", { bubbles: true, cancelable: true });
    document.body.dispatchEvent(click2);
    expect(click2.defaultPrevented).toBe(false);
  });

  it("второй палец не бросает выбранную фигуру в чужом месте и не оставляет её навсегда", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    document.body.dispatchEvent(pe("pointerdown", 1, 50, 50));
    document.body.dispatchEvent(pe("pointerdown", 2, 200, 200));
    document.body.dispatchEvent(pe("pointerup", 1, 50, 50));
    expect(onDrop).not.toHaveBeenCalled();
    expect(pickedNode()).toBe(node);
    document.body.dispatchEvent(pe("pointerup", 2, 200, 200));
    expect(onDrop).not.toHaveBeenCalled();
    document.body.dispatchEvent(pe("pointerdown", 3, 80, 80));
    document.body.dispatchEvent(pe("pointerup", 3, 80, 80));
    expect(onDrop).toHaveBeenCalledWith({ x: 80, y: 80 });
    expect(pickedNode()).toBeNull();
  });

  it("тап по уже размещённой фигуре снимает выбор без onDrop", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    node.classList.add("is-placed");
    document.body.dispatchEvent(pe("pointerdown", 1, 10, 10));
    document.body.dispatchEvent(pe("pointerup", 1, 10, 10));
    expect(onDrop).not.toHaveBeenCalled();
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
  });
});
