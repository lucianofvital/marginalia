import { newPoem, notebookKey } from '../data.js';
import { esc, title } from '../ui.js';

export function bindWritingTools(root, { record, records, mutate, notify, form, change }) {
  const textarea = form.elements.content;
  const bank = root.querySelector('#fragment-bank');
  const draftList = root.querySelector('#draft-bank');
  const blocks = root.querySelector('#capture-blocks');
  const input = root.querySelector('#fragment-input');
  const captured = records.filter(item => !item.deletedAt && !item.demo && item.status === 'fragment' && item.id !== record.id);
  const orderKey = notebookKey('marginalia-fragments-order');
  let order;
  try { order = JSON.parse(localStorage.getItem(orderKey) || '[]'); } catch { order = []; }
  if (Array.isArray(order)) {
    const ranks = new Map(order.map((id, index) => [id, index]));
    captured.sort((a, b) => (ranks.get(a.id) ?? -1) - (ranks.get(b.id) ?? -1));
  }
  function insert(text) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    const addition = (before && !before.endsWith('\n') ? '\n\n' : '') + text + (after && !after.startsWith('\n') ? '\n\n' : '');
    textarea.setRangeText(addition, start, end, 'end');
    change();
    textarea.focus();
  }
  function draw() {
    const query = filter.value.trim().toLocaleLowerCase('pt-BR');
    bank.innerHTML = captured.map((item, index) => {
      if (!`${item.content} ${item.tags.join(' ')}`.toLocaleLowerCase('pt-BR').includes(query)) return '';
      return `<article class="fragment-note"><p>${esc(item.content)}</p><button type="button" class="secondary" data-fragment="${index}">Inserir no poema</button>
      <div class="actions"><a class="secondary" href="#criar/${encodeURIComponent(item.id)}">Editar fragmento</a>
      <button type="button" class="secondary" data-reorder="${index}" data-move="-1" ${index === 0 ? 'disabled' : ''}>Subir</button>
      <button type="button" class="secondary" data-reorder="${index}" data-move="1" ${index === captured.length - 1 ? 'disabled' : ''}>Descer</button></div></article>`;
    }).join('')
      || '<p class="muted">Os versos guardados aparecem aqui.</p>';
    blocks.innerHTML = captured.slice(0, 5).reverse().map(item => `<p>${esc(item.content)}</p>`).join('');
  }
  const filter = root.querySelector('#fragment-search');
  filter.oninput = draw;
  draw();
  bank.onclick = event => {
    const button = event.target.closest('[data-fragment]');
    if (button) { insert(captured[Number(button.dataset.fragment)].content); return; }
    const move = event.target.closest('[data-reorder]');
    if (!move) return;
    const source = Number(move.dataset.reorder);
    const target = source + Number(move.dataset.move);
    [captured[source], captured[target]] = [captured[target], captured[source]];
    try { localStorage.setItem(orderKey, JSON.stringify(captured.map(item => item.id))); } catch {}
    draw();
    bank.querySelector(`[data-reorder="${target}"][data-move="${move.dataset.move}"]:not(:disabled)`)?.focus();
  };
  const drafts = records.filter(item => item.id !== record.id && !item.deletedAt && !item.demo && ['draft', 'developing'].includes(item.status) && item.content.trim());
  draftList.innerHTML = drafts.map((item, index) => `<details><summary>${title(item)}</summary><p class="source-draft">${esc(item.content)}</p><button type="button" class="secondary" data-draft="${index}">Inserir trecho selecionado</button></details>`).join('')
    || '<p class="muted">Os outros rascunhos do acervo aparecem aqui.</p>';
  draftList.onmousedown = event => { if (event.target.closest('[data-draft]')) event.preventDefault(); };
  draftList.onclick = event => {
    const button = event.target.closest('[data-draft]');
    if (!button) return;
    const selection = window.getSelection();
    const source = button.previousElementSibling;
    const text = selection && source.contains(selection.anchorNode) && source.contains(selection.focusNode) ? selection.toString() : '';
    insert(text.trim() ? text : drafts[Number(button.dataset.draft)].content);
  };
  const capture = root.querySelector('#capture-fragment');
  capture.onsubmit = async event => {
    event.preventDefault();
    const text = input.value;
    if (!text.trim()) return;
    const button = capture.querySelector('button');
    button.disabled = true;
    try {
      const fragment = newPoem({ title: text.trim().split('\n')[0].slice(0, 70), content: text, excerpt: text.slice(0, 180), status: 'fragment' });
      const saved = await mutate(fragment, fragment, 'Fragmento guardado.');
      if (saved) {
        captured.unshift(saved);
        if (input.value === text) input.value = '';
        draw();
      }
    } finally { button.disabled = false; }
  };
  const rhymeForm = root.querySelector('#rhyme-form');
  const output = root.querySelector('#rhyme-output');
  const query = rhymeForm.elements.word;
  root.querySelector('#rhyme-panel').ontoggle = event => {
    if (event.target.open && !query.value) query.value = textarea.value.slice(0, textarea.selectionEnd).trim().match(/[\p{L}\p{M}]+$/u)?.[0] || '';
  };
  rhymeForm.onsubmit = async event => {
    event.preventDefault();
    const button = rhymeForm.querySelector('button');
    button.disabled = true;
    output.textContent = 'Buscando rimas…';
    try {
      const { findRhymes } = await import('../rhymes.js');
      const { exact, near, found } = await findRhymes(query.value);
      output.replaceChildren();
      if (!found) { output.textContent = 'Essa pronúncia ainda não está na base. Experimente outra grafia ou uma palavra próxima.'; return; }
      for (const [label, words] of [['Perfeitas', exact], ['Imperfeitas', near]]) {
        const section = document.createElement('section');
        const heading = document.createElement('h3');
        heading.textContent = label;
        section.append(heading);
        const list = document.createElement('div');
        list.className = 'rhyme-list';
        if (!words.length) list.textContent = 'Nenhuma sugestão.';
        for (const word of words) {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'secondary';
          chip.textContent = word;
          chip.onclick = () => {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const spacer = start === end && start && !/\s/.test(textarea.value[start - 1]) ? ' ' : '';
            textarea.setRangeText(spacer + word, start, end, 'end');
            change();
            textarea.focus();
          };
          list.append(chip);
        }
        section.append(list);
        output.append(section);
      }
    } catch { output.textContent = 'Não foi possível carregar as rimas.'; }
    finally { button.disabled = false; }
  };
}
