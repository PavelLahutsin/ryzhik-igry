/**
 * «Домик Рыжика»: три понятных задания в каждой из девяти комнат.
 * Только данные и правила, без DOM: что сделать, чем это кончается для
 * Рыжика и как понять, что задание выполнено. Комната остаётся свободной
 * игрой — задания ничего не запирают и ничего не отнимают.
 */
import { isFood, type CarryId, type CharId, type FoodId } from "./logic";
import type { SoundKind } from "../../shared/sounds";

/** Один шаг задания: посадить Рыжика, нажать на предмет, угостить, сменить день/ночь. */
export type Goal =
  /** Рыжик сам подбегает и садится: и перетаскиванием, и нажатием на место. */
  | { kind: "sit"; seat: string; text: string }
  | { kind: "tap"; prop: string; text: string; times?: number; on?: boolean }
  | { kind: "feed"; food: FoodId; to: CharId; from: string; text: string }
  | { kind: "play"; to: CharId; from: string; text: string }
  | { kind: "night"; on: boolean; text: string };

/** Что случилось в комнате: то же самое приходит и от перетаскивания, и от нажатия. */
export type QuestEvent =
  | { kind: "sit"; seat: string; char: CharId }
  | { kind: "tap"; prop: string; on?: boolean }
  | { kind: "give"; item: CarryId; to: CharId }
  | { kind: "night"; on: boolean };

export type CheerAnim = "hop" | "dance" | "chew" | "rock" | "sleep" | "swing";
export type CheerFx = "star" | "heart" | "spark" | "note" | "bubble";

/** Чем Рыжик отвечает на выполненное задание. */
export type Cheer = { anim: CheerAnim; phrase: string; fx: CheerFx; sound: SoundKind };

export type Quest = { id: string; goals: Goal[]; cheer: Cheer };

