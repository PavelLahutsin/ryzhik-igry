import type { SafetyLevel } from "../types";

/** «Спасатель бережёт дом» — the safe-home levels. */
export const safety: SafetyLevel[] = [
  {
    id: "dom-kuhnya",
    world: "safety",
    kind: "safety",
    title: "Опасности на кухне",
    icon: "plita",
    room: "kitchen",
    voice: "v303",
    things: [
      { id: "plita", danger: true, say: "Плита горячая. Не трогай!" },
      { id: "chaynik", danger: true, say: "В чайнике кипяток! Горячий пар обжигает." },
      { id: "nozh", danger: true, say: "Нож острый! Его берут только взрослые." },
      { id: "spichki", danger: true, say: "Спички — не игрушка! С огнём не играем." },
      { id: "himiya", danger: true, say: "Бытовая химия! Не открывай и не пробуй." },
      { id: "frukty", danger: false, say: "Фрукты — это не опасно. Можно кушать!" },
      { id: "cvetok", danger: false, say: "Цветочек не опасный, он красивый." },
      { id: "chasy", danger: false, say: "Часы тикают — тик-так. Не опасно." },
    ],
    done: "Все опасности найдены! Теперь ты знаешь, как беречься.",
  },
  {
    id: "dom-komnata",
    world: "safety",
    kind: "safety",
    title: "Опасности в комнате",
    icon: "rozetka",
    room: "room",
    voice: "v303",
    things: [
      { id: "rozetka", danger: true, say: "Не трогай розетку: там ток." },
      { id: "utyug", danger: true, say: "Утюг горячий! Гладят только взрослые." },
      { id: "nozhnicy", danger: true, say: "Ножницы острые! Убираем их на место." },
      { id: "tabletki", danger: true, say: "Лекарство даёт только взрослый." },
      { id: "okno", danger: true, say: "Открытое окно! На подоконник не залезаем." },
      { id: "mishka", danger: false, say: "Плюшевый мишка — добрый друг, не опасный." },
      { id: "knigi", danger: false, say: "Книжки не опасные. Почитаем?" },
      { id: "myach", danger: false, say: "Мячик — для игры, это не опасно." },
      { id: "lampa", danger: false, say: "Лампа светит. Это не опасно." },
    ],
    done: "Все опасности найдены. Не трогай их. Позови взрослого.",
  },
];
