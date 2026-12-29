const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

let currentTask = 0;
const completed = new Set();
let selectedAnswer = null;
let selectedLeft = null;
let matches = {};
let codeOrder = [];
let soundOn = true;
let audioContext = null;

const tasks = [
  {
    zone: 'СИСТЕМА 01 · ЦЕНТР ЛОГИКИ', station: 'Центр логики', icon: '🧠', title: 'Проверка пропуска', type: 'choice',
    prompt: 'Робот пропускает эльфа в хранилище, только если у него есть электронный пропуск И он знает секретное слово. Какое условие Python проверит правильно?',
    hint: '💡 Подсказка: вспомни, как работают операторы and и or.',
    code: 'if has_pass and secret_word == "СНЕГ":',
    options: [['A', 'if has_pass or secret_word == "СНЕГ":'], ['B', 'if has_pass and secret_word == "СНЕГ":'], ['C', 'if has_pass = True and secret_word:'], ['D', 'if has_pass not secret_word:']],
    answer: 'B', success: 'Верно! Логика допуска восстановлена.'
  },
  {
    zone: 'СИСТЕМА 01 · ЦЕНТР ЛОГИКИ', station: 'Центр логики', icon: '🧠', title: 'Условие для срочной посылки', type: 'input',
    prompt: 'Посылку отправляют срочно, если её приоритет не меньше 3 И количество на складе больше 0. Запиши условие Python для переменных priority и stock.',
    hint: '💡 Подсказка: Используй имена переменных из условия.',
    code: 'if ...:',
    accepted: ['priority >= 3 and stock > 0', '(priority >= 3) and (stock > 0)', 'priority > 2 and stock >= 1'],
    success: 'Точно! Условие проверяет оба требования.'
  },
  {
    zone: 'СИСТЕМА 01 · ЦЕНТР ЛОГИКИ', station: 'Центр логики', icon: '🧠', title: 'Снежинки и кристаллы', type: 'choice',
    prompt: 'Даны snowflakes = 4 и crystals = 7. Что выведет программа?',
    hint: '💡 Подсказка: Вспомни приоритет операций and и or.',
    code: 'snowflakes = 4\ncrystals = 7\nprint(snowflakes < 5 and crystals == 7 or snowflakes + crystals == 10)',
    options: [['A', 'True'], ['B', 'False'], ['C', '7'], ['D', 'Программа вызовет ошибку']], answer: 'A',
    success: 'Да! Выражение в итоге истинно.'
  },
  {
    zone: 'СИСТЕМА 02 · АРХИВ ДАННЫХ', station: 'Архив данных', icon: '🗃️', title: 'Тайны эльфийского архива', type: 'match',
    prompt: 'Глюкус перепутал карточки с описаниями структур Python. Соедини каждую структуру с её свойством.',
    hint: '💡 Подсказка: вспомни, что можно изменять, где хранятся пары ключ–значение и какие элементы не повторяются.',
    left: [['tuple', 'Кортеж'], ['dict', 'Словарь'], ['set', 'Множество'], ['list', 'Список']],
    right: [
      ['list', 'Изменяемая упорядоченная коллекция'],
      ['set', 'Коллекция уникальных элементов без гарантии порядка'],
      ['tuple', 'Неизменяемая упорядоченная последовательность'],
      ['dict', 'Хранит данные в парах «ключ: значение»']
    ],
    answer: { tuple: 'tuple', dict: 'dict', set: 'set', list: 'list' },
    success: 'Отлично! Карточки структур данных снова на своих местах.'
  },
  {
    zone: 'СИСТЕМА 02 · АРХИВ ДАННЫХ', station: 'Архив данных', icon: '🗃️', title: 'Адрес доставки', type: 'input',
    prompt: 'В кортеже хранятся этапы доставки. Какое значение вернёт выражение parcel[-2]?',
    hint: '💡 Подсказка: Вспомни, как работают отрицательные индексы.',
    code: 'parcel = ("Мастерская Эльфов", "Склад готовых подарков", "Оленюшня", "Дом", "Ёлка")\nprint(parcel[-2])',
    accepted: ['Дом', '"Дом"', "'Дом'"],
    success: 'Верно! Отрицательная индексация работает.'
  },
  {
    zone: 'СИСТЕМА 02 · АРХИВ ДАННЫХ', station: 'Архив данных', icon: '🗃️', title: 'Доставка конкретному получателю', type: 'input',
    prompt: 'В базе адресов лежит вложенный словарь. Как обратиться к названию города получателя Ваня?',
    hint: '💡 Подсказка: сначала обратись к ключу получателя, затем к ключу city.',
    code: 'delivery = {\n           "Ваня": {"city": "Хабаровск", "street": "Снежная"},\n           "Петя": {"city": "Красноярск", "street": "Зимняя"},\n           "Катя": {"city": "Москва", "street": "Ледяная"}\n           }',
    accepted: ['delivery["Ваня"]["city"]', "delivery['Ваня']['city']"],
    success: 'Да! Вложенное значение найдено по двум ключам.'
  },
  {
    zone: 'СИСТЕМА 02 · АРХИВ ДАННЫХ', station: 'Архив данных', icon: '🎄', title: 'Новогодние находки', type: 'choice',
    prompt: 'В первом списке найдены слова {"снег", "ёлка", "звезда"}, а во втором — {"звезда", "подарок", "свеча"}. Что получится при вычислении first ^ second?',
    hint: '💡 Подсказка: оператор ^ оставляет слова, которые есть только в одном из двух множеств. Общие слова не попадут в результат.',
    code: 'first = {"снег", "ёлка", "звезда"}\nsecond = {"звезда", "подарок", "свеча"}\nprint(first ^ second)',
    options: [
      ['A', '{"звезда"}'],
      ['B', '{"снег", "ёлка", "подарок", "свеча", "звезда"}'],
      ['C', '{"снег", "ёлка", "подарок", "свеча"}'],
      ['D', '{"подарок", "свеча"}']
    ],
    answer: 'C',
    success: 'Отлично! Общая звезда исключена, остались только уникальные новогодние слова.'
  },
  {
    zone: 'СИСТЕМА 03 · КОДОВЫЙ КОТЁЛ', station: 'Кодовый котёл', icon: '🐍', title: 'Варим коды', type: 'table',
    prompt: 'В котле подарков запутался цикл. Заполни таблицу',
    hint: '💡 Подсказка:  какое значение total будет на каждой итерации (на каждом проходе цикла)?',
    code: 'total = 1\nfor n in [2, 3, 4]:\n    total *= n\n    if total > 10:\n        total -= 2\n    print(total)',
    rows: ['n = 2', 'n = 3', 'n = 4'], options: ['2', '6', '24', '22', '12'], answer: ['2', '6', '22'],
    success: 'Таблица заполнена правильно. Цикл снова считает без сбоев.'
  },
  {
    zone: 'СИСТЕМА 03 · КОДОВЫЙ КОТЁЛ', station: 'Кодовый котёл', icon: '🐍', title: 'Шифруем снежинку', type: 'input',
    prompt: 'Кодовая фраза зашифрована с помощью среза. Что выведет эта программа?',
    hint: '💡 Подсказка: начни с индекса 1, до 6, третий параметр - шаг',
    code: 'secret = "SNOWFLAKE"\nprint(secret[1:6:2])',
    accepted: ['NWL', '"NWL"', "'NWL'"],
    success: 'Верно! Срез строки восстановлен.'
  },
  {
    zone: 'СИСТЕМА 03 · КОДОВЫЙ КОТЁЛ', station: 'Кодовый котёл', icon: '🐍', title: 'Сортировка украшений', type: 'choice',
    prompt: 'Эльф сортировал новогодние украшения, но программа печатает None. \nКак лучше исправить код, если нужен новый отсортированный список, а исходный список должен остаться без изменений?',
    hint: '💡 Подсказка: sort() изменяет список на месте и возвращает None. sorted() возвращает новый список.',
    code: 'decorations = ["подарок", "снежинка", "ёлка"]\nresult = decorations.sort()\nprint(result)',
    options: [['A', 'result = decorations.sort()'], ['B', 'result = sorted(decorations)'], ['C', 'result = decorations.reverse()'], ['D', 'result = decorations.append(4)']], answer: 'B',
    success: 'Отличная отладка! Теперь исходный список останется без изменений.'
  },
  {
    zone: 'СИСТЕМА 04 · ЛЕДЯНОЙ МАРШРУТ', station: 'Ледяной маршрут', icon: '🗺️', title: 'Доставка новогодних подарков', type: 'route',
    prompt: 'Навигатор саней Деда Мороза повреждён! Нужно доставить подарки из Почты Деда Мороза в Резиденцию Деда Мороза. Выбери маршрут с наименьшей общей длиной. Все дороги двусторонние.',
    hint: '💡 Подсказка: сложи длины всех дорог на каждом маршруте. Самый короткий отдельный участок ещё не гарантирует самый короткий маршрут целиком.',
    answer: 'ACEF',
    success: 'Отлично! Подарки доставлены кратчайшим маршрутом!'
  },
  {
    zone: 'СИСТЕМА 04 · ЛЕДЯНОЙ МАРШРУТ', station: 'Ледяной маршрут', icon: '🗺️', title: 'Сколько километров до резиденции?', type: 'input',showRouteMap: true,
    prompt: 'Ты нашёл кратчайший маршрут от Почты Деда Мороза до Резиденции Деда Мороза. Какова его общая длина? Введи только число километров.',
    hint: '💡 Подсказка: сложи длины дорог на выбранном маршруте.',
    accepted: ['7', '7км', '7 км'],
    success: 'Верно! Сани доставят подарки всего за 7 километров.'
  },
  {
    zone: 'СИСТЕМА 04 · ЛЕДЯНОЙ МАРШРУТ', station: 'Ледяной маршрут', icon: '🗺️', title: 'Уникальные коды посылок', type: 'build',
    prompt: 'В списке есть повторяющиеся коды. Собери программу, которая создаёт множество уникальных кодов, а затем выводит количество уникальных значений.',
    hint: '💡 Подсказка: сначала создай исходный список, затем преобразуй его в set, после этого посчитай длину.',
    blocks: ['print(len(unique_codes))', 'codes = ["ICE", "SNOWFLAKE", "STAR", "SANTA", "ICE", "SNOWFLAKE", "SANTA"]', 'unique_codes = set(codes)'],
    answer: [1, 2, 0], success: 'Собрано! Программа убирает повторы и считает уникальные коды.'
  },
  {
    zone: 'СИСТЕМА 05 · ЗАПУСК САНЕЙ', station: 'Запуск саней', icon: '🚀', title: 'Подарок со скидкой', type: 'input',
    prompt: 'Функция уменьшает стоимость подарка на 10%. Какое число вернёт вызов gift_price(800)?',
    hint: '💡 Подсказка: 10% от цены — это 0.1 от неё. Функция возвращает 90% исходной стоимости.',
    code: 'def gift_price(price):\n    return price * 0.9\n\nprint(gift_price(800))',
    accepted: ['720', '720.0'], success: 'Верно! Функция возвращает правильную цену со скидкой.'
  },
  {
    zone: 'СИСТЕМА 05 · ЗАПУСК САНЕЙ', station: 'Запуск саней', icon: '🚀', title: 'Праздничные расходы', type: 'choice',
    prompt: 'Программа должна сложить цены всех подарков. Какая строка должна быть внутри цикла вместо total = price?',
    hint: '💡 Подсказка: накопитель должен сохранять предыдущую сумму и прибавлять к ней очередную цену.',
    code: 'total = 0\nfor price in [120, 80, 50]:\n    total = price\nprint(total)',
    options: [['A', 'total = 0'], ['B', 'total -= price'], ['C', 'total += price'], ['D', 'total == price']], answer: 'C',
    success: 'Исправлено! Теперь сумма накапливается на каждой итерации.'
  }
];

