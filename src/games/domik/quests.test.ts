/**
 * «Домик Рыжика» — задания комнат: данные ссылаются на настоящие предметы,
 * места и героев, а цепочка из трёх заданий доводится до конца в каждой комнате.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCENE_META } from "./meta";
import {
  activeQuest,
  doneIn,
  goalMatches,
  goalOf,
  nextRoomId,
  questFindId,
  questProblems,
  questsOf,
  QUESTS,
  roomComplete,
  startRun,
  stepRun,
  targetOf,
  type Goal,
  type Quest,
  type QuestEvent,
} from "./quests";

const ORDER = SCENE_META.map((s) => s.id);

/** События, которые ребёнок делает пальцем: нажатие, посадка, угощение. */
function eventsFor(goal: Goal): QuestEvent[] {
  switch (goal.kind) {
    case "sit":
      return [{ kind: "sit", seat: goal.seat, char: "ryzhik" }];
    case "tap":
      return Array.from({ length: goal.times ?? 1 }, () => ({ kind: "tap", prop: goal.prop, on: goal.on }));
    case "feed":
      return [{ kind: "give", item: goal.food, to: goal.to }];
    case "play":
      return [{ kind: "give", item: "ball", to: goal.to }];
    case "night":
      return [{ kind: "night", on: goal.on }];
  }
}

/** Проходит комнату до конца: возвращает номера находок выполненных заданий. */
function walkRoom(roomId: string): string[] {
  const finds: string[] = [];
  for (const quest of questsOf(roomId)) {
    let run = startRun(quest);
    let done = false;
    for (const goal of quest.goals) {
      for (const e of eventsFor(goal)) {
        const res = stepRun(run, quest, e);
        run = res.run;
        done = res.questDone;
        if (done) break;
      }
      if (done) break;
    }
    expect(done, quest.id).toBe(true);
    finds.push(questFindId(quest.id));
  }
  return finds;
}

