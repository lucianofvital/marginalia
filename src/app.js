import { privacy } from './features/privacy.js';
import { setupInstall, setupPrivacyNotice } from './install.js';
import { cloudConfig } from './cloud-config.js';
import { currentAccount, cachedAccount, sessionKey, reloadNotebook } from './account.js';
import { login } from './features/login.js';
import { cloudEnabled, setupCloudSync } from './cloud-automation.js';
import { poems, settings, settingsDefault, themes, useNotebook, notebookUserId } from './data.js';
import { home, archive, reader } from './features/library.js';
import { editor } from './features/editor.js';
import { stage } from './features/stage.js';
import { profile } from './features/profile.js';
import { expression } from './features/expression.js';
import { destinations, route } from './router.js';
import { capture, enter, motionSettings } from './motion.js';
import { empty, icon, title } from './ui.js';

const root = document.querySelector('#main');
const nav = document.querySelector('#nav');
const theme = document.querySelector('#theme');
const drawer = document.querySelector('#writing-drawer');
const menu = document.querySelector('#writing-menu');
const drawerNav = document.querySelector('#drawer-nav');
const recentPanels = [document.querySelector('#desktop-recent'), document.querySelector('#mobile-recent')];
menu.innerHTML = icon('menu');
menu.onclick = () => drawer.showModal();
drawer.onclick = event => {
  if (event.target.closest('a[href]')) drawer.close();
  else if (event.target === drawer && event.clientX > drawer.getBoundingClientRect().right) drawer.close();
};
const desktopLayout = matchMedia('(min-width: 800px)');
desktopLayout.addEventListener('change', () => { if (desktopLayout.matches && drawer.open) drawer.close(); });

