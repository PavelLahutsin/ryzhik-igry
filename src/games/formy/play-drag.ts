import { audio, NOTES } from "../../shared/audio";
import { centre, showDrag } from "../../shared/guide";
import { character } from "../../shared/assets";
import { el, replayClass } from "../../shared/dom";
import { draggable, dropTarget } from "../../shared/drag";
import { createScope } from "../../shared/lifecycle";
import type { PlayApi } from "../../shared/levelgame";
import { OBJECTS, OBJECT_GENDER } from "../../shared/objects";
import { shuffle } from "../../shared/rng";
import { createAutoHint } from "../../shared/autoHint";
import { svgNode } from "../../shared/ui";
import { blockSvg, figSvg, holeSvg, PLATE, POLE, RING_COLORS, shapeIcon, TABLE, THINGS } from "./art";
import { canStack, figName, matches, nextInOrder, nextRing, SHAPE_NAME, sizedName, starsFor, whoFits, type Dim, type Shape, type Size } from "./logic";
import type { FamilyLevel, FormLevel, OrderLevel, PyramidLevel, Sort2Level, SorterLevel, ThingId, ThingsLevel } from "./levels";
import { demoFor } from "./demos";
import { demoKey, FORMY_RESULT_VOICE } from "./voice";
import { calmMotion, sayIf, SIZE_OWNER, spokenTask, targetAt, taskBar, trialDemo, type Item, type Setup, type Target } from "./play-common";
import { measureNode } from "./thumbs";