export const QUESTS: Record<string, Quest[]> = {
  dom: [
    {
      id: "dom-1",
      goals: [{ kind: "sit", seat: "bed", text: "Уложи Рыжика спать: нажми на кровать или перетащи его на неё!" }],
      cheer: { anim: "sleep", phrase: "Баю-бай…", fx: "star", sound: "note" },
    },
    {
      id: "dom-2",
      goals: [
        { kind: "tap", prop: "toybox", text: "Открой ящик с игрушками!" },
        { kind: "play", to: "ryzhik", from: "toybox", text: "Дай игрушку Рыжику: нажми на Рыжика!" },
      ],
      cheer: { anim: "hop", phrase: "Ура! Играем!", fx: "star", sound: "boing" },
    },
    {
      id: "dom-3",
      goals: [
        { kind: "tap", prop: "lamp", on: true, text: "Включи торшер!" },
        { kind: "tap", prop: "radio", text: "Включи радио — потанцуем!" },
      ],
      cheer: { anim: "dance", phrase: "Получилось! Уютный вечер!", fx: "note", sound: "win" },
    },
  ],
  sad: [
    {
      id: "sad-1",
      goals: [{ kind: "sit", seat: "swing", text: "Покатаем Рыжика: нажми на качели или посади его на них!" }],
      cheer: { anim: "swing", phrase: "Ух ты-ы! Кач-кач!", fx: "star", sound: "boing" },
    },
    {
      id: "sad-2",
      goals: [
        { kind: "tap", prop: "appletree", text: "Сорви яблочко с яблони!" },
        { kind: "feed", food: "apple", to: "ryzhik", from: "appletree", text: "Угости Рыжика яблочком: нажми на него!" },
      ],
      cheer: { anim: "chew", phrase: "Ням-ням! Спасибо!", fx: "heart", sound: "yum" },
    },
    {
      id: "sad-3",
      goals: [
        { kind: "tap", prop: "can", text: "Полей клумбу из лейки!" },
        { kind: "tap", prop: "flowerbed", text: "Нажми на клумбу — расцветут цветы!" },
      ],
      cheer: { anim: "hop", phrase: "Цветы расцвели! Ура!", fx: "star", sound: "magic" },
    },
  ],
  les: [
    {
      id: "les-1",
      goals: [{ kind: "sit", seat: "stump", text: "Посади Рыжика отдохнуть на пенёк!" }],
      cheer: { anim: "hop", phrase: "Ура! Отдыхаем!", fx: "star", sound: "sparkle" },
    },
    {
      id: "les-2",
      goals: [
        { kind: "tap", prop: "bush", text: "Собери чернику с куста!" },
        { kind: "feed", food: "berries", to: "mishka", from: "bush", text: "Угости Мишку черникой: нажми на Мишку!" },
      ],
      cheer: { anim: "chew", phrase: "Ням-ням! Спасибо!", fx: "heart", sound: "yum" },
    },
    {
      id: "les-3",
      goals: [
        { kind: "tap", prop: "oak", text: "Постучи по дубу с дуплом!" },
        { kind: "tap", prop: "frog", text: "Нажми на лягушку у пруда!" },
      ],
      cheer: { anim: "hop", phrase: "Ква-ква! Ура!", fx: "bubble", sound: "frog" },
    },
  ],
  rechka: [
    {
      id: "rechka-1",
      goals: [{ kind: "sit", seat: "bridge", text: "Посади Рыжика на мостик — посмотрим на речку!" }],
      cheer: { anim: "hop", phrase: "Как красиво! Ура!", fx: "star", sound: "sparkle" },
    },
    {
      id: "rechka-2",
      goals: [{ kind: "tap", prop: "sailboat", times: 2, text: "Запусти лодочку по воде!" }],
      cheer: { anim: "dance", phrase: "Лодочка плывёт! Ура!", fx: "bubble", sound: "splash" },
    },
    {
      id: "rechka-3",
      goals: [{ kind: "tap", prop: "ducks", text: "Поздоровайся с уткой и утятами!" }],
      cheer: { anim: "hop", phrase: "Кря-кря! Привет!", fx: "note", sound: "quack" },
    },
  ],
  detskaya: [
    {
      id: "detskaya-1",
      goals: [{ kind: "sit", seat: "rocker", text: "Посади Рыжика на лошадку-качалку!" }],
      cheer: { anim: "rock", phrase: "Кач-кач! Ура!", fx: "star", sound: "clack" },
    },
    {
      id: "detskaya-2",
      goals: [{ kind: "tap", prop: "blocks", times: 3, text: "Сложи пирамидку из кубиков!" }],
      cheer: { anim: "hop", phrase: "Пирамидка готова! Ура!", fx: "star", sound: "clack" },
    },
    {
      id: "detskaya-3",
      goals: [
        { kind: "tap", prop: "drum", text: "Постучи в барабан!" },
        { kind: "tap", prop: "nightlight", on: true, text: "Зажги ночник!" },
      ],
      cheer: { anim: "dance", phrase: "Бум-бум! Как светло!", fx: "spark", sound: "win" },
    },
  ],
  plyazh: [
    {
      id: "plyazh-1",
      goals: [{ kind: "sit", seat: "lounger", text: "Посади Рыжика отдыхать на шезлонг!" }],
      cheer: { anim: "hop", phrase: "Отдыхаем! Ура!", fx: "star", sound: "sparkle" },
    },
    {
      id: "plyazh-2",
      goals: [{ kind: "tap", prop: "sandfort", times: 3, text: "Построй песочный замок!" }],
      cheer: { anim: "hop", phrase: "Замок готов! Ура!", fx: "star", sound: "clack" },
    },
    {
      id: "plyazh-3",
      goals: [
        { kind: "tap", prop: "dinghy", text: "Запусти лодочку!" },
        { kind: "tap", prop: "pinwheel", text: "Покрути вертушку!" },
      ],
      cheer: { anim: "dance", phrase: "Плывёт и крутится! Ура!", fx: "bubble", sound: "splash" },
    },
  ],
  dvor: [
    {
      id: "dvor-1",
      goals: [{ kind: "sit", seat: "bench", text: "Посади Рыжика на скамейку!" }],
      cheer: { anim: "hop", phrase: "Посидим рядышком!", fx: "star", sound: "sparkle" },
    },
    {
      id: "dvor-2",
      goals: [{ kind: "tap", prop: "sandpit", times: 3, text: "Слепи пирожки в песочнице!" }],
      cheer: { anim: "hop", phrase: "Пирожки готовы! Ура!", fx: "star", sound: "clack" },
    },
    {
      id: "dvor-3",
      goals: [
        { kind: "tap", prop: "bells", text: "Позвони в колокольчики!" },
        { kind: "tap", prop: "gate", on: true, text: "Открой калитку!" },
      ],
      cheer: { anim: "dance", phrase: "Динь! Калитка открыта!", fx: "note", sound: "win" },
    },
  ],
  cherdak: [
    {
      id: "cherdak-1",
      goals: [{ kind: "sit", seat: "atticCase", text: "Посади Рыжика на чемодан!" }],
      cheer: { anim: "hop", phrase: "Ура! Сижу на чемодане!", fx: "star", sound: "sparkle" },
    },
    {
      id: "cherdak-2",
      goals: [
        { kind: "night", on: true, text: "Сделай ночь: нажми кнопку сверху!" },
        { kind: "tap", prop: "atticLamp", on: true, text: "Зажги подвесную лампу!" },
        { kind: "tap", prop: "atticScope", text: "Посмотри в подзорную трубу!" },
      ],
      cheer: { anim: "hop", phrase: "Светло! Всё видно!", fx: "spark", sound: "magic" },
    },
    {
      id: "cherdak-3",
      goals: [
        { kind: "tap", prop: "atticMap", on: true, text: "Разверни карту!" },
        { kind: "tap", prop: "atticBlocks", times: 3, text: "Собери кубики!" },
      ],
      cheer: { anim: "hop", phrase: "Карта и кубики! Ура!", fx: "star", sound: "clack" },
    },
  ],
  veranda: [
    {
      id: "veranda-1",
      goals: [{ kind: "sit", seat: "wicker", text: "Посади Рыжика в плетёное кресло!" }],
      cheer: { anim: "hop", phrase: "Как уютно! Ура!", fx: "star", sound: "sparkle" },
    },
    {
      id: "veranda-2",
      goals: [{ kind: "tap", prop: "seedtray", times: 2, text: "Насыпь зёрнышки в кормушку!" }],
      cheer: { anim: "hop", phrase: "Зёрнышки готовы! Чик-чирик!", fx: "star", sound: "tweet" },
    },
    {
      id: "veranda-3",
      goals: [
        { kind: "tap", prop: "porchteapot", on: true, text: "Налей чай из чайника!" },
        { kind: "tap", prop: "breezebells", text: "Позвони в ветряной колокольчик!" },
      ],
      cheer: { anim: "dance", phrase: "Чай готов! Динь!", fx: "note", sound: "win" },
    },
  ],
};