function showRecent(records, id) {
  const items = records.filter(item => !item.deletedAt && !item.demo && item.content.trim() &&
    !item.archiveLocked && ['draft', 'developing'].includes(item.status))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)).slice(0, 8);
  const markup = `<h2>Escritos recentes</h2>${items.length ? `<ul>${items.map(item =>
    `<li><a href="#criar/${encodeURIComponent(item.id)}" ${item.id === id ? 'aria-current="page"' : ''}>${title(item)}</a></li>`
  ).join('')}</ul>` : '<p>Seus rascunhos aparecem aqui.</p>'}`;
  for (const panel of recentPanels) {
    if (panel.dataset.markup === markup) continue;
    panel.innerHTML = markup;
    panel.dataset.markup = markup;
  }
}
let account;
let notebookReady = false;
const screens = { colecoes: null, palavras: null, entrar: login, privacidade: privacy, inicio: home, acervo: archive, criar: editor, ler: reader, palco: stage, perfil: profile, expressao: expression, design: null, ensaio: (root, context) => stage(root, { ...context, rehearsal: true }) };
const positions = new Map();
let preferences = settingsDefault;
let clean;
let cleanMotion;
let displayed;
let visibleRecords = [];
let generation = 0;
let noticeTimer;
const inviteInstall = setupInstall();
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
    if (version && document.body.dataset.writing === 'true') {
      visibleRecords = [record, ...visibleRecords.filter(item => item.id !== record.id)];
      showRecent(visibleRecords, record.id);
    }
    if (!('lastOpenedAt' in fields) || version) {
      if (cloudEnabled() && navigator.onLine) document.querySelector('#connection').textContent = 'Salvo neste dispositivo';
      queueCloud();
    }
    return record;
  } catch {
    notify('Não foi possível salvar. Verifique o armazenamento do navegador.');
    return null;
  }
}
async function moveToTrash(ids, inTrash) {
  const saved = await poems.moveToTrash(ids, inTrash);
  for (const item of saved) {
    const record = visibleRecords.find(record => record.id === item.id);
    if (record) Object.assign(record, item);
  }
  const current = route();
  showRecent(visibleRecords, current.page === 'criar' ? current.id : '');
  if (saved.length) queueCloud();
  return saved.length;
}
function applySettings() {
  document.documentElement.dataset.theme = preferences.theme;
  document.documentElement.dataset.readingFont = preferences.readingFont;
  document.documentElement.dataset.readingSize = preferences.readingSize;
  document.documentElement.dataset.readingSpace = preferences.readingSpace;
  motionSettings(preferences);
  theme.innerHTML = icon('sun') + (themes[preferences.theme] || themes.dark);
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
  if (!notebookReady) return Promise.resolve();
  const number = ++generation;
  renderQueue = renderQueue.catch(() => {}).then(async () => {
    if (number !== generation) return;
    let { page, id } = route();
    if (!Object.hasOwn(screens, page)) { page = 'criar'; id = ''; }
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
    const screen = await ({
      design: async () => (await import('./features/design.js')).design,
      palavras: async () => (await import('./features/word-lab.js')).wordLab,
      colecoes: async () => (await import('./features/collections.js')).collections
    }[page]?.() || screens[page]);
    if (number !== generation) return;
    visibleRecords = records;
    const poem = records.find(item => item.id === id);
    clean = screen(root, { records, poem, id, preferences, changeSettings, notify, mutate, moveToTrash, reload, refreshCloud, queueCloud, account, inviteInstall, ...movement });
    if (displayed !== view) root.scrollTop = 0;
    displayed = view;
    const writing = page === 'criar' && Boolean(root.querySelector('#writing'));
    document.body.dataset.writing = String(writing);
    menu.hidden = !writing;
    if (!writing && drawer.open) drawer.close();
    showRecent(records, writing ? id : '');
    const section = ['entrar', 'privacidade'].includes(page) ? 'perfil' : ['ler', 'expressao', 'palco', 'ensaio', 'palavras', 'colecoes'].includes(page) ? 'acervo' : page;
    const sectionName = destinations.find(([key]) => key === section)[1];
    document.querySelector('#location').textContent = page === 'colecoes' ? 'Coleções' : page === 'palavras' ? 'Laboratório de rimas' : page === 'entrar' ? 'Conta' : page === 'privacidade' ? 'Privacidade' : sectionName;
    document.title = document.querySelector('#location').textContent + ' — Marginalia';
    if (nav.dataset.section !== section) nav.innerHTML = destinations.map(([key, name, symbol]) => `<a class="nav-link" href="#${key}" ${section === key ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${name}</span></a>`).join('');
    nav.dataset.section = section;
    if (drawerNav.dataset.section !== section) {
      drawerNav.innerHTML = nav.innerHTML;
      drawerNav.dataset.section = section;
    }
    const hasLiveStage = ['palco', 'ensaio'].includes(page) && Boolean(root.querySelector('.live-stage:not([hidden])'));
    if (!keepScroll && !hasLiveStage) root.focus({ preventScroll: true });
    window.scrollTo(0, keepScroll ? positions.get(view) || window.scrollY : positions.get(view) || 0);
    cleanMotion = enter(root, { page, id, previous, ...movement });
  }).catch(error => { console.error('Marginalia:', error); root.innerHTML = empty('Não foi possível abrir o caderno. Verifique se o navegador permite armazenamento local e recarregue.'); });
  return renderQueue;
}
async function reload() { preferences = await settings.get(); applySettings(); await render(true); }
function refreshCloud(result, phase) {
  if (!navigator.onLine) return;
  const status = document.querySelector('#connection');
  if (phase === 'syncing') status.textContent = 'Salvando na conta…';
  else if (result?.conflicts.length) status.textContent = 'Há versões para comparar no Perfil';
  else if (!result || result.failed || result.deferred) status.textContent = 'Atualização da conta pendente';
  else status.textContent = 'Poemas atualizados na conta';
  if (result?.received && ['inicio', 'acervo', 'ler'].includes(route().page)) render(true);
}
const queueCloud = setupCloudSync(refreshCloud);
function connection() {
  document.querySelector('#connection').textContent = navigator.onLine
    ? 'Salvo neste dispositivo' : 'Sem internet · salvo neste dispositivo';
}
window.addEventListener('online', () => { connection(); queueCloud(true); });
window.addEventListener('offline', connection);
document.addEventListener('visibilitychange', () => { if (!document.hidden) queueCloud(true); });
window.addEventListener('pageshow', () => queueCloud(true));
window.setInterval(() => queueCloud(), 60000);
window.addEventListener('hashchange', () => { if (location.hash !== '#main') render().then(queueCloud); });
document.querySelector('.skip').onclick = event => { event.preventDefault(); root.focus(); };
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
  motionSettings(preferences);
  if (route().page === 'expressao') render(true);
  else cleanMotion?.();
});
theme.onclick = () => {
  const available = Object.keys(themes);
  changeSettings({ theme: available[(available.indexOf(preferences.theme) + 1) % available.length] });
};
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
setupPrivacyNotice();
async function start() {
  account = await currentAccount();
  const authNotice = new URLSearchParams(location.search).get('error');
  if (authNotice) history.replaceState(null, '', location.pathname + '#entrar');
  if (authNotice) notify('O link não pôde ser confirmado. Peça outro em Esqueci minha senha.');
  await useNotebook(account, cloudConfig.url);
  notebookReady = true;
  document.querySelector('#account-label').textContent = account ? 'Minha conta' : 'Visitante';
  document.querySelector('#account-caption').hidden = Boolean(account);
  document.querySelector('#account-entry').href = account ? '#perfil' : '#entrar';
  document.querySelector('#connection').hidden = !account;
  preferences = await settings.get();
  if (!location.hash && preferences.startPage === 'inicio') history.replaceState(null, '', '#inicio');
  applySettings();
  await render(true);
  queueCloud();
}
window.addEventListener('storage', event => {
  if (sessionKey && event.key === sessionKey && (cachedAccount()?.id || undefined) !== notebookUserId()) reloadNotebook();
});
start().catch(() => { root.innerHTML = empty('Não foi possível abrir seu caderno neste navegador.'); });
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.warn('Marginalia: cache offline indisponível.', error));
}