function beep(frequency = 520, duration = .12, wave = 'sine') {
  if (!soundOn) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.05, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
  } catch (error) { /* Звук необязателен: квест работает и без Web Audio API. */ }
}
function successSound() { beep(660, .12); setTimeout(() => beep(880, .16), 120); setTimeout(() => beep(1100, .22), 240); }
function showToast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2100); }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char])); }
function normalizeAnswer(value) { return String(value).trim().replace(/\s+/g, '').replace(/[“”‘’]/g, "'").toLowerCase(); }

function initialise() {
  buildTaskCards();
  $('#startBtn').addEventListener('click', () => { $('#story').scrollIntoView({ behavior: 'smooth' }); beep(500, .1); });
  $('#briefingBtn').addEventListener('click', () => {
    $('#story').classList.add('hidden'); $('#intro').classList.add('hidden'); $('#mission').classList.remove('hidden');
    renderTask(0); $('#mission').scrollIntoView({ behavior: 'smooth' }); beep(620, .15);
  });
  $('#soundToggle').addEventListener('click', event => {
    soundOn = !soundOn;
    event.currentTarget.textContent = soundOn ? '🔊 Звук' : '🔇 Без звука';
    event.currentTarget.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) beep(700, .1);
  });
  $('#checkBtn').addEventListener('click', handleCheck);
  $('#restartBtn').addEventListener('click', () => {
    completed.clear(); $('#finale').classList.add('hidden'); $('#mission').classList.remove('hidden');
    updateProgress(); renderTask(0); $('#mission').scrollIntoView({ behavior: 'smooth' });
  });
  renderTask(0);
}

