const getApiBase = () => localStorage.getItem('apiBaseUrl') || '';

async function askQuestion(formData) {
    const baseUrl = getApiBase();
    const url = baseUrl + '/ask';

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
    });

    if (!response.ok) {
        throw new Error('HTTP ' + response.status);
    }

    return await response.json();
}

function drawSignal() {
  // Статичная иллюстрация сигнала в учебном окне звонка.
  const svgNS = "http://www.w3.org/2000/svg";
  const lines = [];
  for (let strand = 0; strand < 15; strand++) {
    const points = [];
    for (let x = 0; x <= 328; x += 2) {
      const envelope = Math.exp(-Math.pow((x - 204) / 72, 2));
      const wave = Math.sin(x / 24 + strand * .14) * 25 +
        Math.sin(x / 51 - strand * .22) * 18;
      const y = 81 + (strand - 7) * 1.8 + envelope * wave;
      points.push((x === 0 ? "M" : "L") + x + " " + y.toFixed(1));
    }
    const path = document.createElementNS(svgNS, "path");
    path.setAttribute("d", points.join(" "));
    path.setAttribute("opacity", String(.30 + (strand % 5) * .12));
    lines.push(path);
  }
  document.getElementById("waves").replaceChildren(...lines);
}

(() => {
  const byId = id => document.getElementById(id);
  const znatokButton = document.querySelector('[data-office="znatok"]');
  const form = byId('ask-form');
  const result = byId('ask-result');
  const status = byId('ask-status');
  const settings = byId('api-settings');
  const urlField = byId('api-url-input');
  const dateFormat = new Intl.DateTimeFormat('ru-RU', {dateStyle: 'long', timeZone: 'UTC'});
  const stageCodes = new Map([
    ['рассмотрение', 'review'],
    ['проверка документов', 'document-review'],
  ]);
  let selectedCall;
  let requestVersion = 0;

  function selectOffice(name) {
    const isZnatok = name === 'znatok';
    byId('office-znatok').hidden = !isZnatok;
    byId('office-workplace').hidden = isZnatok;
    znatokButton.setAttribute('aria-pressed', String(isZnatok));
  }
  znatokButton.addEventListener('click', () => { location.hash = '#ask-form'; });
  function followHash(hash) {
    if (!hash) {
      selectOffice('znatok');
    } else if (hash === '#agent' || hash === '#office-workplace') {
      selectOffice('workplace');
      if (hash === '#office-workplace') byId('office-workplace').scrollIntoView();
    } else if (['#ask-form', '#office-znatok', '#api-settings'].includes(hash)) {
      selectOffice('znatok');
      if (hash === '#api-settings') settings.open = true;
      const target = hash === '#api-settings' ? settings : byId('office-znatok');
      target.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', () => followHash(location.hash));
  document.querySelectorAll('a[href="#agent"], a[href="#ask-form"], a[href="#api-settings"]').forEach(link => {
    link.addEventListener('click', () => followHash(link.hash));
  });
  followHash(location.hash);

  function renderCall(card, button) {
    selectedCall = card;
    for (const item of byId('call-queue').children) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    byId('call-title').textContent = card.title;
    byId('call-ref').textContent = card.id + ' · ' + card.time;
    byId('call-status').textContent = card.status;
    byId('call-product').textContent = card.product;
    byId('call-date').textContent = card.event_on ? dateFormat.format(new Date(card.event_on + 'T00:00:00Z')) : 'Требует уточнения';
    byId('call-materials').textContent = card.materials.join(', ') || 'Не указаны';
    byId('call-question').textContent = card.question;
    byId('call-detail').hidden = false;
  }

  async function loadQueue() {
    try {
      const response = await fetch('assets/contact-calls.json');
      if (!response.ok) throw new Error();
      const calls = await response.json();
      for (const card of calls) {
        const button = document.createElement('button');
        button.type = 'button';
        const meta = document.createElement('small');
        meta.textContent = card.id + ' · ' + card.time;
        const title = document.createElement('strong');
        title.textContent = card.title;
        button.append(meta, title);
        button.addEventListener('click', () => renderCall(card, button));
        byId('call-queue').append(button);
      }
      renderCall(calls[0], byId('call-queue').firstElementChild);
      byId('call-load').hidden = true;
    } catch {
      byId('call-load').textContent = 'Не удалось загрузить очередь. Обновите страницу.';
    }
  }
  drawSignal();
  loadQueue();

  function clearAnswer() {
    requestVersion++;
    result.hidden = true;
    status.textContent = '';
    byId('ask-btn').disabled = false;
    byId('ask-details').open = false;
  }
  byId('call-to-agent').addEventListener('click', () => {
    clearAnswer();
    byId('ask-question').value = selectedCall.question;
    byId('ask-role').value = 'cc';
    byId('ask-product').value = selectedCall.product;
    byId('ask-event-date').value = selectedCall.event_on;
    byId('ask-event-type').value = '';
    byId('ask-case-stage').value = '';
    selectOffice('znatok');
    byId('ask-question').focus();
  });

  const needsServer = () => !getApiBase() && location.hostname.endsWith('.github.io');
  urlField.value = getApiBase();
  if (needsServer()) {
    status.textContent = 'Для отправки вопроса подключите API Знатока.';
    settings.open = true;
  }
  byId('api-config').addEventListener('submit', event => {
    event.preventDefault();
    const value = urlField.value.trim().replace(/\/+$/, '');
    if (value) {
      let url;
      try { url = new URL(value); } catch {}
      if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
        byId('api-status').textContent = 'Укажите HTTP(S)-адрес сервера без параметров и данных входа.';
        return;
      }
    }
    localStorage.setItem('apiBaseUrl', value);
    urlField.value = value;
    clearAnswer();
    byId('api-status').textContent = value ? 'Адрес сохранён в этом браузере.' : 'Адрес сброшен.';
  });

  form.addEventListener('input', event => {
    if (event.target.form === form) clearAnswer();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (byId('ask-btn').disabled) return;
    clearAnswer();
    if (!byId('ask-question').value.trim()) {
      status.textContent = 'Введите вопрос.';
      byId('ask-question').focus();
      return;
    }
    if (needsServer()) {
      status.textContent = 'Подключите сервер Знатока, чтобы получить ответ.';
      settings.open = true;
      urlField.focus();
      return;
    }
    const version = requestVersion;
    byId('ask-btn').disabled = true;
    status.textContent = 'Знаток обрабатывает вопрос…';
    try {
      const stage = byId('ask-case-stage').value.trim();
      const data = await askQuestion({
        question: byId('ask-question').value,
        role: byId('ask-role').value,
        event_date: byId('ask-event-date').value || null,
        product: byId('ask-product').value || null,
        event_type: byId('ask-event-type').value || null,
        case_stage: stageCodes.get(stage.toLowerCase()) || stage || null,
      });
      if (version !== requestVersion) return;
      byId('ask-result-title').textContent = data.outcome_title || 'Ответ';
      byId('ask-answer').textContent = data.employee_text || 'Ответ не получен';
      byId('ask-citations').textContent = data.citations?.length
        ? 'Источники: ' + data.citations.join(' · ') : 'В этом ответе сервер не указал источники.';
      const context = byId('ask-context');
      context.replaceChildren();
      const notes = [
        ['Что учесть', data.missing_or_conflicting_facts?.join(' · ')],
        ['Следующий шаг', data.handoff_to],
        ['Формулировка', typeof data.llm_used === 'boolean'
          ? (data.llm_used ? 'С участием локальной модели' : 'По логике сервиса') : null]
      ];
      for (const [label, value] of notes) {
        if (!value) continue;
        const term = document.createElement('dt');
        const description = document.createElement('dd');
        term.textContent = label;
        description.textContent = value;
        context.append(term, description);
      }
      byId('ask-json').textContent = JSON.stringify(data, null, 2);
      result.hidden = false;
      status.textContent = 'Ответ получен.';
      result.scrollIntoView({block: 'nearest'});
    } catch (error) {
      if (version !== requestVersion) return;
      status.textContent = 'Не удалось получить ответ от сервера. Проверьте подключение и повторите запрос. ' + error.message;
      settings.open = true;
    } finally {
      if (version === requestVersion) byId('ask-btn').disabled = false;
    }
  });
})();
