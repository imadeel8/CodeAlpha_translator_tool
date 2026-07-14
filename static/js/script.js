// Same-origin now that the frontend is served by Django itself (MVT structure)
const API_URL = '/api/translate/';

const inputText = document.getElementById('inputText');
const outputText = document.getElementById('outputText');
const sourceLang = document.getElementById('sourceLang');
const targetLang = document.getElementById('targetLang');
const translateBtn = document.getElementById('translateBtn');
const statusMsg = document.getElementById('statusMsg');
const copyBtn = document.getElementById('copyBtn');
const swapBtn = document.getElementById('swapBtn');
const speakInputBtn = document.getElementById('speakInputBtn');
const speakOutputBtn = document.getElementById('speakOutputBtn');

const historyList = document.getElementById('historyList');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');

const HISTORY_KEY = 'translator_history';
const MAX_HISTORY = 10;

async function translateText() {
  const text = inputText.value.trim();
  const target = targetLang.value;
  const source = sourceLang.value;

  if (!text) {
    statusMsg.textContent = 'Please enter some text to translate.';
    return;
  }

  translateBtn.disabled = true;
  translateBtn.textContent = 'Translating...';
  statusMsg.textContent = '';

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: text,
        source_lang: source,
        target_lang: target,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Translation failed.');
    }

    outputText.value = data.translated_text;

    saveToHistory({
      source_text: text,
      translated_text: data.translated_text,
      source_lang: data.detected_source_lang || source,
      target_lang: data.target_lang,
    });
  } catch (err) {
    statusMsg.textContent = err.message;
  } finally {
    translateBtn.disabled = false;
    translateBtn.textContent = 'Translate';
  }
}

// ---- History (stored client-side, last 10 only) ----
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function saveToHistory(entry) {
  const history = getHistory();
  history.unshift({ ...entry, timestamp: new Date().toISOString() });
  const trimmed = history.slice(0, MAX_HISTORY);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
  renderHistory(trimmed);
}

function renderHistory(items) {
  const history = items || getHistory();

  if (!history.length) {
    historyList.innerHTML = '<li class="history-empty">No translations yet.</li>';
    return;
  }

  historyList.innerHTML = history.map((item, index) => `
    <li class="history-item" data-index="${index}">
      <div class="history-langs">${item.source_lang || 'auto'} → ${item.target_lang} · ${new Date(item.timestamp).toLocaleString()}</div>
      <div class="history-source">${escapeHtml(item.source_text)}</div>
      <div class="history-translated">${escapeHtml(item.translated_text)}</div>
    </li>
  `).join('');

  // Clicking a history item loads it back into the input/output boxes
  historyList.querySelectorAll('.history-item').forEach(el => {
    el.addEventListener('click', () => {
      const item = history[Number(el.dataset.index)];
      inputText.value = item.source_text;
      outputText.value = item.translated_text;
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

clearHistoryBtn.addEventListener('click', () => {
  const confirmed = confirm('Clear all translation history? This cannot be undone.');
  if (!confirmed) return;
  localStorage.removeItem(HISTORY_KEY);
  renderHistory([]);
});

function copyOutput() {
  if (!outputText.value) return;
  navigator.clipboard.writeText(outputText.value).then(() => {
    statusMsg.style.color = '#16a34a';
    statusMsg.textContent = 'Copied to clipboard!';
    setTimeout(() => (statusMsg.textContent = ''), 1500);
  });
}

function speak(text, lang) {
  if (!text) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang || 'en';
  speechSynthesis.speak(utterance);
}

function swapLanguages() {
  if (sourceLang.value === '') return; // can't swap when source is Auto-Detect
  const temp = sourceLang.value;
  sourceLang.value = targetLang.value;
  targetLang.value = temp;

  const tempText = inputText.value;
  inputText.value = outputText.value;
  outputText.value = tempText;
}

translateBtn.addEventListener('click', translateText);
copyBtn.addEventListener('click', copyOutput);
swapBtn.addEventListener('click', swapLanguages);
speakInputBtn.addEventListener('click', () => speak(inputText.value, sourceLang.value));
speakOutputBtn.addEventListener('click', () => speak(outputText.value, targetLang.value));

// Allow Ctrl+Enter to translate
inputText.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 'Enter') translateText();
});

// ---- Init ----
renderHistory();
