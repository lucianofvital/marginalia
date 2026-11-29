import { newPoem, poems, statuses } from '../data.js';
import { date, empty, esc, header, options } from '../ui.js';
const draftKey = 'marginalia-editor';
export function editor(root, { id, poem, mutate, notify }) {
  if (id && (!poem || poem.deletedAt)) { root.innerHTML = empty('Poema indisponível.'); return; }
  if (poem?.archiveLocked) {
    root.innerHTML = `<p class="empty">Este poema está no Arquivo autoral. <a href="#ler/${encodeURIComponent(poem.id)}">Abra o original para criar uma nova versão.</a></p>`;
    return;
  }
  let key = id ? `${draftKey}/${id}` : draftKey;
  const recovered = JSON.parse(localStorage.getItem(key) || 'null');
  let record = poem || newPoem({ content: sessionStorage.getItem('marginalia-quick') || '' });
  if (recovered && (!poem || recovered.id === poem.id)) record = { ...record, ...recovered };
  if (!id) sessionStorage.removeItem('marginalia-quick');
  root.innerHTML = `${header('ESTÚDIO DE ESCRITA', 'Criar<span>.</span>', '<button class="secondary" id="focus-mode" aria-pressed="false">Modo foco</button>')}
    <form class="editor" id="writing">
      <div class="editor-fields"><label for="poem-title" class="sr">Título do poema</label><input id="poem-title" name="title" class="poem-title" placeholder="Título do poema" autocomplete="off">
      <label for="poem-content" class="sr">Versos</label><textarea name="content" id="poem-content" placeholder="Comece por onde a palavra pede." spellcheck="false" autocorrect="off" autocapitalize="off"></textarea></div>
      <div class="editor-details">
      <label>Estado<select name="status">${options(statuses, record.status)}</select></label>
      <label>Categoria<input name="category" value="${esc(record.category)}" autocomplete="off"></label>
      <label>Tags, separadas por vírgula<input name="tags" value="${esc(record.tags.join(', '))}" autocomplete="off"></label>
      </div>
      <div class="editor-bar"><div><span id="counts"></span><span id="save-state" aria-live="polite"></span></div><div class="actions"><a id="read-link" class="secondary" hidden>Ler poema</a><button class="primary" type="submit">Salvar</button></div></div>
    </form>
    <details id="versions"><summary>Histórico de versões</summary><div id="history"></div></details>`;
  const form = root.querySelector('form');
  form.elements.title.value = record.title;
  form.elements.content.value = record.content;
  const saveState = root.querySelector('#save-state');
  const readLink = root.querySelector('#read-link');
  const history = root.querySelector('#history');
  let timer;
  let dirty = Boolean(recovered || !poem && record.content);
  let pending = Promise.resolve();
  let persisted = Boolean(poem);
  let revision = 0;
  function fields() {
    const data = new FormData(form);
    return { title: data.get('title'), content: data.get('content'), status: data.get('status'), category: data.get('category').trim(), tags: [...new Set(data.get('tags').split(',').map(tag => tag.trim()).filter(Boolean))] };
  }
  function update() {
    const value = form.elements.content.value;
    root.querySelector('#counts').textContent = `${value.trim() ? value.trim().split(/\s+/).length : 0} palavras · ${value ? value.split('\n').length : 0} versos`;
    readLink.href = `#ler/${record.id}`;
    readLink.hidden = !persisted;
    saveState.textContent = dirty ? 'Alterações pendentes' : persisted ? 'Salvo neste dispositivo' : '';
  }
  function save(force = false) {
    clearTimeout(timer);
    if (!dirty && !force) return pending;
    const current = fields();
    if (!persisted && !current.title.trim() && !current.content.trim()) {
      if (force) notify('Escreva um título ou verso para salvar.');
      return pending;
    }
    const number = revision;
    saveState.textContent = 'Salvando…';
    pending = pending.then(async () => {
      const saved = await mutate(record, { ...current, excerpt: current.content.slice(0, 180), ...(record.demo ? { demo: false } : {}) }, force ? 'Poema salvo.' : '', true);
      if (!saved) { saveState.textContent = 'Falha ao salvar'; return; }
      record = saved;
      persisted = true;
      if (!id && key === draftKey && form.isConnected && location.hash === '#criar') {
        localStorage.removeItem(key);
        key = `${draftKey}/${record.id}`;
        if (number !== revision) localStorage.setItem(key, JSON.stringify({ id: record.id, ...fields() }));
        window.history.replaceState(null, '', `#criar/${record.id}`);
      }
      if (number === revision) { dirty = false; localStorage.removeItem(key); }
      if (form.isConnected) {
        update();
        if (root.querySelector('#versions')?.open) await showHistory();
      }
    }).catch(() => { saveState.textContent = 'Falha ao salvar'; });
    return pending;
  }
  function change() {
    revision++;
    dirty = true;
    localStorage.setItem(key, JSON.stringify({ id: record.id, ...fields() }));
    update();
    clearTimeout(timer);
    timer = setTimeout(save, 750);
  }
  async function showHistory() {
    const entries = (await poems.versions(record.id)).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    history.replaceChildren();
    if (!entries.length) { history.textContent = 'As versões anteriores aparecem aqui depois da primeira edição.'; return; }
    for (const entry of entries.slice(0, 20)) {
      const button = document.createElement('button');
      button.className = 'secondary';
      button.textContent = `${date(entry.savedAt)} · ${new Date(entry.savedAt).toLocaleTimeString('pt-BR')} · ${entry.title || 'Sem título'}`;
      button.onclick = () => {
        if (!confirm('Recuperar o título e os versos desta versão?')) return;
        form.elements.title.value = entry.title;
        form.elements.content.value = entry.content;
        change();
        save();
      };
      history.append(button);
    }
  }
  form.oninput = change;
  form.onsubmit = event => { event.preventDefault(); save(true); };
  root.querySelector('#versions').ontoggle = event => {
    if (event.target.open) showHistory().catch(() => notify('Não foi possível carregar o histórico.'));
  };
  root.querySelector('#focus-mode').onclick = event => {
    const active = root.classList.toggle('focus-mode');
    event.currentTarget.setAttribute('aria-pressed', String(active));
    event.currentTarget.textContent = active ? 'Sair do modo foco' : 'Modo foco';
  };
  const flush = () => save();
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', flush);
  update();
  if (dirty) change();
  return async () => {
    window.removeEventListener('pagehide', flush);
    document.removeEventListener('visibilitychange', flush);
    root.classList.remove('focus-mode');
    await save();
  };
}
