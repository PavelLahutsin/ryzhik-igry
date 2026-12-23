/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from "vitest";
import { draggable, dropSelectedAt, freeDrag, hit, nope, pickedNode, pointerTrack, selectPiece, unpick } from "./drag";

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

describe("draggable: одна фигура за раз (замок между узлами)", () => {
  it("пока одна фигура в перетаскивании, pointerdown по другой игнорируется", () => {
    const a = piece();
    const b = piece();
    const dropA = vi.fn(() => true);
    const dropB = vi.fn(() => true);
    draggable(a, { onDrop: dropA });
    draggable(b, { onDrop: dropB });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointermove", 1, 40, 0));
    b.dispatchEvent(pe("pointerdown", 2, 10, 10));
    b.dispatchEvent(pe("pointermove", 2, 60, 60));
    expect(b.classList.contains("is-dragging")).toBe(false);
    expect(b.style.transform).toBe("");
    b.dispatchEvent(pe("pointerup", 2, 60, 60));
    expect(dropB).not.toHaveBeenCalled();
    // Чужой палец не сломал перетаскивание первой фигуры.
    a.dispatchEvent(pe("pointerup", 1, 40, 0));
    expect(dropA).toHaveBeenCalledTimes(1);
    // После дропа другая фигура спокойно перетаскивается.
    b.dispatchEvent(pe("pointerdown", 3, 0, 0));
    b.dispatchEvent(pe("pointermove", 3, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointerup", 3, 30, 0));
    expect(dropB).toHaveBeenCalledTimes(1);
  });

  it("pointercancel, lostpointercapture, blur и скрытая вкладка освобождают замок", () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const interruptions: Array<(a: HTMLElement) => void> = [
      (a) => a.dispatchEvent(pe("pointercancel", 1)),
      (a) => a.dispatchEvent(pe("lostpointercapture", 1)),
      () => window.dispatchEvent(new Event("blur")),
      () => {
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event("visibilitychange"));
      },
    ];
    for (const interrupt of interruptions) {
      const a = piece();
      const b = piece();
      draggable(a, { onDrop: () => true });
      draggable(b, { onDrop: () => true });
      a.dispatchEvent(pe("pointerdown", 1, 0, 0));
      interrupt(a);
      expect(a.classList.contains("is-dragging")).toBe(false);
      b.dispatchEvent(pe("pointerdown", 2, 0, 0));
      expect(b.classList.contains("is-dragging")).toBe(true);
      b.dispatchEvent(pe("pointercancel", 2));
    }
    hidden.mockRestore();
  });

  it("dispose посреди перетаскивания освобождает замок для других фигур", () => {
    const a = piece();
    const b = piece();
    const disposeA = draggable(a, { onDrop: () => true });
    draggable(b, { onDrop: () => true });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    disposeA();
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointercancel", 2));
  });

  it("узел, ушедший с экрана без dispose, не запирает другие фигуры навсегда", () => {
    const a = piece();
    const b = piece();
    draggable(a, { onDrop: () => true });
    draggable(b, { onDrop: () => true });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.remove();
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointercancel", 2));
  });
});

