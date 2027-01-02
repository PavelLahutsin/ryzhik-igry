/**
 * Lightweight scene metadata for «Домик Рыжика»: enough to draw the room
 * picker, count the surprises and remember where everyone stands, without
 * loading any room's SVG art. The heavy per-room pictures live in room-<id>.ts
 * and load on demand; scenes.ts assembles the full definitions for the tests.
 */
import type { CharId, Seat } from "./logic";

export type PropState = { night: boolean; n: number; on: boolean };

export type TapKind =
  | "curtains" | "lamp" | "clock" | "radio" | "toybox" | "plant" | "frame"
  | "sun" | "cloud" | "appletree" | "flowerbed" | "birdhouse" | "butterfly"
  | "carrots" | "fir" | "mushrooms" | "frog" | "oak" | "bush" | "pond" | "stump"
  | "turn" | "chime" | "sprinkle" | "sway" | "paddle" | "quack" | "stack" | "drum" | "flap"
  | "none";

/** What the picker and the score need before a room's art arrives. */
export type PropMeta = { id: string; name: string; tap: TapKind; n?: number };

export type SceneMeta = {
  id: string;
  title: string;
  season: "winter" | "spring" | "summer" | "autumn";
  /** Characters stand on the ground band below this y. */
  floor: number;
  indoorLamp?: string;
  /** Tab picture. */
  icon: string;
  props: PropMeta[];
  seats: Seat[];
  cast: Array<{ id: CharId; x: number; y: number }>;
};

/** A prop's place and picture, as the room's lazy chunk provides it. */
export type RoomProp = { x: number; y: number; w: number; h: number; z?: number; art: (s: PropState) => string };

export type RoomArt = { back: (night: boolean) => string; props: Record<string, RoomProp> };

/** The full prop and scene the stage plays: meta joined with the room's art. */
export type PropDef = PropMeta & RoomProp;
export type SceneDef = Omit<SceneMeta, "props"> & { back: (night: boolean) => string; props: PropDef[] };

export function assembleScene(meta: SceneMeta, room: RoomArt): SceneDef {
  return { ...meta, back: room.back, props: meta.props.map((p) => ({ ...p, ...room.props[p.id]! })) };
}

