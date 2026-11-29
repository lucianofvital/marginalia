import { notebookKey } from '../data.js';
import { header } from '../ui.js';
import { searchRhymeGroups } from '../rhymes.js';

function readList(key, valid) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(value) ? value.filter(valid) : [];
  } catch { return []; }
}

export function wordLab(root) {
  root.innerHTML = `${header('', 'Laboratório de rimas<span>.</span>')}
    <form class="rhyme-search" id="word-lab">
      <label class="sr" for="lab-word">Palavra</label>
      <input id="lab-word" name="word" placeholder="Digite uma palavra" required maxlength="80" autocomplete="off">
      <button class="primary">Buscar rimas</button>
    </form>
    <p id="word-status" role="status"></p><div id="word-results"></div>
    <details class="settings-block"><summary>Buscas recentes</summary><ul id="word-history" class="word-list"></ul><button id="clear-word-history" class="text-button" type="button" hidden>Limpar buscas</button></details>
    <details class="settings-block"><summary>Meu banco de palavras</summary><form id="personal-words" class="repertoire-form"><label>Palavra ou expressão<input name="word" required maxlength="80"></label><button class="secondary">Guardar</button></form><ul id="saved-words" class="word-list"></ul></details>`;
  const key = notebookKey('palavras');
  const historyKey = notebookKey('buscas-palavras');
  let saved = readList(key, word => typeof word === 'string');
  let recent = [...new Set(readList(historyKey, item => typeof item?.word === 'string').map(item => item.word))].slice(0, 8);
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
  function search(word) {
    form.elements.word.value = word;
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
  function drawHistory() {
    history.replaceChildren();
    clear.hidden = !recent.length;
    for (const word of recent) {
      const row = document.createElement('li');
      row.append(button(word, () => search(word)));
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
  form.onsubmit = async event => {
    event.preventDefault();
    const word = form.elements.word.value.trim().toLocaleLowerCase('pt-BR').normalize('NFC');
    const submit = form.querySelector('button');
    if (submit.disabled || !word) return;
    submit.disabled = true;
    status.textContent = 'Buscando…';
    results.replaceChildren();
    relatedButtons.clear();
    try {
      const groups = await searchRhymeGroups(word);
      const next = [word, ...recent.filter(item => item !== word)].slice(0, 8);
      if (write(historyKey, next.map(word => ({ word })))) { recent = next; drawHistory(); }
      status.textContent = groups.length ? '' : 'Nenhuma rima encontrada. Experimente outra palavra.';
      for (const [label, words] of groups) {
        const section = document.createElement('section');
        section.className = 'settings-block';
        const heading = document.createElement('h2');
        heading.textContent = label;
        const list = document.createElement('ul');
        list.className = 'word-list';
        for (const word of words) {
          const row = document.createElement('li');
          const save = button('', () => saveWord(word), 'text-button');
          save.setAttribute('aria-label', 'Guardar ' + word + ' no banco de palavras');
          relatedButtons.set(word, [...(relatedButtons.get(word) || []), save]);
          row.append(button(word, () => search(word)), save);
          list.append(row);
        }
        section.append(heading, list);
        results.append(section);
      }
      drawSaved();
    } catch { status.textContent = 'Não foi possível carregar o vocabulário.'; }
    finally { submit.disabled = false; }
  };
  drawSaved();
  drawHistory();
}
