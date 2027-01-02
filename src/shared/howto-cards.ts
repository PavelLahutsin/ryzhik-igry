import { STARS, starLine } from "./stars";
import type { Step } from "./howto-data";

/**
 * «Как играть» — детские карточки: заголовок и картинки-шаги каждой игры.
 * Вынесены отдельно от родительских текстов (rules/develops в howto-data.ts),
 * чтобы игра грузила только карточки, а не длинные тексты для взрослых.
 * howto-data.ts собирает оба набора обратно в полный HOWTO для «Родителям»
 * и других синхронных вызовов.
 */
export type HowToCard = { title: string; steps: Step[]; stars?: string };

export const HOWTO_CARDS: Record<string, HowToCard> = {
  domik: {
    title: "Домик Рыжика",
    steps: [
      {
        move: "tap",
        from: {
          mark: "star"
        },
        text: "Вверху задание. Нажми — цель подсветится"
      },
      {
        move: "drag",
        from: {
          c: "ryzhik"
        },
        to: {
          o: "house"
        },
        text: "Веди Рыжика на кровать или нажми на неё"
      },
      {
        move: "tap",
        from: {
          o: "apple"
        },
        text: "Угощай: нажми на картинку, потом на героя"
      },
      {
        move: "tap",
        from: {
          o: "sun"
        },
        text: "Кнопка сверху меняет день и ночь"
      }
    ]
  },
  tapni: {
    title: "Мир звуков",
    steps: [
      {
        move: "tap",
        from: {
          o: "mushroom"
        },
        text: "Нажимай на картинку и слушай"
      },
      {
        move: "tap",
        from: {
          o: "ball"
        },
        text: "Жми на картинку, чтобы сменить тему!"
      }
    ]
  },
  "kto-govorit": {
    title: "Кто так говорит?",
    steps: [
      {
        move: "tap",
        from: {
          o: "ball"
        },
        text: "Послушай, кто как говорит"
      },
      {
        move: "tap",
        from: {
          o: "car"
        },
        text: "Нажми на нужную картинку"
      },
      {
        move: "tap",
        from: {
          mark: "lamp"
        },
        text: "Трудно? Лампочка подскажет"
      }
    ]
  },
  stikery: {
    title: "Картинка из наклеек",
    steps: [
      {
        move: "drag",
        from: {
          o: "sun"
        },
        to: {
          mark: "grid"
        },
        text: "Тащи наклейку на картинку"
      },
      {
        move: "tap",
        from: {
          o: "flower"
        },
        text: "Или нажми её, потом место"
      },
      {
        move: "drag",
        from: {
          o: "star"
        },
        text: "Унеси с картинки — снимется"
      }
    ]
  },
  zima: {
    title: "Зимние игры",
    steps: [
      {
        move: "tap",
        from: {
          mark: "snowball"
        },
        text: "Нажимай на снежок — он растёт"
      },
      {
        move: "tap",
        from: {
          mark: "snowman"
        },
        text: "Нажми на снеговика — бросишь снежок"
      }
    ]
  },
  kuhnya: {
    title: "Кухня Рыжика",
    steps: [
      {
        move: "tap",
        from: {
          o: "carrot"
        },
        to: {
          mark: "pot"
        },
        text: "Нажми на посуду, потом на еду"
      },
      {
        move: "tap",
        from: {
          mark: "pot"
        },
        text: "По доске стучи, на блендер нажми"
      },
      {
        move: "tap",
        from: {
          mark: "plate"
        },
        to: {
          c: "mishka"
        },
        text: "Готово? Нажми на гостя — угостишь!"
      },
      {
        move: "drag",
        from: {
          o: "mushroom"
        },
        to: {
          mark: "basket"
        },
        text: "Лишнее тащи в ведро «Убрать»"
      }
    ]
  },
  risovalka: {
    title: "Обведи картинку",
    steps: [
      {
        move: "trace",
        from: {
          mark: "dots"
        },
        text: "Веди пальцем от зелёной точки"
      },
      {
        move: "tap",
        from: {
          o: "sun"
        },
        text: "Рисунок оживёт!"
      }
    ]
  },
  bukvy: {
    title: "Цифры и буквы",
    steps: [
      {
        move: "trace",
        from: {
          mark: "number"
        },
        text: "Веди от зелёной точки"
      },
      {
        move: "trace",
        from: {
          mark: "dots"
        },
        text: "Веди линии по порядку: 1, 2, 3"
      },
      {
        move: "tap",
        from: {
          o: "apple"
        },
        text: "Посчитай и узнай слово"
      }
    ]
  },
  tochki: {
    title: "Рисуем по точкам",
    steps: [
      {
        move: "tap",
        from: {
          mark: "number"
        },
        text: "Начни с первой точки"
      },
      {
        move: "trace",
        from: {
          mark: "dots"
        },
        text: "Соединяй по порядку"
      },
      {
        move: "tap",
        from: {
          o: "star"
        },
        text: "Получится картинка"
      }
    ]
  },
  professii: {
    title: "Профессии",
    steps: [
      {
        move: "tap",
        from: {
          mark: "heart"
        },
        text: "Выбери, кому помочь"
      },
      {
        move: "drag",
        from: {
          o: "apple"
        },
        to: {
          mark: "basket"
        },
        text: "Ладошка покажет, что делать"
      }
    ]
  },
  stroyka: {
    title: "Стройка",
    steps: [
      {
        move: "drag",
        from: {
          mark: "block"
        },
        to: {
          mark: "ghost"
        },
        text: "Ставь кубик на свой цвет"
      },
      {
        move: "tap",
        from: {
          o: "car"
        },
        text: "Готово — модель оживёт!"
      }
    ]
  },
  formy: {
    title: "Размер и форма",
    steps: [
      {
        move: "drag",
        from: {
          o: "apple"
        },
        to: {
          c: "papa"
        },
        text: "Дай большое яблоко папе"
      },
      {
        move: "tap",
        from: {
          mark: "star"
        },
        text: "Слушай Рыжика и нажми"
      },
      {
        move: "drag",
        from: {
          mark: "block"
        },
        to: {
          mark: "slot"
        },
        text: "Опусти фигурку в окошко"
      }
    ]
  },
  "tajnaya-kartinka": {
    title: "Тайная картинка",
    steps: [
      {
        move: "drag",
        from: {
          c: "ryzhik"
        },
        to: {
          mark: "grid"
        },
        text: "Веди Рыжика по полю"
      },
      {
        move: "tap",
        from: {
          mark: "piece"
        },
        text: "Замкни линию — откроется кусочек картинки"
      },
      {
        move: "tap",
        from: {
          mark: "heart"
        },
        text: "Береги сердечки от пчёлок"
      }
    ]
  },
  mozaika: {
    title: "Мозаика",
    steps: [
      {
        move: "drag",
        from: {
          mark: "piece"
        },
        to: {
          mark: "slot"
        },
        text: "Перетащи кусочек на место"
      },
      {
        move: "tap",
        from: {
          mark: "piece"
        },
        text: "Вверх ногами? Нажми — перевернётся"
      },
      {
        move: "drag",
        from: {
          mark: "piece"
        },
        to: {
          mark: "basket"
        },
        text: "Лишний кусочек — в корзинку"
      }
    ]
  },
  sliyanie: {
    title: "Вырасти сад",
    steps: [
      {
        move: "tap",
        from: {
          mark: "big"
        },
        text: "Выбери картинки"
      },
      {
        move: "swipe",
        from: {
          mark: "grid"
        },
        text: "Проведи пальцем — всё поедет"
      },
      {
        move: "drag",
        from: {
          o: "leaf"
        },
        to: {
          o: "flower"
        },
        text: "Две одинаковые — одна: 2+2=4"
      }
    ]
  },
  "najdi-paru": {
    title: "Найди пару",
    steps: [
      {
        move: "tap",
        from: {
          mark: "piece"
        },
        text: "Открой две карточки"
      },
      {
        move: "tap",
        from: {
          o: "apple"
        },
        text: "Одинаковые — пара!"
      },
      {
        move: "tap",
        from: {
          mark: "number"
        },
        text: "Потом: цифра и счёт, тень, по три"
      }
    ]
  },
  teni: {
    title: "Тени",
    steps: [
      {
        move: "tap",
        from: {
          o: "apple"
        },
        text: "Нажми на яблоко"
      },
      {
        move: "tap",
        from: {
          shadow: "apple"
        },
        text: "Теперь нажми на его тень"
      }
    ]
  },
  "povtori-melodiyu": {
    title: "Повтори мелодию",
    steps: [
      {
        move: "tap",
        from: {
          c: "ryzhik"
        },
        text: "Послушай песенку"
      },
      {
        move: "tap",
        from: {
          mark: "dots"
        },
        text: "Повтори ноты по порядку"
      },
      {
        move: "tap",
        from: {
          mark: "lamp"
        },
        text: "Лампочка подскажет ноту"
      }
    ]
  },
  "lopni-puzyriki": {
    title: "Лопни пузырики",
    steps: [
      {
        move: "tap",
        from: {
          o: "ball"
        },
        text: "Лопай пузырики и снежинки"
      },
      {
        move: "tap",
        from: {
          mark: "star"
        },
        text: "Выбирай по цвету или форме"
      },
      {
        move: "tap",
        from: {
          mark: "number"
        },
        text: "Потом лопай цифры по порядку"
      }
    ]
  },
  odezhda: {
    title: "Одень Рыжика",
    steps: [
      {
        move: "tap",
        from: {
          o: "sun"
        },
        text: "Посмотри в окно"
      },
      {
        move: "drag",
        from: {
          mark: "coat"
        },
        to: {
          c: "ryzhik"
        },
        text: "Одень Рыжика по погоде"
      }
    ]
  },
  sortirovka: {
    title: "Разложи по корзинкам",
    steps: [
      {
        move: "drag",
        from: {
          o: "apple"
        },
        to: {
          mark: "basket"
        },
        text: "Красное — в красную корзинку"
      },
      {
        move: "drag",
        from: {
          o: "carrot"
        },
        to: {
          mark: "basket"
        },
        text: "Потом — по виду, размеру, числу"
      }
    ]
  },
  labirint: {
    title: "Лабиринт",
    steps: [
      {
        move: "trace",
        from: {
          mark: "maze"
        },
        text: "Веди Рыжика пальцем по дорожке"
      },
      {
        move: "tap",
        from: {
          o: "apple"
        },
        text: "Собери яблоки по пути"
      }
    ]
  },
  raskraska: {
    title: "Раскраска",
    steps: [
      {
        move: "tap",
        from: {
          mark: "brush"
        },
        text: "Выбери цвет"
      },
      {
        move: "tap",
        from: {
          o: "flower"
        },
        text: "Нажми — раскрасится"
      }
    ]
  }
};

/** Level games: the star numbers come from shared/stars.ts, so the card says exactly what the code does. */
for (const [id, spec] of Object.entries(STARS)) {
  const h = HOWTO_CARDS[id];
  if (h) h.stars = starLine(spec);
}
if (HOWTO_CARDS["tajnaya-kartinka"]) HOWTO_CARDS["tajnaya-kartinka"].stars = "★★★ — ни одного укуса · ★★ — один укус · ★ — больше";