/** The drag modes: family, pyramid, sorter, order, sort2, things. */
export function play(stage: HTMLElement, level: FormLevel, _index: number, api: PlayApi): () => void {
  const scope = createScope();
  const { later } = scope;
  let misses = 0;
  let hints = 0;
  const autoHint = createAutoHint();
  let placed = 0;

  const bar = taskBar(level);
  const guide = bar.node;
  const say = bar.say;

  const setup =
    level.mode === "family"
      ? familySetup(level)
      : level.mode === "pyramid"
        ? pyramidSetup(level)
        : level.mode === "sorter"
          ? sorterSetup(level)
          : level.mode === "order"
            ? orderSetup(level)
            : level.mode === "sort2"
              ? sort2Setup(level)
              : thingsSetup(level as ThingsLevel);
  const tray = el("div", { class: `fm-tray fm-tray--${level.mode}` });
  for (const item of shuffle(setup.items)) tray.append(item.node);
  const layout = el("div", { class: `fm-layout fm-layout--${level.mode}` }, [guide, setup.area, tray]);
  stage.append(layout);
  // v23: Ryzhik says the task (after the game's name, if it is still being said).
  audio.say(spokenTask(level), { after: true });
  const trial = trialDemo(layout, level, later, scope.listen);
  const total = setup.items.length;
  bar.dots(0, total);
  for (const item of setup.items) item.node.dataset.key = item.key;
  for (const t of setup.targets) t.node.dataset.key = t.key;

  for (const item of setup.items) {
    // The browser can drop the pointer capture without pointerup/pointercancel
    // (the window loses focus, the app goes to the background). Then draggable would
    // keep the old pointer and ignore the next touch: treat it as pointercancel.
    // After a normal pointerup the drag has already forgotten the pointer, so this is a no-op.
    scope.listen(item.node, "lostpointercapture", (e) => {
      const lost = e as PointerEvent;
      const cancel =
        typeof PointerEvent === "function"
          ? new PointerEvent("pointercancel", { pointerId: lost.pointerId })
          : (Object.assign(new Event("pointercancel"), { pointerId: lost.pointerId }) as PointerEvent);
      item.node.dispatchEvent(cancel);
    });
    scope.add(
      draggable(item.node, {
        onStart: () => {
          audio.unlock();
          audio.play("pick");
        },
        onMove: (p) => {
          const over = targetAt(p, setup.targets);
          for (const t of setup.targets) t.node.classList.toggle("is-over", t === over);
        },
        onDrop: (p) => {
          for (const t of setup.targets) t.node.classList.remove("is-over");
          const takes = (t: Target): boolean => (setup.accept ? setup.accept(item, t) : matches(item.key, t.key) === "ok");
          // The right target takes it anywhere on its box; a wrong one counts
          // only on the target itself (0.45 of its size) — beside it is no mistake.
          const near = targetAt(p, setup.targets);
          const zone = dropTarget(p, setup.targets.map((t) => t.node.getBoundingClientRect()));
          const target = near && takes(near) ? near : zone >= 0 ? setup.targets[zone]! : null;
          if (!target) return "none";
          const ok = takes(target);
          if (!ok) {
            misses++;
            audio.play("boing");
            replayClass(target.node, "is-wrong");
            say(setup.wrongText(item, target));
            sayIf(level.mode === "sorter" ? FORMY_RESULT_VOICE.miss.sorter : level.mode === "order" ? FORMY_RESULT_VOICE.miss.order : undefined);
            if (autoHint.recordMiss()) showHint();
            return false;
          }
          autoHint.reset();
          placed++;
          bar.dots(placed, total);
          item.node.classList.add("is-placed");
          setup.onPlaced(item, target, placed);
          if (placed === total) {
            api.setHint(null);
            audio.play("magic");
            say(level.done);
            setup.area.classList.add("is-done");
            later(() => api.win(starsFor(misses, hints, total), level.done), 1600);
          }
          return true;
        },
      }),
    );
  }

  // The hand shows the move: on the trial pair when there is one, else on the next move (free, no penalty).
  api.setDemo(() => {
    if (demoFor(demoKey(level))) return trial.run();
    const pair = setup.hintPair();
    if (pair) showDrag(centre(pair[0].node), centre(pair[1].node));
  });
  trial.firstTime();
  function showHint(): void {
    const pair = setup.hintPair();
    if (!pair) return;
    if (autoHint.recordShown(pair[0].node)) hints++;
    replayClass(pair[0].node, "is-hint");
    replayClass(pair[1].node, "is-hint");
  }
  api.setHint(showHint);

  return scope.dispose;

  // ------------------------------------------------------------ modes

  function familySetup(l: FamilyLevel): Setup {
    // A kitchen table: the family sits behind it, each with a plate in front —
    // the plates are where the things go.
    const people = el("div", { class: "fm-family__people" });
    const area = el("div", { class: "fm-family" }, [people, svgNode(TABLE, "fm-table")]);
    const targets: Target[] = l.sizes.map((size) => {
      const owner = SIZE_OWNER[size];
      const plate = el("div", { class: "fm-plate" }, [svgNode(PLATE, "fm-plate__art"), el("div", { class: "fm-plate__in" })]);
      const node = el("div", { class: `fm-member fm-size--${size}`, attrs: { "aria-label": owner.name } }, [
        el("img", { class: "fm-member__fig", attrs: { src: character(owner.char), alt: "", draggable: "false" } }),
        plate,
        el("span", { class: "fm-member__name", text: owner.name }),
      ]);
      people.append(node);
      return { node, key: size };
    });
    const items: Item[] = [];
    for (const obj of l.objects)
      for (const size of l.sizes) {
        const node = el("div", { class: `fm-item fm-size--${size}` }, [svgNode(OBJECTS[obj].svg, "fm-item__art")]);
        items.push({ node, key: size, name: sizedName(size, OBJECTS[obj].name, OBJECT_GENDER[obj]), gender: OBJECT_GENDER[obj] });
      }
    return {
      area,
      targets,
      items,
      onPlaced: (item, target) => {
        const art = item.node.querySelector(".fm-item__art")!.cloneNode(true) as HTMLElement;
        art.className = `fm-plate__thing fm-size--${item.key}`;
        target.node.querySelector(".fm-plate__in")!.append(art);
        replayClass(target.node, "is-happy");
        audio.play("yum");
        say(`${item.name} — ${SIZE_OWNER[item.key as Size].who}! Спасибо!`);
        if (placed < total) sayIf(FORMY_RESULT_VOICE.ok.family);
      },
      wrongText: (item) => `${item.name}… ${whoFits(item.gender ?? "n")}`,
      hintPair: () => {
        const item = items.find((i) => !i.node.classList.contains("is-placed"));
        const target = item && targets.find((t) => t.key === item.key);
        return item && target ? [item, target] : null;
      },
    };
  }

  function pyramidSetup(l: PyramidLevel): Setup {
    const stack: number[] = [];
    const stackBox = el("div", { class: "fm-stack" });
    const pole = el("div", { class: "fm-pole" }, [svgNode(POLE, "fm-pole__art"), stackBox, el("i", { class: "fm-pole__cap" })]);
    const area = el("div", { class: "fm-pyramid" }, [pole]);
    const target: Target = { node: pole, key: "pole" };
    const width = (rank: number): number => 34 + (rank / l.rings) * 62;
    const items: Item[] = Array.from({ length: l.rings }, (_, i) => {
      const rank = i + 1;
      const node = el("div", {
        class: "fm-ring",
        style: { "--w": `${width(rank)}%`, "--wn": String(width(rank) / 100), "--c": RING_COLORS[(rank - 1) % RING_COLORS.length]! } as Record<string, string>,
      });
      return { node, key: String(rank), name: "колечко" };
    });
    return {
      area,
      targets: [target],
      items,
      accept: (item) => canStack(stack, l.rings, Number(item.key)),
      onPlaced: (item, _t, count) => {
        const rank = Number(item.key);
        stack.push(rank);
        const ring = el("div", {
          class: "fm-ring fm-ring--on",
          style: { "--w": `${width(rank)}%`, "--c": RING_COLORS[(rank - 1) % RING_COLORS.length]!, bottom: `${10 + (count - 1) * (78 / l.rings)}%`, height: `${78 / l.rings - 1}%` } as Record<string, string>,
        });
        stackBox.append(ring);
        audio.tone(NOTES[Math.min(count - 1, NOTES.length - 1)]!, 0.2);
        say(nextRing(stack, l.rings) ? "Дальше — колечко поменьше!" : "Готово!");
        if (nextRing(stack, l.rings)) sayIf(FORMY_RESULT_VOICE.ok["pyramid:ring"]);
      },
      wrongText: () => (stack.length ? "Это колечко не подходит. Ищи самое большое из оставшихся!" : "Сначала самое большое колечко!"),
      hintPair: () => {
        const want = nextRing(stack, l.rings);
        const item = items.find((i) => Number(i.key) === want);
        return item ? [item, target] : null;
      },
    };
  }

  function sorterSetup(l: SorterLevel): Setup {
    const lid = el("div", { class: `fm-box__lid fm-box__lid--${l.shapes.length}` });
    const area = el("div", { class: "fm-box" }, [lid, el("div", { class: "fm-box__front" })]);
    const targets: Target[] = l.shapes.map((shape) => {
      const node = el("div", { class: "fm-hole", attrs: { "aria-label": SHAPE_NAME[shape] } }, [svgNode(holeSvg(shape), "fm-hole__art")]);
      lid.append(node);
      return { node, key: shape };
    });
    const items: Item[] = [];
    for (const shape of l.shapes)
      for (let k = 0; k < l.perShape; k++) items.push({ node: el("div", { class: "fm-block" }, [svgNode(blockSvg(shape), "fm-block__art")]), key: shape, name: SHAPE_NAME[shape] });
    return {
      area,
      targets,
      items,
      onPlaced: (item, target) => {
        if (!calmMotion()) {
          const fall = svgNode(blockSvg(item.key as Shape), "fm-fall");
          target.node.append(fall);
          later(() => fall.remove(), 700);
        }
        replayClass(target.node, "is-got");
        audio.play("pop");
        say(`${item.name}!`);
        sayIf(FORMY_RESULT_VOICE.shapeName[item.key as Shape]);
      },
      wrongText: (item, target) => `Это ${item.name.toLowerCase()}, а окошко — ${SHAPE_NAME[target.key as Shape].toLowerCase()}.`,
      hintPair: () => {
        const item = items.find((i) => !i.node.classList.contains("is-placed"));
        const target = item && targets.find((t) => t.key === item.key);
        return item && target ? [item, target] : null;
      },
    };
  }

  function orderSetup(l: OrderLevel): Setup {
    // A shelf with numbered places; things go on it one by one, in order.
    const placedRanks: number[] = [];
    const slots = Array.from({ length: l.count }, (_, i) => el("div", { class: "fm-slot" }, [el("b", { class: "fm-slot__n", text: String(i + 1) })]));
    const shelf = el("div", { class: `fm-shelf fm-shelf--${l.dim}`, attrs: { "aria-label": "Полочка" } }, [el("div", { class: "fm-shelf__row" }, slots), el("i", { class: "fm-shelf__board" })]);
    const area = el("div", { class: "fm-order" }, [shelf]);
    const target: Target = { node: shelf, key: "shelf" };
    const items: Item[] = Array.from({ length: l.count }, (_, i) => {
      const v = i + 1;
      return { node: el("div", { class: `fm-item fm-item--m fm-item--${l.dim}` }, [measureNode(l.dim, v, l.count, "fm-item__art", l.object)]), key: String(v), name: "" };
    });
    const next = (): number => nextInOrder(placedRanks.length, l.count, l.dir);
    const first = l.dir === "up" ? FIRST_UP[l.dim] : FIRST_DOWN[l.dim];
    return {
      area,
      targets: [target],
      items,
      accept: (item) => Number(item.key) === next(),
      onPlaced: (item, _t, count) => {
        placedRanks.push(Number(item.key));
        const art = item.node.querySelector(".fm-item__art")!.cloneNode(true) as HTMLElement;
        art.className = `fm-slot__thing ${(item.node.querySelector(".fm-item__art") as HTMLElement).className.replace("fm-item__art", "")}`.trim();
        art.style.cssText = (item.node.querySelector(".fm-item__art") as HTMLElement).style.cssText;
        slots[count - 1]!.append(art);
        slots[count - 1]!.classList.add("is-full");
        audio.tone(NOTES[Math.min(count - 1, NOTES.length - 1)]!, 0.2);
        say(next() ? "Дальше — следующий по порядку!" : "Готово — всё по порядку!");
      },
      wrongText: () => (placedRanks.length ? "Не тот. Ищи следующий по порядку!" : `Сначала — ${first}!`),
      hintPair: () => {
        const item = items.find((i) => Number(i.key) === next());
        return item ? [item, target] : null;
      },
    };
  }

  function sort2Setup(l: Sort2Level): Setup {
    // Boxes with a picture of a coloured shape on the front.
    const area = el("div", { class: `fm-shelves fm-shelves--${l.bins.length}` });
    const targets: Target[] = l.bins.map((b) => {
      const name = figName(b);
      const node = el("div", { class: "fm-bin fm-bin--fig", attrs: { "aria-label": name } }, [svgNode(figSvg({ ...b, size: 3 }), "fm-bin__label"), el("div", { class: "fm-bin__in" })]);
      area.append(node);
      return { node, key: `${b.shape}:${b.tint}` };
    });
    const items: Item[] = [];
    for (const b of l.bins)
      for (let k = 0; k < l.per; k++) items.push({ node: el("div", { class: "fm-block" }, [svgNode(figSvg({ ...b, size: 3 }), "fm-block__art")]), key: `${b.shape}:${b.tint}`, name: figName(b) });
    return {
      area,
      targets,
      items,
      onPlaced: (item, target) => {
        const copy = item.node.querySelector(".fm-block__art")!.cloneNode(true) as HTMLElement;
        copy.className = "fm-bin__thing";
        target.node.querySelector(".fm-bin__in")!.append(copy);
        replayClass(target.node, "is-got");
        audio.play("snap");
        say(`${item.name}!`);
      },
      wrongText: (item, target) => {
        const [shape, tint] = item.key.split(":");
        const [ts, tt] = target.key.split(":");
        if (shape === ts) return `Форма та же, а цвет другой. ${item.name} — ищи коробку такого цвета.`;
        if (tint === tt) return `Цвет тот же, а форма другая. Ищи коробку с ${SHAPE_INSTR[shape as Shape]}.`;
        return `${item.name}? Посмотри на цвет и на форму.`;
      },
      hintPair: () => {
        const item = items.find((i) => !i.node.classList.contains("is-placed"));
        const target = item && targets.find((t) => t.key === item.key);
        return item && target ? [item, target] : null;
      },
    };
  }

  function thingsSetup(l: ThingsLevel): Setup {
    const area = el("div", { class: "fm-shelves" });
    const targets: Target[] = l.baskets.map((shape) => {
      const node = el("div", { class: "fm-bin", attrs: { "aria-label": SHAPE_NAME[shape] } }, [
        svgNode(shapeIcon(shape), "fm-bin__label"),
        el("span", { class: "fm-bin__name", text: SHAPE_NAME[shape] }),
        el("div", { class: "fm-bin__in" }),
      ]);
      area.append(node);
      return { node, key: shape };
    });
    const art = (id: ThingId): { name: string; art: string } =>
      id === "ball" || id === "cube" ? { name: OBJECTS[id].name, art: OBJECTS[id].svg } : THINGS[id];
    const items: Item[] = l.things.map((t) => {
      const a = art(t.id);
      return { node: el("div", { class: "fm-item fm-item--thing" }, [svgNode(a.art, "fm-item__art")]), key: t.shape, name: a.name };
    });
    return {
      area,
      targets,
      items,
      onPlaced: (item, target) => {
        const copy = item.node.querySelector(".fm-item__art")!.cloneNode(true) as HTMLElement;
        copy.className = "fm-bin__thing";
        target.node.querySelector(".fm-bin__in")!.append(copy);
        replayClass(target.node, "is-got");
        audio.play("snap");
        say(`${item.name} — похоже на ${SHAPE_NAME[item.key as Shape].toLowerCase()}!`);
      },
      wrongText: (item) => `${item.name}? Посмотри на форму ещё раз.`,
      hintPair: () => {
        const item = items.find((i) => !i.node.classList.contains("is-placed"));
        const target = item && targets.find((t) => t.key === item.key);
        return item && target ? [item, target] : null;
      },
    };
  }
}

/** Who goes first on the shelf. */
const FIRST_UP: Record<Dim, string> = { size: "самый маленький", length: "самый короткий", height: "самая низкая", thick: "самая тонкая" };
const FIRST_DOWN: Record<Dim, string> = { size: "самый большой", length: "самый длинный", height: "самая высокая", thick: "самая толстая" };

/** «с кругом», «со звездой» — for the hint lines. */
const SHAPE_INSTR: Record<Shape, string> = {
  circle: "кругом",
  square: "квадратом",
  triangle: "треугольником",
  star: "звездой",
  heart: "сердечком",
  rhombus: "ромбом",
  oval: "овалом",
  rect: "прямоугольником",
  pentagon: "пятиугольником",
  hexagon: "шестиугольником",
};
