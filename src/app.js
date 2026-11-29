import { poems, settings, settingsDefault } from './data.js';
import { home, archive, reader } from './features/library.js';
import { editor } from './features/editor.js';
import { stage } from './features/stage.js';
import { profile } from './features/profile.js';
import { expression } from './features/expression.js';
import { destinations, route } from './router.js';
import { capture, enter, motionSettings } from './motion.js';
import { empty, icon } from './ui.js';

const root = document.querySelector('#main');
const nav = document.querySelector('#nav');
const theme = document.querySelector('#theme');
const screens = { inicio: home, acervo: archive, criar: editor, ler: reader, palco: stage, perfil: profile, expressao: expression };
const positions = new Map();
let preferences = settingsDefault;
let clean;
let cleanMotion;
let displayed;
let visibleRecords = [];
let generation = 0;
let noticeTimer;
let renderQueue = Promise.resolve();
window.Flip && window.gsap?.registerPlugin(window.Flip);
history.scrollRestoration = 'manual';

function notify(message = '') {
  if (!message) return;
  const node = document.querySelector('#notice');
  clearTimeout(noticeTimer);
  node.textContent = message;
  node.classList.add('visible');
  noticeTimer = setTimeout(() => node.classList.remove('visible'), 3500);
}
async function mutate(poem, fields, message, version) {
  try {
    const record = await poems.save(poem, fields, version);
    notify(message);
    return record;
  } catch {
    notify('Não foi possível salvar. Verifique o armazenamento do navegador.');
    return null;
  }
}
function applySettings() {
  document.documentElement.dataset.theme = preferences.theme;
  motionSettings(preferences);
  theme.innerHTML = icon('sun') + (preferences.theme === 'dark' ? 'Modo papel' : 'Modo carvão');
}
let preferenceQueue = Promise.resolve();
function changeSettings(fields) {
  preferences = { ...preferences, ...fields };
  applySettings();
  const updated = preferences;
  preferenceQueue = preferenceQueue.then(() => settings.set(updated)).catch(() => notify('Não foi possível salvar as preferências.'));
  const control = root.querySelector('#pref-theme');
  if (control) control.value = preferences.theme;
}
function render(keepScroll = false) {
  const number = ++generation;
  renderQueue = renderQueue.catch(() => {}).then(async () => {
    if (number !== generation) return;
    let { page, id } = route();
    if (!Object.hasOwn(screens, page)) { page = 'inicio'; id = ''; }
    const view = page + '/' + id;
    if (displayed) positions.set(displayed, window.scrollY);
    const movement = motionSettings(preferences);
    cleanMotion?.();
    const previous = capture(root, page, id, movement.reduced);
    const unmount = clean;
    clean = undefined;
    await unmount?.();
    const records = await poems.all();
    if (number !== generation) return;
    visibleRecords = records;
    const poem = records.find(item => item.id === id);
    clean = screens[page](root, { records, poem, id, preferences, changeSettings, notify, mutate, reload, ...movement });
    displayed = view;
    const section = ['ler', 'expressao'].includes(page) ? 'acervo' : page;
    const sectionName = destinations.find(([key]) => key === section)[1];
    document.querySelector('#location').textContent = sectionName;
    document.title = `${sectionName} — Marginalia`;
    if (nav.dataset.section !== section) nav.innerHTML = destinations.map(([key, name, symbol]) => `<a class="nav-link" href="#${key}" ${section === key ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${name}</span></a>`).join('');
    nav.dataset.section = section;
    const hasLiveStage = page === 'palco' && Boolean(root.querySelector('.live-stage:not([hidden])'));
    if (!keepScroll && !hasLiveStage) root.focus({ preventScroll: true });
    window.scrollTo(0, keepScroll ? positions.get(view) || window.scrollY : positions.get(view) || 0);
    cleanMotion = enter(root, { page, id, previous, ...movement });
  }).catch(error => { console.error('Marginalia:', error); root.innerHTML = empty('Não foi possível abrir o caderno. Verifique se o navegador permite armazenamento local e recarregue.'); });
  return renderQueue;
}
async function reload() { preferences = await settings.get(); applySettings(); await render(true); }
function connection() {
  document.querySelector('#connection').textContent = navigator.onLine ? 'ARMAZENAMENTO LOCAL' : 'SEM CONEXÃO';
}
window.addEventListener('online', connection);
window.addEventListener('offline', connection);
window.addEventListener('hashchange', () => { if (location.hash !== '#main') render(); });
document.querySelector('.skip').onclick = event => { event.preventDefault(); root.focus(); };
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
  motionSettings(preferences);
  if (route().page === 'expressao') render(true);
  else cleanMotion?.();
});
theme.onclick = () => changeSettings({ theme: preferences.theme === 'dark' ? 'light' : 'dark' });
root.addEventListener('click', async event => {
  const button = event.target.closest('[data-star]');
  if (!button || button.disabled) return;
  button.disabled = true;
  try {
    const record = (await poems.all()).find(item => item.id === button.dataset.star);
    if (!record || record.deletedAt) return;
    const saved = await mutate(record, { favorite: !record.favorite }, record.favorite ? 'Removido dos favoritos.' : 'Adicionado aos favoritos.');
    if (!saved) return;
    const visible = visibleRecords.find(item => item.id === saved.id);
    if (visible) Object.assign(visible, saved);
    for (const star of root.querySelectorAll('[data-star]')) {
      if (star.dataset.star === saved.id) star.setAttribute('aria-pressed', String(saved.favorite));
    }
    if (route().page === 'acervo' && route().id === 'favoritos') await render(true);
  } catch { notify('Não foi possível atualizar os favoritos.'); }
  finally { button.disabled = false; }
});
connection();
reload().catch(() => render());
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Marginalia: cache offline indisponível.', error));
}
