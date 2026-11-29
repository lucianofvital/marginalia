import { notebookKey } from '../data.js';
import { header } from '../ui.js';
import { findRhymes, findEndings } from '../rhymes.js';

export function wordLab(root) {
  root.innerHTML = `${header('', 'Laboratório de palavras<span>.</span>')}
    <form class="repertoire-form" id="word-lab">
      <label>Buscar por<select name="mode"><option value="sound">Som da palavra</option><option value="spelling">Terminação escrita</option></select></label>
      <label>Palavra ou terminação<input name="word" required maxlength="80" autocomplete="off"></label>
      <button class="primary">Buscar</button>
    </form>
    <div id="word-results" role="status"></div>
    <details class="settings-block"><summary>Meu banco de palavras</summary><form id="personal-words" class="repertoire-form"><label>Palavra ou expressão<input name="word" required maxlength="80"></label><button class="secondary">Guardar</button></form><ul id="saved-words"></ul></details>`;
  const key = notebookKey('palavras');
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch {}
  const list = root.querySelector('#saved-words');
  const status = root.querySelector('#word-results');
  const form = root.querySelector('#word-lab');
  const personal = root.querySelector('#personal-words');
  function update(words) {
    try { localStorage.setItem(key, JSON.stringify(words)); }
    catch { status.textContent = 'Não foi possível guardar a mudança neste navegador.'; return; }
    saved = words;
    draw();
  }
  function draw() {
    list.replaceChildren();
    for (const word of saved) {
      const row = document.createElement('li');
      row.className = 'actions';
      const search = document.createElement('button');
      search.type = 'button';
      search.className = 'text-button';
      search.textContent = word;
      search.onclick = () => { form.elements.word.value = word; form.requestSubmit(); };
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary';
      remove.textContent = 'Remover';
      remove.setAttribute('aria-label', 'Remover ' + word);
      remove.onclick = () => update(saved.filter(item => item !== word));
      row.append(search, remove);
      list.append(row);
    }
  }
  personal.onsubmit = event => {
    event.preventDefault();
    const word = personal.elements.word.value.trim().normalize('NFC');
    if (word && !saved.includes(word)) update([...saved, word]);
    if (saved.includes(word)) personal.reset();
  };
  form.onsubmit = async event => {
    event.preventDefault();
    const word = form.elements.word.value.trim();
    const spelling = form.elements.mode.value === 'spelling';
    const button = form.querySelector('button');
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Buscando…';
    try {
      const result = spelling ? null : await findRhymes(word);
      const groups = spelling ? [['Mesmas letras no final', await findEndings(word)]]
        : [['Rimas perfeitas', result.exact], ['Rimas aproximadas', result.near]];
      status.replaceChildren();
      if (!spelling && !result.found) { status.textContent = 'Essa pronúncia ainda não está no vocabulário.'; return; }
      for (const [label, words] of groups) {
        const section = document.createElement('section');
        section.className = 'settings-block';
        const heading = document.createElement('h2');
        heading.textContent = label;
        const output = document.createElement('p');
        output.textContent = words.join(' · ') || 'Nenhuma sugestão.';
        section.append(heading, output);
        status.append(section);
      }
    } catch { status.textContent = 'Não foi possível carregar o vocabulário.'; }
    finally { button.disabled = false; }
  };
  draw();
}
