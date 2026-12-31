/** v23 «На какую букву?» (Astra, brief 24-3). «Метла» (there is no picture, the broom is «Веник») → «Лодка». */
export type FirstLetterLevel = { id: string; world: "fl-easy" | "fl-mid" | "fl-hard"; title: string; rounds: { word: string; options: string[]; answer: string }[] };

import { FIRST_LETTER_EXTRA } from "./first-levels-extra";

const FIRST_LETTER_BASE: FirstLetterLevel[] = [
  {
    "id": "fl1",
    "world": "fl-easy",
    "title": "Рыжик зовёт",
    "rounds": [
      {
        "word": "Арбуз",
        "options": [
          "А",
          "М"
        ],
        "answer": "А"
      },
      {
        "word": "Мячик",
        "options": [
          "О",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Банан",
        "options": [
          "У",
          "Б"
        ],
        "answer": "Б"
      },
      {
        "word": "Лодка",
        "options": [
          "Л",
          "Э"
        ],
        "answer": "Л"
      }
    ]
  },
  {
    "id": "fl2",
    "world": "fl-easy",
    "title": "Лёгкое облако",
    "rounds": [
      {
        "word": "Облако",
        "options": [
          "Ш",
          "О"
        ],
        "answer": "О"
      },
      {
        "word": "Шарик",
        "options": [
          "Ш",
          "А"
        ],
        "answer": "Ш"
      },
      {
        "word": "Торт",
        "options": [
          "Т",
          "О"
        ],
        "answer": "Т"
      },
      {
        "word": "Утка",
        "options": [
          "М",
          "У"
        ],
        "answer": "У"
      }
    ]
  },
  {
    "id": "fl3",
    "world": "fl-easy",
    "title": "У озёрка",
    "rounds": [
      {
        "word": "Дом",
        "options": [
          "Д",
          "С"
        ],
        "answer": "Д"
      },
      {
        "word": "Рыбка",
        "options": [
          "Ш",
          "Р"
        ],
        "answer": "Р"
      },
      {
        "word": "Флажок",
        "options": [
          "Ф",
          "А"
        ],
        "answer": "Ф"
      },
      {
        "word": "Зонтик",
        "options": [
          "Л",
          "З"
        ],
        "answer": "З"
      }
    ]
  },
  {
    "id": "fl4",
    "world": "fl-easy",
    "title": "Под берёзой",
    "rounds": [
      {
        "word": "Кубик",
        "options": [
          "О",
          "К"
        ],
        "answer": "К"
      },
      {
        "word": "Солнце",
        "options": [
          "С",
          "М"
        ],
        "answer": "С"
      },
      {
        "word": "Гриб",
        "options": [
          "А",
          "Г"
        ],
        "answer": "Г"
      },
      {
        "word": "Чашка",
        "options": [
          "Ч",
          "О"
        ],
        "answer": "Ч"
      }
    ]
  },
  {
    "id": "fl5",
    "world": "fl-easy",
    "title": "Тёплый хлеб",
    "rounds": [
      {
        "word": "Иголка",
        "options": [
          "И",
          "О"
        ],
        "answer": "И"
      },
      {
        "word": "Лампа",
        "options": [
          "С",
          "Л"
        ],
        "answer": "Л"
      },
      {
        "word": "Мыло",
        "options": [
          "Э",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Хлеб",
        "options": [
          "Х",
          "Б"
        ],
        "answer": "Х"
      }
    ]
  },
  {
    "id": "fl6",
    "world": "fl-easy",
    "title": "В гости к ёжику",
    "rounds": [
      {
        "word": "Ёжик",
        "options": [
          "Л",
          "Ё"
        ],
        "answer": "Ё"
      },
      {
        "word": "Носок",
        "options": [
          "Н",
          "О"
        ],
        "answer": "Н"
      },
      {
        "word": "Шапка",
        "options": [
          "Ш",
          "У"
        ],
        "answer": "Ш"
      },
      {
        "word": "Вишня",
        "options": [
          "А",
          "В"
        ],
        "answer": "В"
      }
    ]
  },
  {
    "id": "fl7",
    "world": "fl-easy",
    "title": "Зелёный листик",
    "rounds": [
      {
        "word": "Груша",
        "options": [
          "Г",
          "О"
        ],
        "answer": "Г"
      },
      {
        "word": "Морковка",
        "options": [
          "С",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Капелька",
        "options": [
          "К",
          "У"
        ],
        "answer": "К"
      },
      {
        "word": "Листик",
        "options": [
          "Э",
          "Л"
        ],
        "answer": "Л"
      }
    ]
  },
  {
    "id": "fl8",
    "world": "fl-easy",
    "title": "Весёлый чайник",
    "rounds": [
      {
        "word": "Стул",
        "options": [
          "А",
          "С"
        ],
        "answer": "С"
      },
      {
        "word": "Чайник",
        "options": [
          "Ч",
          "О"
        ],
        "answer": "Ч"
      },
      {
        "word": "Машинка",
        "options": [
          "У",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Варежка",
        "options": [
          "В",
          "Л"
        ],
        "answer": "В"
      }
    ]
  },
  {
    "id": "fl9",
    "world": "fl-mid",
    "title": "Пёстрый цветок",
    "rounds": [
      {
        "word": "Цветок",
        "options": [
          "М",
          "Ц",
          "О"
        ],
        "answer": "Ц"
      },
      {
        "word": "Жук",
        "options": [
          "Ж",
          "Л",
          "А"
        ],
        "answer": "Ж"
      },
      {
        "word": "Пчела",
        "options": [
          "У",
          "С",
          "П"
        ],
        "answer": "П"
      },
      {
        "word": "Щука",
        "options": [
          "Т",
          "Щ",
          "О"
        ],
        "answer": "Щ"
      }
    ]
  },
  {
    "id": "fl10",
    "world": "fl-mid",
    "title": "Юла поёт",
    "rounds": [
      {
        "word": "Юла",
        "options": [
          "К",
          "Ш",
          "Ю"
        ],
        "answer": "Ю"
      },
      {
        "word": "Яблоко",
        "options": [
          "Л",
          "Я",
          "С"
        ],
        "answer": "Я"
      },
      {
        "word": "Эскимо",
        "options": [
          "Э",
          "М",
          "Т"
        ],
        "answer": "Э"
      },
      {
        "word": "Звезда",
        "options": [
          "А",
          "Ч",
          "З"
        ],
        "answer": "З"
      }
    ]
  },
  {
    "id": "fl11",
    "world": "fl-mid",
    "title": "Кораблик плывёт",
    "rounds": [
      {
        "word": "Кораблик",
        "options": [
          "К",
          "О",
          "Ш"
        ],
        "answer": "К"
      },
      {
        "word": "Домик",
        "options": [
          "У",
          "Ф",
          "Д"
        ],
        "answer": "Д"
      },
      {
        "word": "Сапог",
        "options": [
          "М",
          "С",
          "Т"
        ],
        "answer": "С"
      },
      {
        "word": "Мишка",
        "options": [
          "М",
          "Р",
          "Э"
        ],
        "answer": "М"
      }
    ]
  },
  {
    "id": "fl12",
    "world": "fl-mid",
    "title": "Синее ведёрко",
    "rounds": [
      {
        "word": "Ведёрко",
        "options": [
          "О",
          "В",
          "К"
        ],
        "answer": "В"
      },
      {
        "word": "Часы",
        "options": [
          "Ч",
          "А",
          "Л"
        ],
        "answer": "Ч"
      },
      {
        "word": "Мороженое",
        "options": [
          "Ф",
          "У",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Лодка",
        "options": [
          "С",
          "Л",
          "Д"
        ],
        "answer": "Л"
      }
    ]
  },
  {
    "id": "fl13",
    "world": "fl-mid",
    "title": "Что везём?",
    "rounds": [
      {
        "word": "Чемодан",
        "options": [
          "Р",
          "О",
          "Ч"
        ],
        "answer": "Ч"
      },
      {
        "word": "Монетка",
        "options": [
          "М",
          "Т",
          "Э"
        ],
        "answer": "М"
      },
      {
        "word": "Подарок",
        "options": [
          "А",
          "П",
          "З"
        ],
        "answer": "П"
      },
      {
        "word": "Окошко",
        "options": [
          "Л",
          "Ш",
          "О"
        ],
        "answer": "О"
      }
    ]
  },
  {
    "id": "fl14",
    "world": "fl-mid",
    "title": "Угощение для ёжика",
    "rounds": [
      {
        "word": "Ёжик",
        "options": [
          "Ё",
          "К",
          "С"
        ],
        "answer": "Ё"
      },
      {
        "word": "Груша",
        "options": [
          "М",
          "Г",
          "О"
        ],
        "answer": "Г"
      },
      {
        "word": "Вишня",
        "options": [
          "Л",
          "У",
          "В"
        ],
        "answer": "В"
      },
      {
        "word": "Яблоко",
        "options": [
          "Я",
          "П",
          "Ш"
        ],
        "answer": "Я"
      }
    ]
  },
  {
    "id": "fl15",
    "world": "fl-mid",
    "title": "Ковёр для игрушек",
    "rounds": [
      {
        "word": "Кубик",
        "options": [
          "О",
          "К",
          "Ф"
        ],
        "answer": "К"
      },
      {
        "word": "Мячик",
        "options": [
          "С",
          "Т",
          "М"
        ],
        "answer": "М"
      },
      {
        "word": "Юла",
        "options": [
          "Ю",
          "А",
          "Ш"
        ],
        "answer": "Ю"
      },
      {
        "word": "Шарик",
        "options": [
          "Р",
          "Ш",
          "У"
        ],
        "answer": "Ш"
      }
    ]
  },
  {
    "id": "fl16",
    "world": "fl-mid",
    "title": "Тёплый дождик",
    "rounds": [
      {
        "word": "Облако",
        "options": [
          "Т",
          "М",
          "О"
        ],
        "answer": "О"
      },
      {
        "word": "Капелька",
        "options": [
          "К",
          "А",
          "С"
        ],
        "answer": "К"
      },
      {
        "word": "Зонтик",
        "options": [
          "Л",
          "З",
          "У"
        ],
        "answer": "З"
      },
      {
        "word": "Солнце",
        "options": [
          "С",
          "П",
          "Я"
        ],
        "answer": "С"
      }
    ]
  },
  {
    "id": "fl17",
    "world": "fl-hard",
    "title": "Ёжик слушает",
    "rounds": [
      {
        "word": "Ёжик",
        "options": [
          "Е",
          "Ё",
          "Э"
        ],
        "answer": "Ё"
      },
      {
        "word": "Шапка",
        "options": [
          "Щ",
          "Ж",
          "Ш"
        ],
        "answer": "Ш"
      },
      {
        "word": "Щука",
        "options": [
          "Щ",
          "Ч",
          "Ш"
        ],
        "answer": "Щ"
      },
      {
        "word": "Жук",
        "options": [
          "Ш",
          "Ж",
          "З"
        ],
        "answer": "Ж"
      }
    ]
  },
  {
    "id": "fl18",
    "world": "fl-hard",
    "title": "Звонкое ведёрко",
    "rounds": [
      {
        "word": "Банан",
        "options": [
          "Б",
          "В",
          "П"
        ],
        "answer": "Б"
      },
      {
        "word": "Ведёрко",
        "options": [
          "Ф",
          "Б",
          "В"
        ],
        "answer": "В"
      },
      {
        "word": "Подарок",
        "options": [
          "Н",
          "П",
          "Б"
        ],
        "answer": "П"
      },
      {
        "word": "Носок",
        "options": [
          "Н",
          "П",
          "И"
        ],
        "answer": "Н"
      }
    ]
  },
  {
    "id": "fl19",
    "world": "fl-hard",
    "title": "Звёздное небо",
    "rounds": [
      {
        "word": "Звезда",
        "options": [
          "С",
          "Э",
          "З"
        ],
        "answer": "З"
      },
      {
        "word": "Солнце",
        "options": [
          "З",
          "С",
          "О"
        ],
        "answer": "С"
      },
      {
        "word": "Эскимо",
        "options": [
          "Э",
          "З",
          "С"
        ],
        "answer": "Э"
      },
      {
        "word": "Окошко",
        "options": [
          "С",
          "Ф",
          "О"
        ],
        "answer": "О"
      }
    ]
  },
  {
    "id": "fl20",
    "world": "fl-hard",
    "title": "Торт со свечёй",
    "rounds": [
      {
        "word": "Торт",
        "options": [
          "Г",
          "Т",
          "Д"
        ],
        "answer": "Т"
      },
      {
        "word": "Домик",
        "options": [
          "Т",
          "А",
          "Д"
        ],
        "answer": "Д"
      },
      {
        "word": "Кубик",
        "options": [
          "К",
          "Г",
          "Х"
        ],
        "answer": "К"
      },
      {
        "word": "Груша",
        "options": [
          "Т",
          "Г",
          "К"
        ],
        "answer": "Г"
      }
    ]
  },
  {
    "id": "fl21",
    "world": "fl-hard",
    "title": "Пчёлки жужжат",
    "rounds": [
      {
        "word": "Пчела",
        "options": [
          "Б",
          "Н",
          "П"
        ],
        "answer": "П"
      },
      {
        "word": "Жук",
        "options": [
          "Ж",
          "Ш",
          "З"
        ],
        "answer": "Ж"
      },
      {
        "word": "Цветок",
        "options": [
          "Щ",
          "Ц",
          "Ч"
        ],
        "answer": "Ц"
      },
      {
        "word": "Шарик",
        "options": [
          "Ж",
          "Щ",
          "Ш"
        ],
        "answer": "Ш"
      }
    ]
  },
  {
    "id": "fl22",
    "world": "fl-hard",
    "title": "Берём на прогулку",
    "rounds": [
      {
        "word": "Флажок",
        "options": [
          "Ф",
          "В",
          "О"
        ],
        "answer": "Ф"
      },
      {
        "word": "Варежка",
        "options": [
          "Б",
          "В",
          "Ф"
        ],
        "answer": "В"
      },
      {
        "word": "Сапог",
        "options": [
          "О",
          "З",
          "С"
        ],
        "answer": "С"
      },
      {
        "word": "Зонтик",
        "options": [
          "З",
          "Э",
          "С"
        ],
        "answer": "З"
      }
    ]
  },
  {
    "id": "fl23",
    "world": "fl-hard",
    "title": "Огонёк в окошке",
    "rounds": [
      {
        "word": "Лампа",
        "options": [
          "А",
          "Л",
          "П"
        ],
        "answer": "Л"
      },
      {
        "word": "Чайник",
        "options": [
          "Ч",
          "Ц",
          "Щ"
        ],
        "answer": "Ч"
      },
      {
        "word": "Стул",
        "options": [
          "З",
          "О",
          "С"
        ],
        "answer": "С"
      },
      {
        "word": "Дом",
        "options": [
          "А",
          "Д",
          "Т"
        ],
        "answer": "Д"
      }
    ]
  },
  {
    "id": "fl24",
    "world": "fl-hard",
    "title": "Ещё поиграем?",
    "rounds": [
      {
        "word": "Щука",
        "options": [
          "Ч",
          "Ш",
          "Щ"
        ],
        "answer": "Щ"
      },
      {
        "word": "Ёжик",
        "options": [
          "Ё",
          "Е",
          "Э"
        ],
        "answer": "Ё"
      },
      {
        "word": "Банан",
        "options": [
          "П",
          "Б",
          "В"
        ],
        "answer": "Б"
      },
      {
        "word": "Шапка",
        "options": [
          "Щ",
          "Ж",
          "Ш"
        ],
        "answer": "Ш"
      }
    ]
  }
];

export const FIRST_LETTER_LEVELS: FirstLetterLevel[] = [...FIRST_LETTER_BASE, ...FIRST_LETTER_EXTRA];