describe("«Домик Рыжика» — задания комнат", () => {
  it("все девять комнат имеют три задания, и каждое ссылается на настоящий предмет, место или героя", () => {
    expect(ORDER).toEqual(["dom", "sad", "les", "rechka", "detskaya", "plyazh", "dvor", "cherdak", "veranda"]);
    expect(questProblems(SCENE_META)).toEqual([]);
    for (const room of SCENE_META) expect(questsOf(room.id), room.id).toHaveLength(3);
  });

  it("номера заданий не повторяются и начинаются с номера комнаты", () => {
    const ids = Object.values(QUESTS).flat().map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(27);
    for (const [room, list] of Object.entries(QUESTS)) {
      list.forEach((q, i) => expect(q.id, room).toBe(`${room}-${i + 1}`));
    }
  });

  it("в каждой комнате первое задание сажает Рыжика на её место, и все места заняты заданиями", () => {
    for (const room of SCENE_META) {
      const first = questsOf(room.id)[0]!;
      const goal = first.goals[0]!;
      expect(goal.kind, room.id).toBe("sit");
      expect(room.seats.map((s) => s.id), room.id).toContain(goal.kind === "sit" ? goal.seat : "");
      const used = questsOf(room.id).flatMap((q) => q.goals.filter((g) => g.kind === "sit").map((g) => (g.kind === "sit" ? g.seat : "")));
      for (const seat of room.seats) expect(used, `${room.id}:${seat.id}`).toContain(seat.id);
    }
  });

  it("прохождение до конца: dom, sad и les (и остальные комнаты тоже)", () => {
    for (const room of ORDER) {
      const finds = walkRoom(room);
      expect(finds, room).toHaveLength(3);
      expect(roomComplete(room, finds), room).toBe(true);
      expect(activeQuest(room, finds), room).toBeNull();
      expect(doneIn(room, finds), room).toEqual(finds);
    }
  });

  it("задания выполняются по очереди: пока первое не готово, второе не начинается", () => {
    const list = questsOf("dom");
    expect(activeQuest("dom", [])?.quest.id).toBe(list[0]!.id);
    expect(activeQuest("dom", [])?.index).toBe(0);
    expect(activeQuest("dom", [questFindId(list[0]!.id)])?.index).toBe(1);
    expect(activeQuest("dom", [questFindId(list[0]!.id), questFindId(list[1]!.id)])?.index).toBe(2);
    expect(roomComplete("dom", [questFindId(list[0]!.id)])).toBe(false);
    // Чужие находки и сюрпризы не считаются заданиями.
    expect(doneIn("dom", ["night", "dom:lamp", "seat:bed", "quest:sad-1"])).toEqual([]);
    expect(activeQuest("dom", ["night", "dom:lamp"])?.index).toBe(0);
  });

  it("шаг задания считается только по своему предмету, месту и герою", () => {
    const bed = questsOf("dom")[0]!.goals[0]!;
    expect(goalMatches(bed, { kind: "sit", seat: "bed", char: "ryzhik" })).toBe(true);
    expect(goalMatches(bed, { kind: "sit", seat: "bed", char: "mama" })).toBe(false);
    expect(goalMatches(bed, { kind: "sit", seat: "swing", char: "ryzhik" })).toBe(false);
    expect(goalMatches(bed, { kind: "tap", prop: "bed" })).toBe(false);

    const lamp = questsOf("dom")[2]!.goals[0]!;
    expect(goalMatches(lamp, { kind: "tap", prop: "lamp", on: true })).toBe(true);
    expect(goalMatches(lamp, { kind: "tap", prop: "lamp", on: false })).toBe(false);

    const apple = questsOf("sad")[1]!.goals[1]!;
    expect(goalMatches(apple, { kind: "give", item: "apple", to: "ryzhik" })).toBe(true);
    expect(goalMatches(apple, { kind: "give", item: "carrot", to: "ryzhik" })).toBe(false);
    expect(goalMatches(apple, { kind: "give", item: "apple", to: "belka" })).toBe(false);

    const toy = questsOf("dom")[1]!.goals[1]!;
    expect(goalMatches(toy, { kind: "give", item: "car", to: "ryzhik" })).toBe(true);
    expect(goalMatches(toy, { kind: "give", item: "apple", to: "ryzhik" })).toBe(false);

    const night = questsOf("cherdak")[1]!.goals[0]!;
    expect(goalMatches(night, { kind: "night", on: true })).toBe(true);
    expect(goalMatches(night, { kind: "night", on: false })).toBe(false);
  });

  it("несколько нажатий считаются по одному, и лишнее нажатие не мешает", () => {
    const quest = questsOf("detskaya")[1]!; // пирамидка из кубиков, три нажатия
    const goal = quest.goals[0]!;
    const need = goal.kind === "tap" ? (goal.times ?? 1) : 1;
    expect(need).toBe(3);
    let run = startRun(quest);
    expect(need - run.taps).toBe(3);
    run = stepRun(run, quest, { kind: "tap", prop: "blocks" }).run;
    expect(run.taps).toBe(1);
    expect(need - run.taps).toBe(2);
    run = stepRun(run, quest, { kind: "tap", prop: "blocks" }).run;
    const last = stepRun(run, quest, { kind: "tap", prop: "blocks" });
    expect(last.questDone).toBe(true);
    expect(last.goalDone).toBe(true);
    // Не тот предмет не двигает задание.
    const wrong = stepRun(startRun(quest), quest, { kind: "tap", prop: "drum" });
    expect(wrong.run.taps).toBe(0);
    expect(wrong.questDone).toBe(false);
  });

  it("двухшаговое задание переходит ко второму шагу и заканчивается вместе с ним", () => {
    const quest = questsOf("sad")[2]!; // лейка, потом клумба
    let run = startRun(quest);
    const first = stepRun(run, quest, { kind: "tap", prop: "can" });
    expect(first.goalDone).toBe(true);
    expect(first.questDone).toBe(false);
    run = first.run;
    const next = goalOf(quest, run)!;
    expect(next.kind).toBe("tap");
    expect(next.kind === "tap" ? next.prop : "").toBe("flowerbed");
    const second = stepRun(run, quest, { kind: "tap", prop: "flowerbed" });
    expect(second.questDone).toBe(true);
  });

  it("подсказка ведёт к цели: предмет, место, герой или кнопка ночи", () => {
    expect(targetOf(questsOf("dom")[0]!.goals[0]!)).toEqual({ kind: "seat", id: "bed" });
    expect(targetOf(questsOf("dom")[2]!.goals[0]!)).toEqual({ kind: "prop", id: "lamp" });
    expect(targetOf(questsOf("sad")[1]!.goals[1]!)).toEqual({ kind: "char", id: "ryzhik" });
    expect(targetOf(questsOf("cherdak")[1]!.goals[0]!)).toEqual({ kind: "night", id: "night" });
  });

  it("следующая комната идёт по порядку и после последней возвращает первую", () => {
    expect(nextRoomId("dom", ORDER)).toBe("sad");
    expect(nextRoomId("dvor", ORDER)).toBe("cherdak");
    expect(nextRoomId("veranda", ORDER)).toBe("dom");
  });

  it("номера находок заданий не пересекаются с сюрпризами комнаты", () => {
    const ids = Object.values(QUESTS).flat().map((q) => questFindId(q.id));
    for (const id of ids) expect(id.startsWith("quest:")).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain("seat:bed");
    expect(ids).not.toContain("night");
  });

  it("тексты заданий и радость Рыжика — детские, на «ты», без запрещённых слов и гендерных форм", () => {
    const lines: string[] = [];
    for (const quest of Object.values(QUESTS).flat() as Quest[]) {
      lines.push(quest.cheer.phrase, ...quest.goals.map((g) => g.text));
    }
    for (const line of lines) {
      expect(line, line).not.toMatch(/молодец|умница|мастер|сыщик|сынок|3D/iu);
      expect(line, line).not.toMatch(/(?:сделал|сделала|попробовал|попробовала|пришёл|пришла|сел|села|взял|взяла|молодц)/iu);
      expect(line.trim().length, line).toBeGreaterThan(3);
      expect(line, line).toMatch(/[.!?…]$/u);
    }
    const all = lines.join(" ");
    // Буква «ё» там, где она нужна.
    for (const word of ["пенёк", "зёрнышки", "плетёное", "клумбу", "Рыжика"]) expect(all).toContain(word);
    expect(all).not.toMatch(/пенек|зернышки|плетеное/iu);
  });

  it("у незнакомого комнаты заданий нет, и она остаётся свободной игрой", () => {
    expect(questsOf("net-takoy")).toEqual([]);
    expect(activeQuest("net-takoy", [])).toBeNull();
    expect(roomComplete("net-takoy", [])).toBe(false);
  });

  it("панель задания стоит над миром отдельной строкой и не закрывает героев", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    // Мир занимает оставшуюся высоту, а не лежит под панелью.
    expect(css).toMatch(/\.dm-scroll \{[\s\S]*?position: relative;[\s\S]*?flex: 1;[\s\S]*?min-height: 0;/);
    expect(css).toMatch(/\.dm-quest \{[\s\S]*?flex: none;/);
    // На узком телефоне текст получает всю ширину, на коротком ландшафте панель ниже.
    expect(css).toMatch(/@media \(max-width: 520px\) \{[\s\S]*?\.dm-quest__text \{[\s\S]*?flex: 1 1 100%;/);
    expect(css).toMatch(/@media \(max-height: 500px\) \{[\s\S]*?\.dm-quest \{[\s\S]*?min-height: 44px/);
  });
});
