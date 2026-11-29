import { newPoem, normalize, notebookKey } from '../data.js';
import { esc, title } from '../ui.js';

const rhymeGroups = [
  'ação atenção canção coração criação direção emoção expressão inspiração invenção mão missão paixão perdão pulsação refrão solidão verão visão',
  'amor calor clamor cor dor flor furor labor rancor sabor suor temor valor',
  'abrigo amigo castigo comigo consigo inimigo perigo',
  'brisa camisa divisa improvisa precisa pesquisa',
  'beleza certeza correnteza delicadeza destreza firmeza grandeza leveza natureza pobreza riqueza tristeza',
  'abrir assistir construir decidir descobrir existir insistir partir repartir resistir sentir sorrir',
  'arquitetura aventura cultura doçura escultura escritura figura fissura leitura loucura ruptura',
  'cidade comunidade dignidade identidade idade liberdade metade novidade realidade saudade verdade vontade',
  'afeto concreto decreto direto discreto inquieto projeto secreto',
  'agora demora embora fora hora melhora senhora',
  'arte aparte cartaz contrate encarte parte reparte descarte',
  'caminho carinho espinho ninho passarinho sozinho vizinho',
  'chão contramão grão irmão multidão pão quinhão razão união',
  'caneta cometa gaveta letra meta poeta planeta promessa violeta',
  'aventura costura cura escura mistura procura',
  'corrente diferente frente gente nascente presente semente urgente',
  'calma palma alma',
  'breve escreve leve neve',
  'olhar amar andar cantar cuidar falar lutar mudar respirar sonhar tocar',
  'abrace disfarce face impasse passe',
  'verso averso disperso imerso inverso universo',
  'zine define imagine ilumine'
].map(group => group.split(' '));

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
    bank.innerHTML = captured.map((item, index) => `<article class="fragment-note"><p>${esc(item.content)}</p><button type="button" class="secondary" data-fragment="${index}">Inserir no poema</button>
      <div class="actions"><a class="secondary" href="#criar/${encodeURIComponent(item.id)}">Editar fragmento</a>
      <button type="button" class="secondary" data-reorder="${index}" data-move="-1" ${index === 0 ? 'disabled' : ''}>Subir</button>
      <button type="button" class="secondary" data-reorder="${index}" data-move="1" ${index === captured.length - 1 ? 'disabled' : ''}>Descer</button></div></article>`).join('')
      || '<p class="muted">Os versos guardados aparecem aqui.</p>';
    blocks.innerHTML = captured.slice(0, 5).reverse().map(item => `<p>${esc(item.content)}</p>`).join('');
  }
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
  root.querySelector('#rhyme-form').onsubmit = event => {
    event.preventDefault();
    const word = event.currentTarget.elements.word.value.trim().toLocaleLowerCase('pt-BR');
    const known = rhymeGroups.filter(group => group.includes(word)).flat();
    const tail = normalize(word).slice(-3);
    const guesses = [...new Set(known.length ? known : rhymeGroups.flat().filter(option => normalize(option).endsWith(tail)))].filter(option => option !== word);
    root.querySelector('#rhyme-output').textContent = guesses.length ? guesses.slice(0, 18).join(' · ') : 'Nenhuma rima encontrada no vocabulário do app.';
  };
}