function buildTaskCards() {
  const grid = $('#questGrid');
  grid.innerHTML = tasks.map((task, index) => `
    <button class="quest-card ${index ? 'locked' : 'active'}" data-task="${index}" type="button">
      <span class="quest-number">${String(index + 1).padStart(2, '0')}</span>
      <span class="quest-emoji">${task.icon}</span>
      <b>${escapeHtml(task.title)}</b>
      <small>${escapeHtml(task.station)}</small>
      <span class="quest-status">${index ? '🔒 Закрыто' : 'Открыто →'}</span>
    </button>`).join('');
  $$('[data-task]').forEach(card => card.addEventListener('click', () => {
    const index = Number(card.dataset.task);
    const highestOpen = completed.size === 0 ? 0 : Math.max(...completed) + 1;
    if (index <= highestOpen || completed.has(index)) {
      renderTask(index); $('#taskPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else showToast('Сначала выполни предыдущее задание 🔒');
  }));
}

function updateProgress() {
  $('#progressLabel').textContent = `${completed.size} / ${tasks.length}`;
  $('#progressFill').style.width = `${completed.size / tasks.length * 100}%`;
  $('#fragmentCount').textContent = completed.size;
  $$('.quest-card').forEach((card, index) => {
    const highestOpen = completed.size === 0 ? 0 : Math.max(...completed) + 1;
    const isDone = completed.has(index);
    const isOpen = index <= highestOpen;
    card.classList.toggle('active', index === currentTask);
    card.classList.toggle('done', isDone);
    card.classList.toggle('locked', !isOpen && !isDone);
    card.querySelector('.quest-status').textContent = isDone ? '✓ Выполнено' : isOpen ? 'Открыто →' : '🔒 Закрыто';
  });
}

function renderTask(index) {
  currentTask = index;
  selectedAnswer = null; selectedLeft = null; matches = {}; codeOrder = [];
  const task = tasks[index];
  $('#taskKicker').textContent = `${task.zone} · ЗАДАНИЕ ${String(index + 1).padStart(2, '0')} / ${tasks.length}`;
  $('#taskTitle').textContent = task.title;
  $('#taskIcon').textContent = task.icon;
  $('#taskIntro').textContent = task.prompt;
  $('#taskHint').textContent = task.hint;
  $('#feedback').className = 'feedback'; $('#feedback').textContent = '';
  $('#checkBtn').disabled = false; $('#checkBtn').style.opacity = '1';
  $('#checkBtn').textContent = completed.has(index) ? (index === tasks.length - 1 ? 'Завершить миссию' : 'Следующее задание →') : 'Проверить ответ';
  const body = $('#taskBody'); body.innerHTML = '';
  if (task.code) body.insertAdjacentHTML('beforeend', `<pre class="code-line">${escapeHtml(task.code)}</pre>`);
  switch (task.type) {
    case 'choice': renderChoice(body, task); break;
    case 'input': renderInput(body, task); break;
    case 'match': renderMatch(body, task); break;
    case 'table': renderTable(body, task); break;
    case 'route': renderRoute(body); break;
    case 'build': renderBuild(body, task); break;
  }
  updateProgress();
}

function renderChoice(body, task) {
  const options = task.options.map(([key, label]) => `<button class="option" data-answer="${key}" type="button"><span class="letter">${key}</span><span>${escapeHtml(label)}</span></button>`).join('');
  body.insertAdjacentHTML('beforeend', `<div class="answer-options">${options}</div>`);
  $$('[data-answer]').forEach(button => button.addEventListener('click', () => {
    $$('.option').forEach(option => option.classList.remove('selected'));
    button.classList.add('selected'); selectedAnswer = button.dataset.answer; beep(430, .07);
  }));
}

function renderInput(body) {
  const task = tasks[currentTask];

  // Показываем карту только в задании про расстояние до резиденции
  if (task.showRouteMap) {
    renderRouteMap(body);
  }

  body.insertAdjacentHTML('beforeend', `
    <label class="answer-label" for="freeAnswer">Твой ответ</label>
    <input
      id="freeAnswer"
      class="answer-input"
      type="text"
      autocomplete="off"
      spellcheck="false"
      placeholder="Введи выражение или результат…"
    >
  `);
}

function renderMatch(body, task) {
  const right = [...task.right].sort(() => Math.random() - .5);

  body.insertAdjacentHTML('beforeend', `<div class="match-grid">
    <div class="match-col">
      ${task.left.map(([id, label]) => `
        <button class="match-item" type="button" data-left="${id}">
          <code>${escapeHtml(label)}</code>
          <span class="match-mark"></span>
        </button>
      `).join('')}
    </div>

    <div class="match-col">
      ${right.map(([id, label]) => `
        <button class="match-item" type="button" data-right="${id}">
          <span>${escapeHtml(label)}</span>
          <span class="match-mark"></span>
        </button>
      `).join('')}
    </div>
  </div>

  <p class="match-count">
    Выбрано пар: <b id="pairCount">0 / ${task.left.length}</b>.
    Нажми слева на структуру, затем справа на описание.
    Пару можно изменить.
  </p>`);

  const leftButtons = $$('[data-left]');
  const rightButtons = $$('[data-right]');

  // Цвет каждой пары
  const pairClasses = ['pair-0', 'pair-1', 'pair-2', 'pair-3'];

  // Обновление внешнего вида карточек
  function updateMatchVisuals() {
    leftButtons.forEach((item, index) => {
      const rightId = matches[item.dataset.left];
      const mark = item.querySelector('.match-mark');

      pairClasses.forEach(cls => item.classList.remove(cls));

      item.classList.toggle('chosen', item.dataset.left === selectedLeft);
      item.classList.toggle('paired', rightId !== undefined);

      mark.textContent = rightId !== undefined ? '✓' : '';

      if (rightId !== undefined) {
        item.classList.add(pairClasses[index % pairClasses.length]);
      }
    });

    rightButtons.forEach(item => {
      const leftIndex = task.left.findIndex(
        ([leftId]) => matches[leftId] === item.dataset.right
      );

      const mark = item.querySelector('.match-mark');

      pairClasses.forEach(cls => item.classList.remove(cls));

      item.classList.toggle('paired', leftIndex !== -1);
      mark.textContent = leftIndex !== -1 ? '✓' : '';

      if (leftIndex !== -1) {
        item.classList.add(pairClasses[leftIndex % pairClasses.length]);
      }
    });

    $('#pairCount').textContent =
      `${Object.keys(matches).length} / ${task.left.length}`;
  }

  // Выбор структуры слева
  leftButtons.forEach(button => {
    button.addEventListener('click', () => {
      selectedLeft = button.dataset.left;

      updateMatchVisuals();
      beep(430, .06);
    });
  });

  // Выбор описания справа
  rightButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (selectedLeft === null) {
        showToast('Сначала выбери структуру слева');
        return;
      }

      // Убираем прежнюю связь, если это описание уже выбрано
      for (const [leftId, rightId] of Object.entries(matches)) {
        if (rightId === button.dataset.right && leftId !== selectedLeft) {
          delete matches[leftId];
        }
      }

      matches[selectedLeft] = button.dataset.right;
      selectedLeft = null;

      updateMatchVisuals();
      beep(520, .07);
    });
  });

  updateMatchVisuals();
}


