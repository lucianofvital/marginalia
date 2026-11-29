import { notebookKey } from '../data.js';
import { header } from '../ui.js';
import { findRhymes, findEndings } from '../rhymes.js';

function readList(key, valid) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter(valid) : [];
  } catch { return []; }
}

export function wordLab(root) {
  root.innerHTML = `${header('', 'Laboratório de palavras<span>.</span>')}
    <form class="repertoire-form" id="word-lab">
      <label>Buscar por<select name="mode"><option value="sound">Som da palavra</option><option value="spelling">Terminação escrita</option><option value="vowels">Vogais parecidas</option></select></label>
      <label>Palavra ou terminação<input name="word" required maxlength="80" autocomplete="off"></label>
      <label id="word-rhythm">Ritmo da rima<select name="rhythm"><option value="all">Qualquer ritmo</option><option value="same">Mesmo número de sons de vogal</option><option value="extended">Dois ou mais sons de vogal</option></select></label>
      <button class="primary">Buscar</button>
    </form>
    <p id="word-status" role="status"></p><div id="word-results"></div>
    <details class="settings-block"><summary>Buscas recentes</summary><ul id="word-history" class="word-list"></ul><button id="clear-word-history" class="text-button" type="button" hidden>Limpar buscas</button></details>
    <details class="settings-block"><summary>Meu banco de palavras</summary><form id="personal-words" class="repertoire-form"><label>Palavra ou expressão<input name="word" required maxlength="80"></label><button class="secondary">Guardar</button></form><ul id="saved-words" class="word-list"></ul></details>`;
  const key = notebookKey('palavras');
  const historyKey = notebookKey('buscas-palavras');
  let saved = readList(key, word => typeof word === 'string');
  let recent = readList(historyKey, item => typeof item?.word === 'string' && ['sound', 'spelling', 'vowels'].includes(item.mode));
  const list = root.querySelector('#saved-words');
  const history = root.querySelector('#word-history');
  const clear = root.querySelector('#clear-word-history');
  const status = root.querySelector('#word-status');
  const results = root.querySelector('#word-results');
  const form = root.querySelector('#word-lab');
  const personal = root.querySelector('#personal-words');
  const relatedButtons = new Map();

  function write(key, items) {
    try { localStorage.setItem(key, JSON.stringify(items)); return true; }
    catch { status.textContent = 'Não foi possível guardar a mudança neste navegador.'; return false; }
  }
  function button(label, action, style = 'secondary') {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = style;
    control.textContent = label;
    control.onclick = action;
    return control;
  }
  function search(word, mode = 'sound', rhythm = 'all') {
    form.elements.word.value = word;
    form.elements.mode.value = mode;
    form.elements.rhythm.value = rhythm;
    form.elements.mode.onchange();
    form.elements.word.focus();
    form.requestSubmit();
  }
  function drawSaved() {
    list.replaceChildren();
    for (const word of saved) {
      const row = document.createElement('li');
      const remove = button('Remover', () => {
        const next = saved.filter(item => item !== word);
        if (!write(key, next)) return;
        saved = next;
        drawSaved();
        list.querySelector('button')?.focus();
      }, 'text-button');
      remove.setAttribute('aria-label', 'Remover ' + word);
      row.append(button(word, () => search(word)), remove);
      list.append(row);
    }
    for (const [word, controls] of relatedButtons) {
      for (const control of controls) {
        control.setAttribute('aria-pressed', String(saved.includes(word)));
        control.textContent = saved.includes(word) ? 'Guardada' : 'Guardar';
      }
    }
  }
  function saveWord(word) {
    if (!word || saved.includes(word)) return;
    if (!write(key, [...saved, word])) return;
    saved = [...saved, word];
    drawSaved();
    status.textContent = word + ' foi guardada no seu banco.';
  }
  const modeLabels = { sound: 'Som', spelling: 'Letras finais', vowels: 'Vogais' };
  function drawHistory() {
    history.replaceChildren();
    clear.hidden = !recent.length;
    for (const { word, mode, rhythm } of recent) {
      const row = document.createElement('li');
      row.append(button(word + ' · ' + modeLabels[mode], () => search(word, mode, rhythm)));
      history.append(row);
    }
  }
  clear.onclick = () => {
    if (!write(historyKey, [])) return;
    recent = [];
    drawHistory();
    form.elements.word.focus();
  };
  personal.onsubmit = event => {
    event.preventDefault();
    const word = personal.elements.word.value.trim().toLocaleLowerCase('pt-BR').normalize('NFC');
    saveWord(word);
    if (saved.includes(word)) personal.reset();
  };
  form.elements.mode.onchange = () => {
    root.querySelector('#word-rhythm').hidden = form.elements.mode.value === 'spelling';
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const word = form.elements.word.value.trim().toLocaleLowerCase('pt-BR').normalize('NFC');
    const mode = form.elements.mode.value;
    const rhythm = mode === 'spelling' ? 'all' : form.elements.rhythm.value;
    const submit = form.querySelector('button');
    if (submit.disabled || !word) return;
    submit.disabled = true;
    status.textContent = 'Buscando…';
    results.replaceChildren();
    relatedButtons.clear();
    try {
      const result = mode === 'spelling' ? null : await findRhymes(word, { rhythm, includeAssonance: mode === 'vowels' });
      const groups = mode === 'spelling' ? [['Mesmas letras no final', await findEndings(word)]]
        : mode === 'vowels' ? [['Vogais parecidas', result.assonance]]
        : [['Rimas perfeitas', result.exact], ['Rimas aproximadas', result.near]];
      const next = [{ word, mode, rhythm }, ...recent.filter(item => item.word !== word || item.mode !== mode || (item.rhythm || 'all') !== rhythm)].slice(0, 8);
      if (write(historyKey, next)) { recent = next; drawHistory(); }
      if (result && !result.found) { status.textContent = 'Essa pronúncia ainda não está no vocabulário.'; return; }
      const count = groups.reduce((total, [, words]) => total + words.length, 0);
      status.textContent = count ? `${count} sugestões exibidas.` : 'Nenhuma sugestão para esta busca.';
      for (const [label, words] of groups) {
        const section = document.createElement('section');
        section.className = 'settings-block';
        const heading = document.createElement('h2');
        heading.textContent = label;
        const list = document.createElement('ul');
        list.className = 'word-list';
        if (!words.length) list.hidden = true;
        for (const word of words) {
          const row = document.createElement('li');
          const save = button('', () => saveWord(word), 'text-button');
          save.setAttribute('aria-label', 'Guardar ' + word + ' no banco de palavras');
          relatedButtons.set(word, [...(relatedButtons.get(word) || []), save]);
          row.append(button(word, () => search(word, mode === 'spelling' ? 'sound' : mode, rhythm)), save);
          list.append(row);
        }
        section.append(heading);
        if (mode === 'vowels') {
          const hint = document.createElement('p');
          hint.className = 'muted';
          hint.textContent = 'A partir da vogal mais forte, a sequência de vogais se parece, mesmo quando as consoantes mudam.';
          section.append(hint);
        }
        section.append(list);
        if (!words.length) {
          const empty = document.createElement('p');
          empty.textContent = 'Nenhuma sugestão.';
          section.append(empty);
        }
        results.append(section);
      }
      drawSaved();
    } catch { status.textContent = 'Não foi possível carregar o vocabulário.'; }
    finally { submit.disabled = false; }
  };
  drawSaved();
  drawHistory();
}
