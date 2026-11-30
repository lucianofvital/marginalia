import { statuses } from './data.js';
const paths = {
 image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m4 17 5-4 3 2 4-5 5 6"/>',
 home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
 archive: '<path d="M4 4h16v4H4zM6 8v12h12V8M10 12h4"/>',
 pen: '<path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/>',
 mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-4 0h8"/>',
 user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
 sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
 star: '<path d="m12 3 2.7 5.6 6.2.9-4.5 4.4 1 6.1-5.4-2.9-5.5 2.9 1-6.1L3 9.5l6.2-.9z"/>',
 search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
 menu: '<path d="M4 7h16M4 12h12M4 17h16"/>',
 send: '<path d="M12 20V5m-6 6 6-6 6 6"/>',
 stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
 attach: '<path d="M8 13l6-6a3 3 0 014 4l-8 8a5 5 0 01-7-7l8-8m-5 10l7-7"/>',
 plus: '<path d="M12 4v16M4 12h16"/>'
};
export const icon = name => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths[name] || ''}</svg>`;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
export const title = poem => esc(poem.title.trim() || 'Sem título');
export const date = value => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
export const options = (items, selected) => Object.entries(items).map(([key, label]) => `<option value="${esc(key)}" ${key === selected ? 'selected' : ''}>${esc(label)}</option>`).join('');
export const header = (label, heading, extra = '') => `<header class="page-heading"><div><p class="eyebrow">${label}</p><h1>${heading}</h1></div>${extra}</header>`;
export const empty = text => `<p class="empty">${text}</p>`;
export const badge = poem => `<span class="badge ${poem.status}">${statuses[poem.status]}</span>`;
export const demo = poem => poem.demo ? '<span class="demo">Demonstração</span>' : '';
export function card(poem) {
  return `<article class="poem-card" data-poem="${esc(poem.id)}">
    <div class="card-meta">${badge(poem)}<button class="icon-button star" data-star="${esc(poem.id)}" aria-pressed="${poem.favorite}" aria-label="Favoritar ${title(poem)}">${icon('star')}</button></div>
    <a class="card-link" href="#ler/${encodeURIComponent(poem.id)}"><h3>${title(poem)}</h3><p>${esc(poem.content || 'O poema ainda está em branco.')}</p></a>
    <footer><span>${esc(poem.category || 'Sem categoria')}</span>${demo(poem)}</footer>
  </article>`;
}
export function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