function renderTable(body, task) {
  const rows = task.rows.map((label, index) => `<tr><td>${escapeHtml(label)}</td><td><select class="table-answer" data-row="${index}"><option value="">Выбери…</option>${task.options.map(option => `<option value="${escapeHtml(option)}">${escapeHtml(option)}</option>`).join('')}</select></td></tr>`).join('');
  body.insertAdjacentHTML('beforeend', `<div class="table-wrap"><table><thead><tr><th>Итерация</th><th>Значение total после выполнения цикла</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}

function renderRouteMap(body) {
  body.insertAdjacentHTML('beforeend', `
    <svg class="route-map"
         viewBox="0 0 845 370"
         role="img"
         aria-label="Карта новогодних станций и дорог">

      <g class="edges">
        <line class="edge" x1="155" y1="160" x2="220" y2="110"/>
        <line class="edge" x1="155" y1="200" x2="220" y2="260"/>
        <line class="edge" x1="360" y1="85" x2="460" y2="85"/>
        <line class="edge" x1="360" y1="105" x2="460" y2="265"/>
        <line class="edge" x1="360" y1="285" x2="460" y2="285"/>
        <line class="edge" x1="600" y1="105" x2="680" y2="160"/>
        <line class="edge" x1="600" y1="265" x2="680" y2="200"/>
        <line class="edge" x1="290" y1="115" x2="290" y2="255"
              stroke-dasharray="5 6"/>
      </g>

      <g class="distance-labels">
        <text x="177" y="126">4 км</text>
        <text x="177" y="237">2 км</text>
        <text x="410" y="70">3 км</text>
        <text x="390" y="185">7 км</text>
        <text x="410" y="273">2 км</text>
        <text x="635" y="125">5 км</text>
        <text x="635" y="246">3 км</text>
        <text x="302" y="188">6 км</text>
      </g>

      <rect class="node start" x="25" y="150" width="130" height="60" rx="12"/>
      <rect class="node" x="220" y="55" width="140" height="60" rx="12"/>
      <rect class="node" x="220" y="255" width="140" height="60" rx="12"/>
      <rect class="node" x="460" y="55" width="140" height="60" rx="12"/>
      <rect class="node" x="460" y="255" width="140" height="60" rx="12"/>
      <rect class="node end" x="680" y="150" width="140" height="60" rx="12"/>

      <g class="station-label" text-anchor="middle" dominant-baseline="middle">
        <text x="90" y="180">
          <tspan x="90" dy="-7">Почта Деда</tspan>
          <tspan x="90" dy="15">Мороза</tspan>
        </text>
        <text x="290" y="85">
          <tspan x="290" dy="-7">Ёлочная</tspan>
          <tspan x="290" dy="15">площадь</tspan>
        </text>
        <text x="290" y="285">
          <tspan x="290" dy="-7">Снежный</tspan>
          <tspan x="290" dy="15">мост</tspan>
        </text>
        <text x="530" y="85">
          <tspan x="530" dy="-7">Мастерская</tspan>
          <tspan x="530" dy="15">эльфов</tspan>
        </text>
        <text x="530" y="285">
          <tspan x="530" dy="-7">Ледяной</tspan>
          <tspan x="530" dy="15">порт</tspan>
        </text>
        <text x="750" y="180">
          <tspan x="750" dy="-7">Резиденция</tspan>
          <tspan x="750" dy="15">Деда Мороза</tspan>
        </text>
      </g>
    </svg>

    <p class="graph-note">
      ❄️ Все дороги двусторонние. Расстояния указаны в километрах.
    </p>
  `);
}

function renderRoute(body) {
  renderRouteMap(body);
  const task = tasks[currentTask];

  if (task.type === 'route') {
    body.insertAdjacentHTML('beforeend', `
      <div class="route-options">

        <button class="route-choice"
                data-route="ABDF"
                type="button">
          🎄 Почта Деда Мороза →
          Ёлочная площадь →
          Мастерская эльфов →
          Резиденция Деда Мороза
        </button>

        <button class="route-choice"
                data-route="ACEF"
                type="button">
          ❄️ Почта Деда Мороза →
          Снежный мост →
          Ледяной порт →
          Резиденция Деда Мороза
        </button>

        <button class="route-choice"
                data-route="ABEF"
                type="button">
          🎁 Почта Деда Мороза →
          Ёлочная площадь →
          Ледяной порт →
          Резиденция Деда Мороза
        </button>

        <button class="route-choice"
                data-route="ACBDF"
                type="button">
          ⛄ Почта Деда Мороза →
          Снежный мост →
          Ёлочная площадь →
          Мастерская эльфов →
          Резиденция Деда Мороза
        </button>

      </div>
    `);

    $$('.route-choice').forEach(button => {
      button.addEventListener('click', () => {
        $$('.route-choice').forEach(item =>
          item.classList.remove('selected')
        );

        button.classList.add('selected');
        selectedAnswer = button.dataset.route;
        beep(430, .07);
      });
    });
  }
}

function renderBuild(body, task) {
  body.insertAdjacentHTML('beforeend', `<p class="build-instruction">Нажимай на блоки в нужном порядке. Чтобы убрать блок, нажми на него в поле программы.</p>
    <div class="code-builder" id="codeBank">${task.blocks.map((block, index) => `<button class="code-chip" data-chip="${index}" type="button">${escapeHtml(block)}</button>`).join('')}</div>
    <div class="code-output" id="codeOutput"><span class="placeholder">Твоя программа появится здесь…</span></div>`);
  $$('[data-chip]').forEach(button => button.addEventListener('click', () => {
    const index = Number(button.dataset.chip); if (codeOrder.includes(index)) return;
    codeOrder.push(index); renderCodeOrder(task); beep(460, .06);
  }));
}
function renderCodeOrder(task) {
  const output = $('#codeOutput');
  output.innerHTML = codeOrder.length ? codeOrder.map(index => `<button class="code-chip" data-remove="${index}" type="button">${escapeHtml(task.blocks[index])} ✕</button>`).join('') : '<span class="placeholder">Твоя программа появится здесь…</span>';
  $$('[data-remove]').forEach(button => button.addEventListener('click', () => {
    codeOrder = codeOrder.filter(index => index !== Number(button.dataset.remove)); renderCodeOrder(task);
  }));
}

function isCorrect(task) {
  if (task.type === 'choice') return selectedAnswer === task.answer;
  if (task.type === 'input') return task.accepted.some(answer => normalizeAnswer(answer) === normalizeAnswer($('#freeAnswer').value));
  if (task.type === 'match') return Object.keys(matches).length === task.left.length && Object.entries(task.answer).every(([left, right]) => matches[left] === right);
  if (task.type === 'table') return $$('.table-answer').every((select, index) => select.value === task.answer[index]);
  if (task.type === 'route') return selectedAnswer === task.answer;
  if (task.type === 'build') return codeOrder.join(',') === task.answer.join(',');
  return false;
}

function handleCheck() {
  if (completed.has(currentTask)) {
    if (currentTask === tasks.length - 1) showFinale();
    else { renderTask(currentTask + 1); $('#taskPanel').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    return;
  }
  const task = tasks[currentTask];
  if (isCorrect(task)) {
    completed.add(currentTask);
    const feedback = $('#feedback'); feedback.textContent = `✓ ${task.success}`; feedback.className = 'feedback good';
    successSound(); updateProgress(); confetti();
    $('#checkBtn').textContent = currentTask === tasks.length - 1 ? 'Завершить миссию' : 'Следующее задание →';
    showToast('Задание выполнено! +1 снежинка ❄️');
  } else {
    const feedback = $('#feedback');
    feedback.textContent = 'Пока не принято. Проверь рассуждение и попробуй ещё раз. Правильный ответ не раскрываем.';
    feedback.className = 'feedback bad'; beep(180, .2, 'triangle');
  }
}

function confetti() {
  const layer = $('#confettiLayer');
  for (let index = 0; index < 24; index += 1) {
    const piece = document.createElement('span'); piece.className = 'confetti';
    piece.textContent = ['❄', '✦', '🎉', '✨'][Math.floor(Math.random() * 4)];
    piece.style.left = `${Math.random() * 100}%`; piece.style.animationDelay = `${Math.random() * .7}s`;
    layer.appendChild(piece); setTimeout(() => piece.remove(), 3500);
  }
}
function showFinale() {
  $('#mission').classList.add('hidden'); $('#finale').classList.remove('hidden');
  $('#finalScore').textContent = `${completed.size}/${tasks.length}`;
  $('#finale').scrollIntoView({ behavior: 'smooth' }); confetti(); successSound();
}

initialise();