/** Задания комнаты; у незнакомой комнаты их нет, и игра остаётся свободной. */
export function questsOf(roomId: string): Quest[] {
  return QUESTS[roomId] ?? [];
}

/** Задание живёт в том же списке находок, но не входит в счёт сюрпризов. */
export const questFindId = (questId: string): string => `quest:${questId}`;

export function doneIn(roomId: string, finds: readonly string[]): string[] {
  const ids = new Set(questsOf(roomId).map((q) => questFindId(q.id)));
  return finds.filter((id) => ids.has(id));
}

/** Первое невыполненное задание комнаты и его номер (0-based). */
export function activeQuest(roomId: string, finds: readonly string[]): { quest: Quest; index: number } | null {
  const list = questsOf(roomId);
  const done = new Set(doneIn(roomId, finds));
  const index = list.findIndex((q) => !done.has(questFindId(q.id)));
  return index < 0 ? null : { quest: list[index]!, index };
}

export function roomComplete(roomId: string, finds: readonly string[]): boolean {
  return questsOf(roomId).length > 0 && activeQuest(roomId, finds) === null;
}

/** Следующая комната по кругу: после последней снова первая. */
export function nextRoomId(roomId: string, order: readonly string[]): string {
  const i = order.indexOf(roomId);
  return order[(i + 1) % order.length] ?? roomId;
}

export type QuestRun = { id: string; goal: number; taps: number };

export const startRun = (quest: Quest): QuestRun => ({ id: quest.id, goal: 0, taps: 0 });

export const goalOf = (quest: Quest, run: QuestRun): Goal | undefined => quest.goals[run.goal];

