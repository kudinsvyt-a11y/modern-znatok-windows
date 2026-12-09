// Descriptions mirror the local /ask pipeline; proposed services are named explicitly.
const architectureParts = {
  registry: {
    group: 'Подготовка знаний', title: 'Реестр редакций',
    summary: 'У одного правила может быть несколько редакций. Каждая сохраняет связь с документом и периодом действия.',
    input: 'Документ, статус, роли, редакции и пункты. При запуске сервер читает data/documents.json.',
    output: 'Индекс по document_id. По ссылке на пункт можно найти текст именно той редакции, которую использует ответ.',
    boundary: 'В проекте владелец подтверждает содержание перед публикацией. В демо загружается готовый набор.',
    sample: 'doc_ur31 :: rev_ur31_v4 :: 2.1'
  },
  release: {
    group: 'Подготовка знаний', title: 'Выпуск каталога',
    summary: 'Выпуск связывает тему обращения с подборкой пунктов. Дата выпуска и дата ДТП отвечают на разные вопросы.',
    input: 'Код подборки, дата выпуска, продукт, тема и список clause_refs.',
    output: 'Подборка ссылок на редакции и пункты для проверки при запросе.',
    boundary: 'По проекту новый выпуск активируется целиком в 00:00 МСК. В демо выпуски заранее заданы в CATALOG_CODES.',
    sample: '20261005010017 → УР-31, ред. 4, пп. 2.1 и 2.4'
  },
  search: {
    group: 'Обработка вопроса', title: 'Поиск применимого правила',
    summary: 'Вопрос сотрудника поступает вместе с продуктом и датой события. Это помогает отличить похожее дело от применимого правила.',
    input: 'POST /ask принимает question, role, product, event_type, event_date и дополнительные признаки дела.',
    output: 'Список кандидатов clause_refs. При нехватке вводных агент может запросить уточнение, при отсутствии подборки - передать вопрос человеку.',
    boundary: 'Демо сначала ищет код в самом позднем выпуске, затем допускает поиск по продукту и теме в другом выпуске. Это отличается от проектной привязки запроса к одному выпуску.',
    sample: 'Авто Плюс × ДТП с двумя автомобилями'
  },
  gate: {
    group: 'Обработка вопроса', title: 'Шлюз прав и применимости',
    summary: 'Найденный пункт ещё предстоит проверить. Только прошедшие отбор правила попадают в ответ.',
    input: 'Кандидаты поиска, роль сотрудника, статус документа и период действия редакции.',
    output: 'До десяти отобранных пунктов. Из них агент собирает текст и ссылки на основания.',
    boundary: 'УР-57 закрыта оператору контакт-центра. Роль в демо приходит в запросе. Корпоративная авторизация предусмотрена проектом.',
    sample: 'role = cc   ·   event_date = 2026-10-04'
  },
  operator: {
    group: 'Рабочее место', title: 'Помощник оператора',
    summary: 'Во время звонка оператор получает допустимую реплику и основание для неё.',
    input: 'Вопрос о регистрации ДТП, сведения о продукте и разрешённые пункты регламента.',
    output: 'Для «Авто Плюс» и ДТП с двумя авто 4 октября заявления и фото достаточно для регистрации. Комплект для рассмотрения проверит специалист.',
    boundary: 'В демо ответ формирует Python-код и показывает чат. В проекте подсказка открывается прямо в рабочем месте оператора.',
    sample: 'role = cc   →   employee_text + citations'
  },
  claims: {
    group: 'Рабочее место', title: 'Помощник специалиста',
    summary: 'Специалист видит требования к комплекту с учётом даты события и этапа дела.',
    input: 'Роль урегулирования, продукт, сведения о событии, канал передачи документа.',
    output: 'В примере по «Авто Плюс» скан из приложения подходит для предварительной проверки. Итоговый комплект проверяют отдельно.',
    boundary: 'В проекте правило выводится в карточке дела. В демо используется тот же маршрут /ask. Решение о выплате принимает человек.',
    sample: 'role = cl   ·   УР-31, ред. 4, п. 3.2'
  },
  audit: {
    group: 'Проверка результата', title: 'След ответа',
    summary: 'После ответа можно установить, на какие пункты опирался помощник.',
    input: 'Исход обработки, дата выпуска, использованные коды подборок и идентификаторы пунктов.',
    output: 'Демо возвращает эти поля в AskResponse. Для уточнения или передачи списки оснований могут быть пустыми.',
    boundary: 'Проектный журнал нужен для разбора ошибки и отзыва правила. Постоянное хранение журнала в локальном /ask не реализовано.',
    sample: 'release_date · lookup_codes_used · point_ids_used'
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
  for (const [label, value] of [['Вход', part.input], ['Выход', part.output], ['Реализация', part.boundary]]) {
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