export const SCENE_META: SceneMeta[] = [
  {
    id: "dom",
    title: "Дома тепло",
    season: "winter",
    floor: 760,
    indoorLamp: "lamp",
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><rect x=\"16\" y=\"40\" width=\"68\" height=\"52\" fill=\"#ffe1a8\" stroke=\"#3b2e25\" stroke-width=\"5\"/><path d=\"M6 46 L 50 10 L 94 46 Z\" fill=\"#e8463a\" stroke=\"#3b2e25\" stroke-width=\"5\" stroke-linejoin=\"round\"/><rect x=\"42\" y=\"62\" width=\"16\" height=\"30\" fill=\"#9b6a3c\" stroke=\"#3b2e25\" stroke-width=\"4\"/></svg>",
    props: [
      { id: "storybook", name: "Книжка с картинками", tap: "turn" },
      { id: "bells", name: "Колокольчики", tap: "chime" },
      { id: "window", name: "Окно", tap: "curtains" },
      { id: "frame", name: "Картина", tap: "frame" },
      { id: "clock", name: "Часы", tap: "clock" },
      { id: "lamp", name: "Торшер", tap: "lamp" },
      { id: "bed", name: "Кровать", tap: "none" },
      { id: "blanket", name: "Одеяло", tap: "none" },
      { id: "radio", name: "Радио", tap: "radio" },
      { id: "toybox", name: "Ящик с игрушками", tap: "toybox" },
      { id: "plant", name: "Цветок", tap: "plant" },
    ],
    seats: [
      { id: "bed", x: 1330, y: 700, pose: "sleep" },
    ],
    cast: [
      { id: "ryzhik", x: 330, y: 900 },
      { id: "mama", x: 170, y: 920 },
      { id: "papa", x: 1000, y: 950 },
    ],
  },
  {
    id: "sad",
    title: "Сад просыпается",
    season: "spring",
    floor: 690,
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><path d=\"M46 96 V60\" stroke=\"#9b6a3c\" stroke-width=\"10\"/><circle cx=\"50\" cy=\"40\" r=\"30\" fill=\"#6fbf4a\" stroke=\"#3b2e25\" stroke-width=\"5\"/><circle cx=\"38\" cy=\"36\" r=\"7\" fill=\"#e8463a\"/><circle cx=\"62\" cy=\"46\" r=\"7\" fill=\"#e8463a\"/></svg>",
    props: [
      { id: "pinwheel", name: "Вертушка", tap: "turn" },
      { id: "can", name: "Лейка", tap: "sprinkle" },
      { id: "sun", name: "Солнышко", tap: "sun" },
      { id: "cloud", name: "Облако", tap: "cloud" },
      { id: "appletree", name: "Яблоня", tap: "appletree", n: 5 },
      { id: "swing", name: "Качели", tap: "none" },
      { id: "birdhouse", name: "Скворечник", tap: "birdhouse" },
      { id: "flowerbed", name: "Клумба", tap: "flowerbed" },
      { id: "carrots", name: "Грядка", tap: "carrots", n: 4 },
      { id: "butterfly", name: "Бабочка", tap: "butterfly" },
    ],
    seats: [
      { id: "swing", x: 530, y: 700, pose: "swing" },
    ],
    cast: [
      { id: "ryzhik", x: 980, y: 930 },
      { id: "belka", x: 1450, y: 900 },
      { id: "ezhik", x: 420, y: 930 },
    ],
  },
  {
    id: "les",
    title: "Лес шуршит",
    season: "autumn",
    floor: 680,
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><path d=\"M50 6 L 20 54 H 36 L 14 88 H 86 L 64 54 H 80 Z\" fill=\"#3f8f2c\" stroke=\"#3b2e25\" stroke-width=\"5\" stroke-linejoin=\"round\"/><rect x=\"44\" y=\"88\" width=\"12\" height=\"10\" fill=\"#9b6a3c\"/></svg>",
    props: [
      { id: "snail", name: "Улитка", tap: "sway" },
      { id: "fern", name: "Папоротник", tap: "sway" },
      { id: "oak", name: "Дуб с дуплом", tap: "oak" },
      { id: "fir", name: "Ёлка", tap: "fir" },
      { id: "bush", name: "Черничный куст", tap: "bush", n: 6 },
      { id: "stump", name: "Пенёк", tap: "stump" },
      { id: "mushrooms", name: "Грибы", tap: "mushrooms" },
      { id: "frog", name: "Лягушка", tap: "frog" },
      { id: "pond", name: "Пруд", tap: "pond" },
    ],
    seats: [
      { id: "stump", x: 450, y: 720, pose: "sit" },
    ],
    cast: [
      { id: "mishka", x: 1490, y: 979 },
      { id: "ryzhik", x: 230, y: 930 },
      { id: "ezhik", x: 668, y: 954 },
      { id: "belka", x: 1230, y: 733 },
    ],
  },
  {
    id: "rechka",
    title: "Речка журчит",
    season: "spring",
    floor: 782,
    icon: "<svg viewBox=\"0 0 200 150\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><path d=\"M100 106V13\" fill=\"none\" stroke=\"#3b2e25\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M95 21L31 90Q62 83 95 91Z\" fill=\"#fff0c6\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M106 26Q141 51 157 88l-51 -3Z\" fill=\"#e28a75\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M8 99Q95 116 191 92Q174 133 146 137H54Q30 134 8 99Z\" fill=\"#efbb77\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M38 117q62 14 125 -2\" fill=\"none\" stroke=\"#a56a48\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M30 144q34 4 65 0m21 0q23 3 44 -2\" fill=\"none\" stroke=\"#d4eee6\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
    props: [
      { id: "bridge", name: "Мостик", tap: "drum" },
      { id: "sailboat", name: "Лодочка", tap: "paddle" },
      { id: "rushes", name: "Камыши", tap: "sway" },
      { id: "shoal", name: "Стайка рыбок", tap: "paddle" },
      { id: "ducks", name: "Утка с утятами", tap: "quack" },
      { id: "lily", name: "Кувшинка", tap: "sprinkle" },
    ],
    seats: [
      { id: "bridge", x: 348, y: 520, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 786, y: 905 },
      { id: "papa", x: 1220, y: 967 },
    ],
  },
  {
    id: "detskaya",
    title: "Игрушки оживают",
    season: "winter",
    floor: 775,
    indoorLamp: "nightlight",
    icon: "<svg viewBox=\"0 0 240 210\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><ellipse cx=\"120\" cy=\"194\" rx=\"116\" ry=\"13\" fill=\"#ae9481\"/><path d=\"M12 191L125 9 M231 193L113 8\" fill=\"none\" stroke=\"#956748\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M13 186L118 20l112 169q-68 16 -117 3q-53 7 -100 -6Z\" fill=\"#f2c285\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M112 58l53 134q-51 -9 -86 -1Z\" fill=\"#97685e\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M112 58L83 192l-49 -2q58 -43 78 -132Z\" fill=\"#e28a75\" stroke=\"#3b2e25\" stroke-width=\"3.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M34 161l65 -105 M144 72l57 95\" fill=\"none\" stroke=\"#fff0c6\" stroke-width=\"5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"120\" cy=\"22\" rx=\"8\" ry=\"6\" fill=\"#72b6ab\"/></svg>",
    props: [
      { id: "tent", name: "Шалаш", tap: "flap" },
      { id: "rocker", name: "Лошадка-качалка", tap: "sway" },
      { id: "blocks", name: "Кубики", tap: "stack" },
      { id: "nightlight", name: "Ночник", tap: "lamp" },
      { id: "drum", name: "Барабан", tap: "drum" },
      { id: "picturebook", name: "Книжка", tap: "turn" },
    ],
    seats: [
      { id: "rocker", x: 1293, y: 687, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 650, y: 965 },
      { id: "mama", x: 1100, y: 959 },
    ],
  },
  {
    id: "plyazh",
    title: "Волны играют",
    season: "summer",
    floor: 755,
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><g stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M7 84Q28 67 54 75Q76 72 93 85Q58 96 7 84Z\" fill=\"#f4ce85\"/><path d=\"M54 21L40 79\" fill=\"none\" stroke-width=\"6\"/><path d=\"M8 44Q19 11 57 12Q86 21 94 59Q86 51 76 56Q68 46 55 51Q47 41 34 46Q23 38 8 44Z\" fill=\"#ee8976\"/><path d=\"M34 46Q39 23 57 12Q66 29 55 51Q47 41 34 46Z\" fill=\"#fff1ca\"/><path d=\"M57 12L58 7\" fill=\"none\"/></g></svg>",
    props: [
      { id: "parasol", name: "Зонтик", tap: "flap" },
      { id: "dinghy", name: "Лодочка", tap: "paddle" },
      { id: "shellbells", name: "Ракушки на ниточках", tap: "chime" },
      { id: "lounger", name: "Шезлонг", tap: "sway" },
      { id: "pinwheel", name: "Вертушка", tap: "turn" },
      { id: "sandfort", name: "Песочный замок", tap: "stack", n: 1 },
      { id: "pail", name: "Ведёрко с водой", tap: "sprinkle" },
    ],
    seats: [
      { id: "lounger", x: 285, y: 779, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 697, y: 914 },
      { id: "belka", x: 476, y: 948 },
    ],
  },
  {
    id: "dvor",
    title: "Двор звенит",
    season: "summer",
    floor: 750,
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\" preserveAspectRatio=\"xMidYMid meet\"><g stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M20 46 Q48 21 80 46 V80 H20Z\" fill=\"#ed937a\"/><path d=\"M36 42 V72 M50 37 V72 M64 41 V72\" fill=\"none\" stroke=\"#b86450\"/><path d=\"M21 71 L76 46 L79 53 L24 79Z\" fill=\"#ffe3a2\"/><path d=\"M9 82 V38 L16 29 L23 38 V82Z M77 82 V38 L84 29 L91 38 V82Z\" fill=\"#fff0ce\"/><circle cx=\"68\" cy=\"63\" r=\"4\" fill=\"#ffe3a2\"/></g></svg>",
    props: [
      { id: "line", name: "Бельевая верёвка", tap: "sway", n: 0 },
      { id: "gate", name: "Калитка", tap: "flap" },
      { id: "pinwheel", name: "Вертушка", tap: "turn", n: 0 },
      { id: "bells", name: "Колокольчики", tap: "chime" },
      { id: "bench", name: "Скамейка", tap: "none" },
      { id: "sandpit", name: "Песочница", tap: "stack", n: 0 },
      { id: "puddle", name: "Лужа", tap: "sprinkle", n: 0 },
    ],
    seats: [
      { id: "bench", x: 1221, y: 750, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 602, y: 929 },
      { id: "belka", x: 915, y: 949 },
    ],
  },
  {
    id: "cherdak",
    title: "Чердак хранит секреты",
    season: "autumn",
    floor: 760,
    indoorLamp: "atticLamp",
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\">\n      <g stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linejoin=\"round\">\n        <path d=\"M9 63 L50 12 L91 63 L83 68 L50 28 L17 68 Z\" fill=\"#d27654\"/>\n        <path d=\"M20 64 L50 28 L80 64 V86 H20 Z\" fill=\"#efbf80\"/>\n        <circle cx=\"50\" cy=\"61\" r=\"17\" fill=\"#ffe6aa\"/>\n        <circle cx=\"50\" cy=\"61\" r=\"11\" fill=\"#8acbd3\"/>\n        <path d=\"M50 50 V72 M39 61 H61\" fill=\"none\" stroke-width=\"3.5\"/>\n      </g>\n    </svg>",
    props: [
      { id: "atticCase", name: "Чемодан с кармашком", tap: "flap" },
      { id: "atticSpinner", name: "Бумажная вертушка", tap: "turn" },
      { id: "atticLamp", name: "Подвесная лампа", tap: "lamp" },
      { id: "atticMap", name: "Свёрнутая карта", tap: "flap" },
      { id: "atticBells", name: "Колокольчики", tap: "chime" },
      { id: "atticBlocks", name: "Коробка с кубиками", tap: "stack" },
      { id: "atticScope", name: "Подзорная труба", tap: "turn" },
    ],
    seats: [
      { id: "atticCase", x: 240, y: 760, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 567, y: 938 },
      { id: "belka", x: 790, y: 951 },
    ],
  },
  {
    id: "veranda",
    title: "На веранде цветут цветы",
    season: "spring",
    floor: 760,
    icon: "<svg viewBox=\"0 0 100 100\" xmlns=\"http://www.w3.org/2000/svg\">\n      <g stroke=\"#3b2e25\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n        <path fill=\"#e9ba83\" d=\"M14 33h10v48H14zM76 33h10v48H76z\"/>\n        <path fill=\"#dc805e\" d=\"M7 34 23 15h54l16 19z\"/>\n        <path fill=\"#f2cc92\" d=\"M10 80h80v8H10z\"/>\n        <path fill=\"#83afaa\" d=\"M31 61h39v7H31z\"/>\n        <path fill=\"none\" d=\"M36 69v10m28-10v10\"/>\n        <path fill=\"none\" d=\"M54 52q9-7 8 0-1 5-7 6\"/>\n        <path fill=\"#f2b553\" d=\"m34 50 8 3q0-4 3-5h9q6 7 0 13H44q-4-2-5-6z\"/>\n        <path fill=\"#df9361\" d=\"M43 48q5-8 12 0z\"/>\n      </g>\n    </svg>",
    props: [
      { id: "gardenwindow", name: "Окно в сад", tap: "curtains" },
      { id: "postlight", name: "Фонарь у столба", tap: "lamp" },
      { id: "breezebells", name: "Ветряной колокольчик", tap: "chime" },
      { id: "leafbasket", name: "Подвесное кашпо", tap: "sway" },
      { id: "seedtray", name: "Кормушка с зёрнышками", tap: "sprinkle" },
      { id: "porchteapot", name: "Столик с чайником", tap: "flap" },
      // Кресло нарисовано на фоне: предмет — только место для нажатия и посадки.
      { id: "wicker", name: "Плетёное кресло", tap: "none" },
    ],
    seats: [
      { id: "wicker", x: 500, y: 780, pose: "sit" },
    ],
    cast: [
      { id: "ryzhik", x: 720, y: 930 },
      { id: "ezhik", x: 420, y: 950 },
    ],
  },
];