export function goalMatches(goal: Goal, e: QuestEvent): boolean {
  switch (goal.kind) {
    case "sit":
      return e.kind === "sit" && e.seat === goal.seat && e.char === "ryzhik";
    case "tap":
      return e.kind === "tap" && e.prop === goal.prop && (goal.on === undefined || e.on === goal.on);
    case "feed":
      return e.kind === "give" && e.to === goal.to && e.item === goal.food;
    case "play":
      return e.kind === "give" && e.to === goal.to && !isFood(e.item);
    case "night":
      return e.kind === "night" && e.on === goal.on;
  }
}

export type StepResult = { run: QuestRun; goalDone: boolean; questDone: boolean };

/** Один шаг вперёд, если событие подходит текущему шагу задания. */
export function stepRun(run: QuestRun, quest: Quest, e: QuestEvent): StepResult {
  const goal = goalOf(quest, run);
  if (!goal || !goalMatches(goal, e)) return { run, goalDone: false, questDone: false };
  const need = goal.kind === "tap" ? (goal.times ?? 1) : 1;
  const taps = run.taps + 1;
  if (taps < need) return { run: { ...run, taps }, goalDone: false, questDone: false };
  const next = run.goal + 1;
  const questDone = next >= quest.goals.length;
  return { run: { id: run.id, goal: questDone ? run.goal : next, taps: 0 }, goalDone: true, questDone };
}

export type QuestTarget = { kind: "prop" | "seat" | "char" | "night"; id: string };

/** Что подсветить, когда ребёнок нажимает на панель задания. */
export function targetOf(goal: Goal): QuestTarget {
  switch (goal.kind) {
    case "sit":
      return { kind: "seat", id: goal.seat };
    case "tap":
      return { kind: "prop", id: goal.prop };
    case "feed":
    case "play":
      return { kind: "char", id: goal.to };
    case "night":
      return { kind: "night", id: "night" };
  }
}

/** Минимум, который нужен от комнаты, чтобы проверить её задания. */
export type QuestRoom = {
  id: string;
  props: ReadonlyArray<{ id: string; tap: string }>;
  seats: ReadonlyArray<{ id: string }>;
  cast: ReadonlyArray<{ id: string }>;
};

/** Все ошибки в заданиях: пустой список — значит, задания ссылаются на настоящие предметы и места. */
export function questProblems(rooms: readonly QuestRoom[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const room of rooms) {
    const list = questsOf(room.id);
    if (list.length !== 3) out.push(`${room.id}: заданий ${list.length}, нужно 3`);
    const props = new Map(room.props.map((p) => [p.id, p.tap]));
    const seats = new Set(room.seats.map((s) => s.id));
    const cast = new Set(room.cast.map((c) => c.id));
    for (const quest of list) {
      if (seen.has(quest.id)) out.push(`${quest.id}: номер задания повторяется`);
      seen.add(quest.id);
      if (!quest.id.startsWith(`${room.id}-`)) out.push(`${quest.id}: номер не начинается с ${room.id}-`);
      if (!quest.goals.length) out.push(`${quest.id}: нет шагов`);
      if (!quest.cheer.phrase.trim()) out.push(`${quest.id}: нет радости Рыжика`);
      for (const goal of quest.goals) {
        const at = `${quest.id}/${goal.kind}`;
        if (!goal.text.trim()) out.push(`${at}: пустой текст`);
        switch (goal.kind) {
          case "sit":
            if (!seats.has(goal.seat)) out.push(`${at}: нет места ${goal.seat}`);
            break;
          case "tap": {
            const tap = props.get(goal.prop);
            if (tap === undefined) out.push(`${at}: нет предмета ${goal.prop}`);
            else if (tap === "none") out.push(`${at}: предмет ${goal.prop} не отвечает на нажатие`);
            if ((goal.times ?? 1) < 1) out.push(`${at}: нажатий меньше одного`);
            break;
          }
          case "feed":
          case "play":
            if (!cast.has(goal.to)) out.push(`${at}: героя ${goal.to} нет в комнате`);
            if (!props.has(goal.from)) out.push(`${at}: нет предмета ${goal.from}`);
            break;
          case "night":
            break;
        }
      }
    }
  }
  return out;
}
