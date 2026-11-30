import { bindVoice, voicePanel } from './voice.js';
import { bindPublication } from './publication.js';
import { newPoem, notebookKey, searchPoems } from '../data.js';
import { badge, card, date, demo, empty, esc, header, icon, options, title } from '../ui.js';
const filters = { query: '', group: '' };
export function home(root, { records }) {
  const active = searchPoems(records);
  const highlight = active.find(poem => poem.favorite) || active[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const fragments = active.filter(poem => poem.status === 'fragment');
  const drafts = active.filter(poem => !poem.archiveLocked && ['draft', 'developing'].includes(poem.status));
  let lastEdit;
  try { lastEdit = localStorage.getItem(notebookKey('marginalia-last-edit')); } catch {}
  const draft = drafts.find(poem => !poem.demo && poem.id === lastEdit) || drafts.find(poem => !poem.demo) || drafts[0];
  const favorites = active.filter(poem => poem.favorite);
  root.innerHTML = `
    <section class="welcome">${header('CADERNO DE POESIA', 'A palavra<br>vive aqui<span>.</span>')}
    <p>${greeting}. O que te atravessa hoje?</p></section>
    <form class="search home-search" id="home-search">
      <label for="home-query">${icon('search')}<span class="sr">Buscar no acervo</span></label>
      <input id="home-query" type="search" placeholder="Busque um título, verso ou sentimento" required>
      <button class="secondary" type="submit">Buscar</button>
    </form>
    <section class="home-resume" aria-labelledby="resume-heading">
      <h2 id="resume-heading">Continuar de onde parei</h2>
      ${draft ? `<div class="resume-poem"><div class="resume-content">
        <div class="reader-meta">${badge(draft)}${demo(draft)}</div>
        <h3>${title(draft)}</h3>
        <p>${esc(draft.content.trim() || 'O rascunho está em branco.')}</p>
        </div><a class="primary" href="#criar/${encodeURIComponent(draft.id)}">Continuar escrevendo</a></div>`
        : `<div class="resume-poem"><p class="muted">Seus rascunhos em andamento aparecem aqui.</p><a class="primary" href="#criar">Começar um poema</a></div>`}
    </section>
    <form class="quick" id="quick"><label for="quick-content">${icon('pen')}<span class="sr">Criação rápida</span></label><input id="quick-content" name="content" placeholder="Escreva um verso, uma ideia, um começo…" autocomplete="off"><button class="primary" type="submit">${icon('plus')} Criar</button></form>
    <div class="section-head"><h2>Do acervo</h2><a href="#acervo">Ver acervo</a></div>
    ${highlight ? `<a href="#ler/${encodeURIComponent(highlight.id)}" class="feature" data-poem="${esc(highlight.id)}">
      <div class="feature-paper"></div><img src="./assets/print.svg" class="print" alt="">
      <div class="feature-content"><div class="feature-label">${badge(highlight)}${demo(highlight)}</div>
      <h2>${title(highlight)}</h2><p>${esc(highlight.content.split('\n').filter(Boolean).slice(0, 2).join('\n'))}</p>
      <span class="feature-action">Ler poema ${icon('arrow')}</span></div>
    </a>` : empty('Seu primeiro poema pode começar com um verso.')}
    <div class="section-head"><h2>Fragmentos recentes</h2><a href="#acervo/fragmentos">Ver fragmentos</a></div>
    <div class="cards">${fragments.slice(0, 3).map(card).join('') || empty('Os fragmentos que você criar aparecem aqui.')}</div>
    ${favorites.length ? `<div class="section-head"><h2>Favoritos</h2><a href="#acervo/favoritos">Ver favoritos</a></div><div class="cards">${favorites.slice(0, 3).map(card).join('')}</div>` : ''}
  `;
  root.querySelector('#home-search').onsubmit = event => {
    event.preventDefault();
    const query = root.querySelector('#home-query').value.trim();
    if (!query) return;
    Object.assign(filters, { query, group: '' });
    location.hash = 'acervo';
  };
  const input = root.querySelector('#quick-content');
  input.value = sessionStorage.getItem(notebookKey('marginalia-quick')) || '';
  input.oninput = () => sessionStorage.setItem(notebookKey('marginalia-quick'), input.value);
  root.querySelector('#quick').onsubmit = event => {
    event.preventDefault();
    if (input.value) sessionStorage.setItem(notebookKey('marginalia-quick'), input.value);
    location.hash = 'criar';
  };
}
export function archive(root, { records, id, mutate, moveToTrash, notify }) {
  const trash = id === 'lixeira';
  const groupDefault = id === 'fragmentos' ? 'fragment' : id === 'favoritos' ? 'favorite' : trash ? 'trash' : filters.group;
  root.innerHTML = `${header('CATÁLOGO PESSOAL', 'Acervo<span>.</span>', '<details class="archive-more"><summary>Mais</summary><a class="back" href="#palco">Repertórios e Palco</a> · <a class="back" href="#palavras">Laboratório de rimas</a> · <a class="back" href="#colecoes">Coleções</a></details>')}
    <div class="archive-tools">
      <label class="search">${icon('search')}<span class="sr">Buscar poemas</span><input type="search" id="query" placeholder="Buscar título, verso ou palavra" value="${esc(filters.query)}"></label>
      <label class="archive-filter"><span class="sr">Filtrar acervo</span><select id="group">${options({ '': 'Todos os poemas', favorite: 'Favoritos', finished: 'Finalizados', working: 'Em construção', fragment: 'Fragmentos', review: 'A classificar', trash: 'Lixeira' }, groupDefault)}</select></label>
    </div>
    <p id="count" class="muted" aria-live="polite"></p>
    <div class="actions archive-batch">
      <button class="secondary" type="button" id="batch-mode" aria-pressed="false">Selecionar poemas</button>
      <button class="secondary" type="button" id="batch-apply" hidden></button>
      <span id="batch-count" role="status" hidden></span>
    </div><div id="results"></div>`;
  const results = root.querySelector('#results');
  const mode = root.querySelector('#batch-mode');
  const apply = root.querySelector('#batch-apply');
  const count = root.querySelector('#batch-count');
  const checked = new Set();
  let selecting = false;
  let waiting = false;
  function updateSelection(inTrash) {
    mode.setAttribute('aria-pressed', String(selecting));
    mode.textContent = selecting ? 'Cancelar seleção' : 'Selecionar poemas';
    mode.disabled = waiting || !selecting && !results.querySelector('[data-poem]');
    apply.hidden = count.hidden = !selecting;
    apply.disabled = waiting || checked.size === 0;
    apply.textContent = inTrash ? 'Restaurar selecionados' : 'Mover selecionados para a lixeira';
    count.textContent = checked.size === 1 ? '1 selecionado' : `${checked.size} selecionados`;
  }
  function render() {
    const group = root.querySelector('#group').value;
    const inTrash = group === 'trash';
    const found = searchPoems(records, { query: filters.query, trash: inTrash, favorite: group === 'favorite' }).filter(poem => {
      if (group === 'finished') return poem.status === 'finished';
      if (group === 'fragment') return poem.status === 'fragment';
      if (group === 'review') return poem.status !== 'finished' && poem.category === 'A classificar';
      if (group === 'working') return ['draft', 'developing'].includes(poem.status) && poem.category !== 'A classificar';
      return true;
    });
    root.querySelector('#count').textContent = `${found.length} ${found.length === 1 ? 'poema' : 'poemas'}`;
    results.className = inTrash ? 'editorial-list' : 'cards';
    results.innerHTML = found.map(poem => !inTrash ? card(poem) : `
      <article class="list-row" data-poem="${esc(poem.id)}">
      <div><strong>${title(poem)}</strong>
      <small>${date(poem.updatedAt)} · ${esc(poem.category || 'Sem categoria')}</small></div>
      ${demo(poem)}${badge(poem)}
      <button class="secondary" data-restore="${esc(poem.id)}">Restaurar</button>
      </article>`).join('') || empty('Nenhum poema encontrado.');
    if (selecting) {
      const visible = new Set(found.map(poem => poem.id));
      for (const id of checked) if (!visible.has(id)) checked.delete(id);
      results.querySelectorAll('[data-poem]').forEach((card, index) => {
        const poem = found[index];
        const label = document.createElement('label');
        label.className = 'archive-select';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = checked.has(poem.id);
        box.disabled = waiting;
        box.setAttribute('aria-label', 'Selecionar ' + (poem.title || 'poema sem título'));
        box.onchange = () => {
          if (box.checked) checked.add(poem.id);
          else checked.delete(poem.id);
          updateSelection(inTrash);
        };
        label.append(box, ' Selecionar');
        card.prepend(label);
      });
    }
    updateSelection(inTrash);
  }
  mode.onclick = () => { selecting = !selecting; checked.clear(); render(); };
  apply.onclick = async () => {
    const group = root.querySelector('#group');
    const inTrash = group.value === 'trash';
    const selected = [...checked];
    if (!inTrash && !confirm('Mover os poemas selecionados para a lixeira? Você pode restaurá-los. Publicações podem ser retiradas pela página de leitura antes de mover o original.')) return;
    waiting = true;
    group.disabled = true;
    render();
    try {
      const saved = await moveToTrash(selected, !inTrash);
      checked.clear();
      selecting = false;
      notify(saved ? (inTrash ? `${saved} de volta ao acervo.` : `${saved} na lixeira.`) : 'Os poemas selecionados já estavam atualizados.');
    } catch { notify('Não foi possível atualizar os poemas selecionados.'); }
    finally {
      waiting = false;
      if (results.isConnected) {
        group.disabled = false;
        render();
        (mode.disabled ? root.querySelector('#query') : mode).focus();
      }
    }
  };
  root.querySelector('#query').addEventListener('input', event => { filters.query = event.target.value; render(); });
  root.querySelector('#group').addEventListener('change', event => {
    checked.clear();
    filters.group = event.target.value;
    if (id) history.replaceState(null, '', '#acervo');
    render();
  });
  results.addEventListener('click', async event => {
    const button = event.target.closest('[data-restore]');
    if (!button || waiting) return;
    const poem = records.find(item => item.id === button.dataset.restore);
    const saved = await mutate(poem, { deletedAt: null }, 'Poema restaurado.');
    if (saved) { Object.assign(poem, saved); render(); root.querySelector('#query').focus(); }
  });
  render();
}
export function reader(root, { poem, mutate, notify }) {
  if (!poem || poem.deletedAt) { root.innerHTML = empty('Poema indisponível.'); return; }
  root.innerHTML = `<a class="back" href="#acervo">Acervo</a>
    <article class="reader" data-poem="${esc(poem.id)}">
      <div class="reader-meta">${badge(poem)}${demo(poem)}<time datetime="${esc(poem.createdAt)}">${date(poem.createdAt)}</time>
      <button class="icon-button star" data-star="${esc(poem.id)}" aria-label="Favoritar poema" aria-pressed="${poem.favorite}">${icon('star')}</button></div>
      <h1>${title(poem)}</h1><div class="poetry"></div>
      <div class="tags">${poem.tags.map(tag => `<span>#${esc(tag)}</span>`).join('')}</div>
      <div class="actions">${poem.archiveLocked || poem.status === 'finished' ? '<button class="primary" id="copy-poem">Criar nova versão</button>' : `<a class="primary" href="#criar/${encodeURIComponent(poem.id)}">Editar</a>`}
      <a class="secondary" href="#ensaio/${encodeURIComponent(poem.id)}">Ensaiar</a><a class="secondary" href="#design/${encodeURIComponent(poem.id)}">Criar peça</a></div>
      <details class="reader-more"><summary>Mais opções</summary><div class="actions"><a class="secondary" href="#palco/${encodeURIComponent(poem.id)}">Ler no Palco</a><a class="secondary" href="#expressao/${encodeURIComponent(poem.id)}">Expressão</a>
      <button id="export-poem" class="secondary">Baixar TXT</button><button id="delete-poem" class="text-button">Mover para lixeira</button></div></details>
    ${!poem.demo && poem.status === 'finished' ? `<details id="publication"><summary>Página pública</summary>
      <details class="settings-block"><summary>Ver prévia do poema</summary>
      <h2 data-public-title></h2><div class="poetry" data-public-content></div></details>
      <p role="status"></p><div class="actions">
      <button class="primary" data-publish hidden>Publicar poema</button>
      <button class="secondary" data-unpublish hidden>Retirar publicação</button>
      <a class="back" data-public-link hidden>Ver poema publicado</a>
      <a class="back" href="./publico.html">Abrir página pública</a></div></details>` : ''}
    ${voicePanel('Áudio e recitação')}
    </article>`;
  const cleanupVoice = bindVoice(root, poem);
  bindPublication(root, poem, notify);
  root.querySelector('.poetry').textContent = poem.content;
  const copy = root.querySelector('#copy-poem');
  if (copy) copy.onclick = async () => {
    copy.disabled = true;
    const draft = newPoem({ title: poem.title, content: poem.content, excerpt: poem.excerpt, tags: [...poem.tags] });
    if (await mutate(draft, draft, 'Nova versão criada.')) location.hash = 'criar/' + draft.id;
    else copy.disabled = false;
  };
  root.querySelector('#export-poem').onclick = async () => {
    const { download } = await import('../ui.js');
    download(`${poem.title.trim().replace(/[\\/:*?"<>|]/g, '-') || 'poema'}.txt`, poem.content, 'text/plain;charset=utf-8');
  };
  root.querySelector('#delete-poem').onclick = async () => {
    const publication = !poem.demo && poem.status === 'finished'
      ? ' Caso exista uma versão pública, retire-a na seção Página pública se quiser ocultá-la.'
      : '';
    if (confirm('Mover este poema para a lixeira? Você poderá restaurá-lo pelo acervo.' + publication)) {
      if (await mutate(poem, { deletedAt: new Date().toISOString() }, 'Poema movido para a lixeira.')) location.hash = 'acervo/lixeira';
    }
  };
  mutate(poem, { lastOpenedAt: new Date().toISOString() }).catch(() => notify('Não foi possível registrar a leitura.'));
  return cleanupVoice;
}