export const PHRASES: Record<CharId, string[]> = {
  ryzhik: ["Привет!","Поиграем?","Ура!","Хи-хи!","Я Рыжик!","Давай играть вместе!","Что там шуршит?"],
  mama: ["Здравствуй!","Как хорошо с тобой!","Давай обнимемся!","Хочешь сказку?","Я тебя люблю!"],
  papa: ["Рад тебя видеть!","Слышишь ветерок?","Посидим рядышком?","Пойдём гулять?","Хо-хо!"],
  belka: ["Привет!","Где мои шишки?","Прыг-скок!","Поищи со мной!","Слышишь шелест?"],
  ezhik: ["Фыр-фыр!","Привет!","Я ищу грибы!","Вот тропинка!","Пойдём за мной?"],
  mishka: ["Р-р-р… привет!","Люблю ягоды!","Обнимашки!","Угощайся!","Давай потопаем!"],
};

/** Every discovery the home tile counts: each prop with a reaction, each seat, every favourite meal, and the night. */
export function allFinds(): string[] {
  const out: string[] = ["night"];
  for (const scene of SCENE_META) {
    for (const prop of scene.props) if (prop.tap !== "none") out.push(`${scene.id}:${prop.id}`);
    for (const seat of scene.seats) out.push(`seat:${seat.id}`);
  }
  for (const char of ["ryzhik", "mama", "papa", "belka", "ezhik", "mishka"]) out.push(`fav:${char}`);
  return out;
}
