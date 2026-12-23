/**
 * Light metadata of «Азбука-картинки»: the letter, its spoken line, the
 * recording file and the word names. The heavy pictures live in abc-art.ts
 * (lazy) so the level menu never parses every inline SVG up front.
 */
export type AbcMeta = { letter: string; say: string; file: string; words: string[] };

export const ABC_META: AbcMeta[] = [
  {
    "letter": "А",
    "say": "А! Ааист",
    "file": "bukva-a",
    "words": [
      "Аист",
      "Арбуз",
      "Акула"
    ]
  },
  {
    "letter": "Б",
    "say": "Б! Банан",
    "file": "bukva-b",
    "words": [
      "Банан",
      "Барабан",
      "Бабочка"
    ]
  },
  {
    "letter": "В",
    "say": "В! Вишня",
    "file": "bukva-v",
    "words": [
      "Вишня",
      "Варежка",
      "Ваза"
    ]
  },
  {
    "letter": "Г",
    "say": "Г! Гриб",
    "file": "bukva-g",
    "words": [
      "Гриб",
      "Груша",
      "Гусь"
    ]
  },
  {
    "letter": "Д",
    "say": "Д! Дом",
    "file": "bukva-d",
    "words": [
      "Дом",
      "Дуб",
      "Дыня"
    ]
  },
  {
    "letter": "Е",
    "say": "Е! Ель",
    "file": "bukva-e",
    "words": [
      "Ель",
      "Ежевика"
    ]
  },
  {
    "letter": "Ё",
    "say": "Ёжик!",
    "file": "bukva-yo",
    "words": [
      "Ёжик",
      "Ёлочка",
      "Ёрш"
    ]
  },
  {
    "letter": "Ж",
    "say": "Ж! Жжжук",
    "file": "bukva-zh",
    "words": [
      "Жук",
      "Жаба",
      "Жираф"
    ]
  },
  {
    "letter": "З",
    "say": "З! Зззонтик",
    "file": "bukva-z",
    "words": [
      "Зонтик",
      "Звезда",
      "Замок"
    ]
  },
  {
    "letter": "И",
    "say": "И! Ииива",
    "file": "bukva-i",
    "words": [
      "Ива",
      "Иголка",
      "Индюк"
    ]
  },
  {
    "letter": "Й",
    "say": "Йогурт!",
    "file": "bukva-j",
    "words": [
      "Йогурт"
    ]
  },
  {
    "letter": "К",
    "say": "К! Кубик",
    "file": "bukva-k",
    "words": [
      "Кубик",
      "Кораблик",
      "Кит"
    ]
  },
  {
    "letter": "Л",
    "say": "Л! Лллодка",
    "file": "bukva-l",
    "words": [
      "Лодка",
      "Лампа",
      "Лук"
    ]
  },
  {
    "letter": "М",
    "say": "М! Мммячик",
    "file": "bukva-m",
    "words": [
      "Мячик",
      "Морковка",
      "Малина"
    ]
  },
  {
    "letter": "Н",
    "say": "Н! Носок",
    "file": "bukva-n",
    "words": [
      "Носок",
      "Ножницы",
      "Носорог"
    ]
  },
  {
    "letter": "О",
    "say": "О! Оооблако",
    "file": "bukva-o",
    "words": [
      "Облако",
      "Ослик",
      "Остров"
    ]
  },
  {
    "letter": "П",
    "say": "П! Пчела",
    "file": "bukva-p",
    "words": [
      "Пчела",
      "Подарок",
      "Пингвин"
    ]
  },
  {
    "letter": "Р",
    "say": "Р! Рррыбка",
    "file": "bukva-r",
    "words": [
      "Рыбка",
      "Рак",
      "Ромашка"
    ]
  },
  {
    "letter": "С",
    "say": "С! Сссолнце",
    "file": "bukva-s",
    "words": [
      "Солнце",
      "Сапог",
      "Слон"
    ]
  },
  {
    "letter": "Т",
    "say": "Т! Торт",
    "file": "bukva-t",
    "words": [
      "Торт",
      "Трактор",
      "Тапок"
    ]
  },
  {
    "letter": "У",
    "say": "У! Ууутка",
    "file": "bukva-u",
    "words": [
      "Утка",
      "Улитка",
      "Удочка"
    ]
  },
  {
    "letter": "Ф",
    "say": "Ф! Фффлажок",
    "file": "bukva-f",
    "words": [
      "Флажок",
      "Фонарь",
      "Фартук"
    ]
  },
  {
    "letter": "Х",
    "say": "Х! Хххлеб",
    "file": "bukva-h",
    "words": [
      "Хлеб",
      "Хомяк",
      "Халат"
    ]
  },
  {
    "letter": "Ц",
    "say": "Ц! Цветок",
    "file": "bukva-ts",
    "words": [
      "Цветок",
      "Цыплёнок",
      "Цирк"
    ]
  },
  {
    "letter": "Ч",
    "say": "Ч! Чашка",
    "file": "bukva-ch",
    "words": [
      "Чашка",
      "Чайник",
      "Черепаха"
    ]
  },
  {
    "letter": "Ш",
    "say": "Ш! Шшшарик",
    "file": "bukva-sh",
    "words": [
      "Шарик",
      "Шапка",
      "Шишка"
    ]
  },
  {
    "letter": "Щ",
    "say": "Щ! Щука",
    "file": "bukva-shch",
    "words": [
      "Щука",
      "Щётка",
      "Щенок"
    ]
  },
  {
    "letter": "Ъ",
    "say": "Твёрдый знак. Разделяет звуки.",
    "file": "bukva-tverdyj",
    "words": [
      "подЪёмный кран",
      "подЪёмник"
    ]
  },
  {
    "letter": "Ы",
    "say": "Ы! Сыыыр",
    "file": "bukva-y",
    "words": [
      "сЫр",
      "мЫшь",
      "дЫня"
    ]
  },
  {
    "letter": "Ь",
    "say": "Мягкий знак. Делает звук мягким.",
    "file": "bukva-myagkij",
    "words": [
      "конЬ",
      "мышЬ",
      "пенЬ"
    ]
  },
  {
    "letter": "Э",
    "say": "Э! Эээскимо",
    "file": "bukva-eh",
    "words": [
      "Эскимо",
      "Экран",
      "Экскаватор"
    ]
  },
  {
    "letter": "Ю",
    "say": "Юла!",
    "file": "bukva-yu",
    "words": [
      "Юла",
      "Юбка",
      "Юрта"
    ]
  },
  {
    "letter": "Я",
    "say": "Яблоко!",
    "file": "bukva-ya",
    "words": [
      "Яблоко",
      "Ягода",
      "Якорь"
    ]
  }
];
