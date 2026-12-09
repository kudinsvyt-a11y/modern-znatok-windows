// The archive's local launch instructions serve the frontend on 8080 and the agent on 8001.
const localArchiveApi = location.protocol === 'http:' && location.port === '8080'
    && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
    ? location.origin.replace(/:8080$/, ':8001') : '';
const getApiBase = () => localStorage.getItem('apiBaseUrl') || localArchiveApi;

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

(() => {
  const byId = id => document.getElementById(id);
  const form = byId('ask-form');
  const result = byId('ask-result');
  const status = byId('ask-status');
  const settings = byId('api-settings');
  const urlField = byId('api-url-input');
  const stageCodes = new Map([
    ['рассмотрение', 'review'],
    ['проверка документов', 'document-review'],
  ]);
  let requestVersion = 0;

  function openApiSettings() {
    settings.open = true;
  }
  window.addEventListener('hashchange', () => {
    if (location.hash === '#api-settings') openApiSettings();
  });
  document.querySelectorAll('a[href="#api-settings"]').forEach(link => {
    link.addEventListener('click', openApiSettings);
  });
  if (location.hash === '#api-settings') openApiSettings();

  function clearAnswer() {
    requestVersion++;
    result.hidden = true;
    status.textContent = '';
    byId('ask-btn').disabled = false;
    byId('ask-details').open = false;
  }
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
    urlField.value = getApiBase();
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