describe("freeDrag: одна фигура за раз (общий замок с draggable)", () => {
  it("пока одна freeDrag-фигура в перетаскивании, pointerdown по другой игнорируется; после дропа другая перетаскивается", () => {
    const a = piece();
    const b = piece();
    const dropA = vi.fn();
    const dropB = vi.fn();
    freeDrag(a, { onDrop: dropA });
    freeDrag(b, { onDrop: dropB });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointermove", 1, 40, 0));
    b.dispatchEvent(pe("pointerdown", 2, 10, 10));
    b.dispatchEvent(pe("pointermove", 2, 60, 60));
    expect(b.classList.contains("is-dragging")).toBe(false);
    expect(b.style.transform).toBe("");
    b.dispatchEvent(pe("pointerup", 2, 60, 60));
    expect(dropB).not.toHaveBeenCalled();
    // Чужой палец не сломал перетаскивание первой фигуры.
    a.dispatchEvent(pe("pointerup", 1, 40, 0));
    expect(dropA).toHaveBeenCalledTimes(1);
    // После дропа другая фигура спокойно перетаскивается.
    b.dispatchEvent(pe("pointerdown", 3, 0, 0));
    b.dispatchEvent(pe("pointermove", 3, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointerup", 3, 30, 0));
    expect(dropB).toHaveBeenCalledTimes(1);
  });

  it("pointercancel, lostpointercapture, blur, скрытая вкладка и dispose освобождают замок freeDrag", () => {
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const interruptions: Array<(a: HTMLElement, dispose: () => void) => void> = [
      (a) => a.dispatchEvent(pe("pointercancel", 1)),
      (a) => a.dispatchEvent(pe("lostpointercapture", 1)),
      () => window.dispatchEvent(new Event("blur")),
      () => {
        hidden.mockReturnValue(true);
        document.dispatchEvent(new Event("visibilitychange"));
      },
      (_a, dispose) => dispose(),
    ];
    for (const interrupt of interruptions) {
      const a = piece();
      const b = piece();
      const disposeA = freeDrag(a, {});
      freeDrag(b, {});
      a.dispatchEvent(pe("pointerdown", 1, 0, 0));
      a.dispatchEvent(pe("pointermove", 1, 40, 0));
      interrupt(a, disposeA);
      expect(a.classList.contains("is-dragging")).toBe(false);
      b.dispatchEvent(pe("pointerdown", 2, 0, 0));
      b.dispatchEvent(pe("pointermove", 2, 30, 0));
      expect(b.classList.contains("is-dragging")).toBe(true);
      b.dispatchEvent(pe("pointercancel", 2));
    }
    hidden.mockRestore();
  });

  it("нажатие без движения тоже держит замок, а после тапа замок свободен", () => {
    const a = piece();
    const b = piece();
    const tapA = vi.fn();
    freeDrag(a, { onTap: tapA });
    freeDrag(b, {});
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    b.dispatchEvent(pe("pointermove", 2, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(false);
    expect(b.style.transform).toBe("");
    a.dispatchEvent(pe("pointerup", 1, 0, 0));
    expect(tapA).toHaveBeenCalledTimes(1);
    b.dispatchEvent(pe("pointerdown", 3, 0, 0));
    b.dispatchEvent(pe("pointermove", 3, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointercancel", 3));
  });

  it("замок общий: draggable блокирует freeDrag и наоборот", () => {
    const a = piece();
    const b = piece();
    const dropA = vi.fn(() => true);
    const dropB = vi.fn();
    draggable(a, { onDrop: dropA });
    freeDrag(b, { onDrop: dropB });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointermove", 1, 40, 0));
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    b.dispatchEvent(pe("pointermove", 2, 40, 0));
    expect(b.classList.contains("is-dragging")).toBe(false);
    expect(dropB).not.toHaveBeenCalled();
    a.dispatchEvent(pe("pointerup", 1, 40, 0));
    expect(dropA).toHaveBeenCalledTimes(1);
    b.dispatchEvent(pe("pointerdown", 3, 0, 0));
    b.dispatchEvent(pe("pointermove", 3, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointercancel", 3));

    const c = piece();
    const d = piece();
    const dropD = vi.fn(() => true);
    freeDrag(c, {});
    draggable(d, { onDrop: dropD });
    c.dispatchEvent(pe("pointerdown", 4, 0, 0));
    c.dispatchEvent(pe("pointermove", 4, 40, 0));
    d.dispatchEvent(pe("pointerdown", 5, 0, 0));
    expect(d.classList.contains("is-dragging")).toBe(false);
    expect(dropD).not.toHaveBeenCalled();
    c.dispatchEvent(pe("pointerup", 4, 40, 0));
    d.dispatchEvent(pe("pointerdown", 6, 0, 0));
    expect(d.classList.contains("is-dragging")).toBe(true);
    d.dispatchEvent(pe("pointercancel", 6));
  });

  it("freeDrag-узел, ушедший с экрана без dispose, не запирает другие фигуры навсегда", () => {
    const a = piece();
    const b = piece();
    freeDrag(a, {});
    freeDrag(b, {});
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointermove", 1, 40, 0));
    a.remove();
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    b.dispatchEvent(pe("pointermove", 2, 30, 0));
    expect(b.classList.contains("is-dragging")).toBe(true);
    b.dispatchEvent(pe("pointercancel", 2));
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

describe("прерывания: blur, скрытая вкладка, lostpointercapture", () => {
  const hidden = (value: boolean): void => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(value);
  };
  afterEach(() => vi.restoreAllMocks());

  it("draggable: window blur посреди движения возвращает фигуру без onDrop и зовёт onCancel", () => {
    const onDrop = vi.fn(() => true);
    const onCancel = vi.fn();
    const node = piece();
    draggable(node, { onDrop, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    window.dispatchEvent(new Event("blur"));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    // Повторные прерывания ничего не делают и не зовут onCancel снова.
    window.dispatchEvent(new Event("blur"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    // После прерывания тот же палец не завершает перетаскивание.
    node.dispatchEvent(pe("pointerup", 1, 40, 30));
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("draggable: скрытая вкладка прерывает перетаскивание, видимая — нет", () => {
    const onDrop = vi.fn(() => true);
    const onCancel = vi.fn();
    const node = piece();
    draggable(node, { onDrop, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    hidden(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(node.classList.contains("is-dragging")).toBe(true);
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("draggable: lostpointercapture посреди движения возвращает фигуру без onDrop", () => {
    const onDrop = vi.fn(() => true);
    const onCancel = vi.fn();
    const node = piece();
    draggable(node, { onDrop, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    node.dispatchEvent(pe("lostpointercapture", 1));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    // Чужой lostpointercapture не трогает активное перетаскивание.
    node.dispatchEvent(pe("pointerdown", 2, 0, 0));
    node.dispatchEvent(pe("lostpointercapture", 3));
    expect(node.classList.contains("is-dragging")).toBe(true);
  });

  it("draggable: pointercancel зовёт onCancel, dispose посреди движения — тоже", () => {
    const onCancel = vi.fn();
    const a = piece();
    draggable(a, { onDrop: () => true, onCancel });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointercancel", 1));
    expect(onCancel).toHaveBeenCalledTimes(1);
    const b = piece();
    const dispose = draggable(b, { onDrop: () => true, onCancel });
    b.dispatchEvent(pe("pointerdown", 2, 0, 0));
    dispose();
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(b.classList.contains("is-dragging")).toBe(false);
  });

  it("freeDrag: blur посреди движения не вызывает onDrop/onTap и снимает is-dragging", () => {
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const onCancel = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onTap, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    window.dispatchEvent(new Event("blur"));
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("pointerTrack: blur завершает касание как pointercancel, dispose — нет", () => {
    const up = vi.fn();
    const node = piece();
    const stop = pointerTrack(node, { down: () => {}, move: () => {}, up });
    node.dispatchEvent(pe("pointerdown", 1));
    window.dispatchEvent(new Event("blur"));
    expect(up).toHaveBeenCalledTimes(1);
    expect(up.mock.calls[0]![0].type).toBe("pointercancel");
    expect(up.mock.calls[0]![0].pointerId).toBe(1);
    stop();
    // dispose посреди касания не вызывает up и не оставляет слушателей.
    const other = piece();
    const stopOther = pointerTrack(other, { down: () => {}, move: () => {}, up });
    other.dispatchEvent(pe("pointerdown", 2));
    stopOther();
    window.dispatchEvent(new Event("blur"));
    expect(up).toHaveBeenCalledTimes(1);
  });

  it("tap-tap: blur снимает выбор и слушатели на document", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    window.dispatchEvent(new Event("blur"));
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
    document.body.dispatchEvent(pe("pointerdown", 1, 10, 10));
    document.body.dispatchEvent(pe("pointerup", 1, 10, 10));
    expect(onDrop).not.toHaveBeenCalled();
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

describe("прерывания: идемпотентность и уборка слушателей", () => {
  const hidden = (value: boolean): void => {
    vi.spyOn(document, "hidden", "get").mockReturnValue(value);
  };
  afterEach(() => vi.restoreAllMocks());

  it("draggable: все прерывания подряд зовут onCancel ровно один раз", () => {
    const onDrop = vi.fn(() => true);
    const onCancel = vi.fn();
    const node = piece();
    draggable(node, { onDrop, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 30));
    window.dispatchEvent(new Event("blur"));
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    node.dispatchEvent(pe("lostpointercapture", 1));
    node.dispatchEvent(pe("pointercancel", 1, 40, 30));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("draggable: после обычного pointerup прерывания больше не зовут onCancel", () => {
    const onCancel = vi.fn();
    const node = piece();
    draggable(node, { onDrop: () => true, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("pointerup", 1, 40, 0));
    window.dispatchEvent(new Event("blur"));
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    node.dispatchEvent(pe("lostpointercapture", 1));
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("draggable: слушатели прерываний снимаются и после drop, и после abort", () => {
    const node = piece();
    const addWin = vi.spyOn(window, "addEventListener");
    const remWin = vi.spyOn(window, "removeEventListener");
    const addDoc = vi.spyOn(document, "addEventListener");
    const remDoc = vi.spyOn(document, "removeEventListener");
    const addNode = vi.spyOn(node, "addEventListener");
    const remNode = vi.spyOn(node, "removeEventListener");
    const balanced = (): void => {
      const count = (calls: unknown[][], type: string): number => calls.filter((c) => c[0] === type).length;
      expect(count(remWin.mock.calls, "blur")).toBe(count(addWin.mock.calls, "blur"));
      expect(count(remDoc.mock.calls, "visibilitychange")).toBe(count(addDoc.mock.calls, "visibilitychange"));
      expect(count(remNode.mock.calls, "lostpointercapture")).toBe(count(addNode.mock.calls, "lostpointercapture"));
    };
    const dispose = draggable(node, { onDrop: () => true });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("pointerup", 1, 40, 0));
    balanced();
    node.dispatchEvent(pe("pointerdown", 2, 0, 0));
    window.dispatchEvent(new Event("blur"));
    balanced();
    dispose();
    balanced();
  });

  it("draggable: dispose посреди движения зовёт onCancel один раз, дальше прерывания молчат", () => {
    const onCancel = vi.fn();
    const node = piece();
    const dispose = draggable(node, { onDrop: () => true, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 30, 20));
    dispose();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    window.dispatchEvent(new Event("blur"));
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    node.dispatchEvent(pe("lostpointercapture", 1));
    node.dispatchEvent(pe("pointercancel", 1));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("freeDrag: pointercancel зовёт onCancel и не оставляет is-dragging", () => {
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const onCancel = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onTap, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("pointercancel", 1, 40, 0));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("freeDrag: lostpointercapture своего пальца прерывает, чужого — нет", () => {
    const onCancel = vi.fn();
    const onDrop = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("lostpointercapture", 2));
    expect(onCancel).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(true);
    node.dispatchEvent(pe("lostpointercapture", 1));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    node.dispatchEvent(pe("pointerup", 1, 40, 0));
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("freeDrag: скрытая вкладка прерывает, видимая — нет", () => {
    const onCancel = vi.fn();
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const node = piece();
    freeDrag(node, { onDrop, onTap, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    hidden(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onCancel).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(true);
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("freeDrag: все прерывания подряд и dispose зовут onCancel ровно один раз", () => {
    const onCancel = vi.fn();
    const node = piece();
    const dispose = freeDrag(node, { onDrop: () => {}, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    window.dispatchEvent(new Event("blur"));
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    node.dispatchEvent(pe("lostpointercapture", 1));
    node.dispatchEvent(pe("pointercancel", 1));
    dispose();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });

  it("freeDrag: dispose посреди движения зовёт onCancel, после него слушатели молчат", () => {
    const onCancel = vi.fn();
    const onDrop = vi.fn();
    const onTap = vi.fn();
    const node = piece();
    const dispose = freeDrag(node, { onDrop, onTap, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    dispose();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
    window.dispatchEvent(new Event("blur"));
    node.dispatchEvent(pe("pointerup", 1, 40, 0));
    node.dispatchEvent(pe("pointerdown", 2, 0, 0));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    expect(node.classList.contains("is-dragging")).toBe(false);
  });

  it("pointerTrack: lostpointercapture своего пальца завершает касание синтетическим pointercancel", () => {
    const up = vi.fn();
    const node = piece();
    pointerTrack(node, { down: () => {}, move: () => {}, up });
    node.dispatchEvent(pe("pointerdown", 7));
    node.dispatchEvent(pe("lostpointercapture", 8));
    expect(up).not.toHaveBeenCalled();
    node.dispatchEvent(pe("lostpointercapture", 7));
    expect(up).toHaveBeenCalledTimes(1);
    expect(up.mock.calls[0]![0].type).toBe("pointercancel");
    expect(up.mock.calls[0]![0].pointerId).toBe(7);
    window.dispatchEvent(new Event("blur"));
    node.dispatchEvent(pe("lostpointercapture", 7));
    expect(up).toHaveBeenCalledTimes(1);
  });

  it("pointerTrack: скрытая вкладка завершает касание синтетическим pointercancel, видимая — нет", () => {
    const up = vi.fn();
    const node = piece();
    pointerTrack(node, { down: () => {}, move: () => {}, up });
    node.dispatchEvent(pe("pointerdown", 3));
    hidden(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(up).not.toHaveBeenCalled();
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(up).toHaveBeenCalledTimes(1);
    expect(up.mock.calls[0]![0].type).toBe("pointercancel");
    expect(up.mock.calls[0]![0].pointerId).toBe(3);
    window.dispatchEvent(new Event("blur"));
    expect(up).toHaveBeenCalledTimes(1);
  });

  it("pointerTrack: pointercancel от браузера доходит до up, после него прерывания молчат", () => {
    const up = vi.fn();
    const node = piece();
    pointerTrack(node, { down: () => {}, move: () => {}, up });
    node.dispatchEvent(pe("pointerdown", 1));
    node.dispatchEvent(pe("pointercancel", 1));
    expect(up).toHaveBeenCalledTimes(1);
    expect(up.mock.calls[0]![0].type).toBe("pointercancel");
    window.dispatchEvent(new Event("blur"));
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(up).toHaveBeenCalledTimes(1);
  });

  it("tap-tap: скрытая вкладка снимает выбор и слушатели, видимая — нет", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    hidden(false);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(pickedNode()).toBe(node);
    hidden(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
    document.body.dispatchEvent(pe("pointerdown", 1, 10, 10));
    document.body.dispatchEvent(pe("pointerup", 1, 10, 10));
    expect(onDrop).not.toHaveBeenCalled();
  });
});

describe("dropSelectedAt: клавиатурный дроп", () => {
  it("без выбранной фигуры возвращает false и ничего не делает", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(dropSelectedAt({ x: 10, y: 20 })).toBe(false);
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("бросает выбранную фигуру в точку через тот же onDrop и снимает выбор", () => {
    const onDrop = vi.fn(() => true);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    expect(dropSelectedAt({ x: 120, y: 80 })).toBe(true);
    expect(onDrop).toHaveBeenCalledWith({ x: 120, y: 80 });
    expect(pickedNode()).toBeNull();
    expect(node.classList.contains("is-selected")).toBe(false);
    expect(node.style.transform).toBe("");
    expect(dropSelectedAt({ x: 0, y: 0 })).toBe(false);
    expect(onDrop).toHaveBeenCalledTimes(1);
  });

  it("неверный дроп возвращает фигуру без выбора, как тап-тап", () => {
    vi.useFakeTimers();
    const onDrop = vi.fn(() => false as const);
    const node = piece();
    draggable(node, { onDrop });
    expect(selectPiece(node)).toBe(true);
    expect(dropSelectedAt({ x: 50, y: 50 })).toBe(true);
    expect(onDrop).toHaveBeenCalledWith({ x: 50, y: 50 });
    expect(pickedNode()).toBeNull();
    expect(node.style.transform).toBe("");
    vi.advanceTimersByTime(500);
  });

  it("дроп в пустое место мягко возвращает фигуру (is-nope)", () => {
    vi.useFakeTimers();
    const node = piece();
    draggable(node, { onDrop: () => "none" });
    expect(selectPiece(node)).toBe(true);
    expect(dropSelectedAt({ x: 5, y: 5 })).toBe(true);
    expect(node.classList.contains("is-nope")).toBe(true);
    vi.advanceTimersByTime(450);
    expect(node.classList.contains("is-nope")).toBe(false);
    expect(pickedNode()).toBeNull();
  });
});

describe("захват указателя может не удаться", () => {
  it("draggable: setPointerCapture бросает — перетаскивание всё равно работает", () => {
    const node = piece();
    node.setPointerCapture = vi.fn(() => {
      throw new Error("pointer gone");
    });
    const onDrop = vi.fn(() => true);
    draggable(node, { onDrop });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    expect(node.classList.contains("is-dragging")).toBe(true);
    node.dispatchEvent(pe("pointermove", 1, 40, 0));
    node.dispatchEvent(pe("pointerup", 1, 40, 0));
    expect(onDrop).toHaveBeenCalledTimes(1);
  });

  it("freeDrag и pointerTrack переживают отказ захвата", () => {
    const a = piece();
    a.setPointerCapture = vi.fn(() => {
      throw new Error("pointer gone");
    });
    const onDrop = vi.fn();
    freeDrag(a, { onDrop });
    a.dispatchEvent(pe("pointerdown", 1, 0, 0));
    a.dispatchEvent(pe("pointermove", 1, 30, 0));
    a.dispatchEvent(pe("pointerup", 1, 30, 0));
    expect(onDrop).toHaveBeenCalledTimes(1);
    const b = piece();
    b.setPointerCapture = vi.fn(() => {
      throw new Error("pointer gone");
    });
    const up = vi.fn();
    pointerTrack(b, { down: () => {}, move: () => {}, up });
    b.dispatchEvent(pe("pointerdown", 1));
    b.dispatchEvent(pe("pointerup", 1));
    expect(up).toHaveBeenCalledTimes(1);
  });

  it("releasePointerCapture бросает при прерывании — abort не падает", () => {
    const node = piece();
    node.setPointerCapture = vi.fn();
    node.hasPointerCapture = vi.fn(() => true);
    node.releasePointerCapture = vi.fn(() => {
      throw new Error("pointer gone");
    });
    const onCancel = vi.fn();
    draggable(node, { onDrop: () => true, onCancel });
    node.dispatchEvent(pe("pointerdown", 1, 0, 0));
    expect(() => window.dispatchEvent(new Event("blur"))).not.toThrow();
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(node.classList.contains("is-dragging")).toBe(false);
    expect(node.style.transform).toBe("");
  });
});

describe("v17: hit/nope timers and the click trap", () => {
  const noAnimation = (): void => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ animationName: "none" } as unknown as CSSStyleDeclaration);
  };

  it("a second hit replaces the first removal timer (the class is not stripped early)", () => {
    vi.useFakeTimers();
    noAnimation();
    const node = piece();
    hit(node);
    vi.advanceTimersByTime(20); // rAF
    expect(node.classList.contains("hit")).toBe(true);
    vi.advanceTimersByTime(200);
    hit(node); // a fresh bounce: the old 260 ms timer must not strip it
    vi.advanceTimersByTime(20);
    vi.advanceTimersByTime(100); // past the first timer's deadline
    expect(node.classList.contains("hit")).toBe(true);
    vi.advanceTimersByTime(200); // the second timer has now fired
    expect(node.classList.contains("hit")).toBe(false);
  });

  it("a second nope replaces the first removal timer", () => {
    vi.useFakeTimers();
    const node = piece();
    nope(node);
    expect(node.classList.contains("is-nope")).toBe(true);
    vi.advanceTimersByTime(300);
    nope(node);
    vi.advanceTimersByTime(200); // past the first 450 ms deadline
    expect(node.classList.contains("is-nope")).toBe(true);
    vi.advanceTimersByTime(300); // 300 + 450 since the second nope
    expect(node.classList.contains("is-nope")).toBe(false);
  });

  it("the tap-drop click trap eats exactly one click and never leaks a listener", () => {
    vi.useFakeTimers();
    const node = piece();
    draggable(node, { onDrop: () => "none" });
    const button = document.body.appendChild(document.createElement("button"));
    const pressed = vi.fn();
    button.addEventListener("click", pressed);

    const tapDrop = (): void => {
      expect(selectPiece(node)).toBe(true);
      document.body.dispatchEvent(pe("pointerdown", 1, 5, 5));
      document.body.dispatchEvent(pe("pointerup", 1, 5, 5));
    };
    tapDrop();
    tapDrop(); // repeated drops must not pile up capture listeners
    expect(pickedNode()).toBeNull();

    button.dispatchEvent(new Event("click", { bubbles: true, cancelable: true }));
    expect(pressed).not.toHaveBeenCalled(); // the drop's click is eaten
    vi.advanceTimersByTime(400);
    button.dispatchEvent(new Event("click", { bubbles: true, cancelable: true }));
    expect(pressed).toHaveBeenCalledTimes(1); // later clicks pass: no stale listener
    vi.advanceTimersByTime(800);
    button.dispatchEvent(new Event("click", { bubbles: true, cancelable: true }));
    expect(pressed).toHaveBeenCalledTimes(2);
  });
});
