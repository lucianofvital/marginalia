import { newPoem, searchPoems, statuses } from '../data.js';
import { badge, card, date, demo, empty, esc, header, icon, options, title } from '../ui.js';
const filters = { query: '', category: '', status: '', sort: 'updatedAt', trash: false, favorite: false, layout: 'grid' };
export function home(root, { records }) {
  const active = searchPoems(records);
  const highlight = active.find(poem => poem.favorite) || active[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const fragments = active.filter(poem => poem.status === 'fragment');
  const draft = active.find(poem => poem.status === 'draft' || poem.status === 'developing');
  const favorites = active.filter(poem => poem.favorite);
  const memory = [...active].filter(poem => poem !== highlight).sort((a, b) => (a.lastOpenedAt || a.createdAt).localeCompare(b.lastOpenedAt || b.createdAt))[0];
  root.innerHTML = `
    <section class="welcome">${header('CADERNO DE CHICO PRETO', 'A palavra<br>vive aqui<span>.</span>')}
    <p>${greeting}, Chico. O que te atravessa hoje?</p></section>
    <form class="quick" id="quick"><label for="quick-content">${icon('pen')}<span class="sr">Criação rápida</span></label><input id="quick-content" name="content" placeholder="Escreva um verso, uma ideia, um começo…" autocomplete="off"><button class="primary" type="submit">${icon('plus')} Criar</button></form>
    <div class="section-head"><h2>Em destaque</h2><a href="#acervo">Ver acervo</a></div>
    ${highlight ? `<a href="#ler/${encodeURIComponent(highlight.id)}" class="feature" data-poem="${esc(highlight.id)}">
      <div class="feature-paper"></div><img src="./assets/print.svg" class="print" alt="">
      <div class="feature-content"><div class="feature-label">${badge(highlight)}${demo(highlight)}</div>
      <h2>${title(highlight)}</h2><p>${esc(highlight.content.split('\n').filter(Boolean).slice(0, 2).join('\n'))}</p>
      <span class="feature-action">Ler poema ${icon('arrow')}</span></div>
    </a>` : empty('Seu primeiro poema pode começar com um verso.')}
    <div class="section-head"><h2>Fragmentos recentes</h2><a href="#acervo/fragmentos">Ver fragmentos</a></div>
    <div class="cards">${fragments.slice(0, 3).map(card).join('') || empty('Os fragmentos que você criar aparecem aqui.')}</div>
    <div class="home-links">
      ${draft ? `<a href="#criar/${encodeURIComponent(draft.id)}"><span>RETOMAR RASCUNHO</span><strong>${title(draft)}</strong><small>Tem palavra esperando continuação.</small></a>` : ''}
      ${memory ? `<a href="#ler/${encodeURIComponent(memory.id)}"><span>MEMÓRIA DO ACERVO</span><strong>${title(memory)}</strong><small>Reencontre um verso.</small></a>` : ''}
      <a href="#palco"><span>MODO PALCO</span><strong>Preparar repertório</strong><small>Qual poema vai ocupar a roda?</small></a>
    </div>
    ${favorites.length ? `<div class="section-head"><h2>Favoritos</h2><a href="#acervo/favoritos">Ver favoritos</a></div><div class="cards">${favorites.slice(0, 3).map(card).join('')}</div>` : ''}
  `;
  const input = root.querySelector('#quick-content');
  input.value = sessionStorage.getItem('marginalia-quick') || '';
  input.oninput = () => sessionStorage.setItem('marginalia-quick', input.value);
  root.querySelector('#quick').onsubmit = event => {
    event.preventDefault();
    if (input.value) sessionStorage.setItem('marginalia-quick', input.value);
    location.hash = 'criar';
  };
}
export function archive(root, { records, id, mutate }) {
  filters.favorite = id === 'favoritos';
  filters.trash = id === 'lixeira';
  if (id === 'fragmentos' && id !== archive.lastRoute) filters.status = 'fragment';
  else if (archive.lastRoute === 'fragmentos' && id !== archive.lastRoute && filters.status === 'fragment') filters.status = '';
  archive.lastRoute = id;
  const categories = [...new Set(records.filter(p => Boolean(p.deletedAt) === filters.trash).map(p => p.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  root.innerHTML = `${header('CATÁLOGO PESSOAL', 'Acervo<span>.</span>', `<a class="primary" href="#criar">${icon('plus')} Novo poema</a>`)}
    <div class="archive-tabs"><a href="#acervo" ${!id || id === 'fragmentos' ? 'aria-current="page"' : ''}>Poemas</a><a href="#acervo/favoritos" ${filters.favorite ? 'aria-current="page"' : ''}>Favoritos</a><a href="#acervo/lixeira" ${filters.trash ? 'aria-current="page"' : ''}>Lixeira</a></div>
    <div class="archive-tools">
      <label class="search">${icon('search')}<span class="sr">Buscar poemas</span><input type="search" id="query" placeholder="Buscar título, verso ou palavra" value="${esc(filters.query)}"></label>
      <div class="filter-row">
      <label>Categoria<select id="category">${options(Object.fromEntries([['', 'Todas'], ...categories.map(c => [c, c])]), filters.category)}</select></label>
      <label>Estado<select id="status">${options({ '': 'Todos', ...statuses }, filters.status)}</select></label>
      <label>Ordenar<select id="sort">${options({ updatedAt: 'Atualização', createdAt: 'Criação', title: 'Título' }, filters.sort)}</select></label>
      <label>Exibição<select id="layout">${options({ grid: 'Cards', list: 'Lista' }, filters.layout)}</select></label>
      </div>
    </div>
    <p id="count" class="muted" aria-live="polite"></p><div id="results"></div>`;
  const results = root.querySelector('#results');
  function render() {
    const found = searchPoems(records, filters);
    root.querySelector('#count').textContent = `${found.length} ${found.length === 1 ? 'poema' : 'poemas'}`;
    results.className = filters.trash || filters.layout === 'list' ? 'editorial-list' : 'cards';
    results.innerHTML = found.map(poem => filters.layout === 'grid' && !filters.trash ? card(poem) : `
      <article class="list-row" data-poem="${esc(poem.id)}">
      <div>${filters.trash ? `<strong>${title(poem)}</strong>` : `<a href="#ler/${encodeURIComponent(poem.id)}">${title(poem)}</a>`}
      <small>${date(poem.updatedAt)} · ${esc(poem.category || 'Sem categoria')}</small></div>
      ${demo(poem)}${badge(poem)}
      ${filters.trash ? `<button class="secondary" data-restore="${esc(poem.id)}">Restaurar</button>` : `<button class="icon-button star" data-star="${esc(poem.id)}" aria-pressed="${poem.favorite}" aria-label="Favoritar ${title(poem)}">${icon('star')}</button>`}
      </article>`).join('') || empty('Nenhum poema encontrado.');
  }
  root.querySelectorAll('input, select').forEach(control => {
    control.addEventListener('input', () => { filters[control.id] = control.value; render(); });
  });
  results.addEventListener('click', async event => {
    const button = event.target.closest('[data-restore]');
    if (!button) return;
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
      <div class="actions">${poem.archiveLocked ? '<button class="primary" id="copy-poem">Criar nova versão</button>' : `<a class="primary" href="#criar/${encodeURIComponent(poem.id)}">Editar</a>`}
      <a class="secondary" href="#palco/${encodeURIComponent(poem.id)}">Palco</a><a class="secondary" href="#expressao/${encodeURIComponent(poem.id)}">Expressão</a>
      <button id="export-poem" class="secondary">Baixar TXT</button><button id="delete-poem" class="text-button">Mover para lixeira</button></div>
    </article>`;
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
    if (confirm('Mover este poema para a lixeira? Você poderá restaurá-lo pelo acervo.')) {
      if (await mutate(poem, { deletedAt: new Date().toISOString() }, 'Poema movido para a lixeira.')) location.hash = 'acervo/lixeira';
    }
  };
  mutate(poem, { lastOpenedAt: new Date().toISOString() }).catch(() => notify('Não foi possível registrar a leitura.'));
}
