const architectureParts = {
  "registry": {
    "group": "Хранение знаний",
    "title": "Реестр документов",
    "summary": "PostgreSQL хранит каждую редакцию вместе с её пунктами, владельцем и областью применения.",
    "input": "SQL-дамп или импорт документа с кодом, редакцией, типом, статусом и метками доступа.",
    "output": "Редакцию можно найти по коду и номеру, а отдельный пункт - по его обозначению в исходнике.",
    "boundary": "В дампе 107 записей. Семь относятся к кейсу «Модерна», 100 пришли из внешнего корпуса.",
    "sample": "documents → clauses"
  },
  "release": {
    "group": "Отбор регламента",
    "title": "Как выбирается редакция",
    "summary": "Сервис проверяет, какой утверждённый регламент подходит для этого события и сотрудника.",
    "input": "Роль, продукт, вид события, дата ДТП и этап дела.",
    "output": "При одном совпадении возвращает регламент и его пункты для выбранного этапа. Список пунктов бывает пустым. При нескольких регламентах или отсутствии основания рекомендует передачу человеку.",
    "boundary": "Дата начала включается в период действия, дата окончания служит его верхней исключённой границей. Сентябрьское ДТП сохраняет старую редакцию и при звонке в октябре.",
    "sample": "POST /v1/resolve"
  },
  "search": {
    "group": "Поиск текста",
    "title": "Как находятся выдержки",
    "summary": "Поиск по словам в PostgreSQL и поиск по смыслу в FAISS дают два списка кандидатов. Сервис объединяет их по позициям (RRF).",
    "input": "Вопрос, роль сотрудника и продукт. Агент запрашивает до пяти фрагментов.",
    "output": "Текст выдержки, код и редакция документа, номер фрагмента. От одной редакции в ответ попадает максимум одна выдержка.",
    "boundary": "Дата ДТП и этап дела в этот поисковый запрос не передаются. Статус и дату правила сотрудник сверяет отдельно.",
    "sample": "POST /v1/search"
  },
  "gate": {
    "group": "Права на материалы",
    "title": "Что видит сотрудник",
    "summary": "Роль и продукт ограничивают набор текстов, которые сервис знаний может передать Знатоку.",
    "input": "Роль из формы, продукт из карточки и метки allowed_roles и products у документа.",
    "output": "Для оператора по «Авто Плюс» этим двум условиям отвечают 9 фрагментов. Памятка УР-57 оператору закрыта.",
    "boundary": "Роль сейчас выбирают в форме. Для рабочего внедрения её должна подтверждать учётная запись сотрудника.",
    "sample": "cc · Авто Плюс"
  },
  "operator": {
    "group": "Контакт-центр",
    "title": "Вопрос из звонка",
    "summary": "Оператор выбирает учебное обращение и переносит его в форму Знатока на этом сайте.",
    "input": "Из звонка переходят вопрос, продукт и дата события. Вид события и этап можно уточнить в форме.",
    "output": "Для ДТП 4 октября по «Авто Плюс» заявление и фото позволяют зарегистрировать дело. Достаточность комплекта проверяет специалист.",
    "boundary": "Очередь звонков работает в браузере. Для отправки вопроса и получения ответа нужен доступный API Знатока.",
    "sample": "УР-31 · ред. 4 · пп. 2.1 и 2.4"
  },
  "claims": {
    "group": "Урегулирование",
    "title": "Вопрос по делу",
    "summary": "Специалист выбирает роль «Урегулирование» в той же форме. Роль меняет набор доступных ему источников.",
    "input": "Продукт, дата ДТП, этап дела и вопрос, например о скане, переданном через приложение.",
    "output": "Указанный в кейсе п. 3.2 позволяет использовать скан для предварительной проверки. Для итогового рассмотрения специалист проверяет полный комплект.",
    "boundary": "В поставке у пункта 3.2 и у самой редакции по-разному размечены этапы. Для этапа проверки документов возможна выдача выдержки через поиск. Подключение к корпоративной карточке дела запланировано для пилота.",
    "sample": "cl · УР-31 · ред. 4 · п. 3.2"
  },
  "audit": {
    "group": "Результат запроса",
    "title": "На что опирался ответ",
    "summary": "Структура ответа API позволяет разобрать один запрос и увидеть, какие материалы использовал Знаток.",
    "input": "Исход обработки, текст сотруднику, цитаты, недостающие сведения и следующий шаг, когда он указан.",
    "output": "В основании может стоять пункт регламента или номер поискового фрагмента. Исходный ответ сервера можно раскрыть под репликой.",
    "boundary": "Уточнение может вернуться без цитат. Для проверки истории обращений в пилоте потребуется постоянный журнал.",
    "sample": "outcome · citations · point_ids_used"
  }
};

const machine = document.querySelector('.machine');
const detail = machine.querySelector('.machine-detail');
const nodes = [...machine.querySelectorAll('[data-part]')];
const hoverAvailable = matchMedia('(any-hover: hover)');
let current;

function showPart(node) {
  if (node === current) return;
  const part = architectureParts[node.dataset.part];
  if (current) current.setAttribute('aria-pressed', 'false');
  node.setAttribute('aria-pressed', 'true');
  current = node;
  detail.querySelector('.machine-type').textContent = part.group;
  detail.querySelector('h3').textContent = part.title;
  detail.querySelector('.machine-summary').textContent = part.summary;
  const list = detail.querySelector('dl');
  list.replaceChildren();
  for (const [label, value] of [['Вход', part.input], ['Выход', part.output], ['Что учитывать', part.boundary]]) {
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    list.append(term, description);
  }
  detail.querySelector('code').textContent = part.sample;
}

for (const node of nodes) {
  node.addEventListener('pointerenter', event => {
    if (hoverAvailable.matches && event.pointerType !== 'touch') showPart(node);
  });
  node.addEventListener('focus', () => showPart(node));
  node.addEventListener('click', () => {
    showPart(node);
    if (matchMedia('(max-width: 850px)').matches) {
      detail.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  });
  node.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      showPart(node);
    }
  });
}
showPart(nodes[0]);

document.querySelectorAll('.cycle-plate [data-milestone]').forEach(link => {
  link.addEventListener('click', event => {
    event.preventDefault();
    const stage = document.querySelector(link.getAttribute('href'));
    stage.open = true;
    stage.querySelector('summary').focus();
  });
});
