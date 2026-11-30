import { bindVoice, voicePanel } from './voice.js';
import { bindWritingTools } from './writing-tools.js';
import { newPoem, notebookKey, poems, statuses } from '../data.js';
import { date, download, empty, esc, icon, options } from '../ui.js';
export function editor(root, { id, poem, records, mutate, notify, inviteInstall }) {
  if (id && (!poem || poem.deletedAt)) { root.innerHTML = empty('Poema indisponível.'); return; }
  if (poem?.archiveLocked || poem?.status === 'finished') {
    root.innerHTML = `<p class="empty">Este poema está no Arquivo autoral. <a href="#ler/${encodeURIComponent(poem.id)}">Abra o original para criar uma nova versão.</a></p>`;
    return;
  }
  const draftKey = notebookKey('marginalia-editor');
  let key = id ? `${draftKey}/${id}` : draftKey;
  const recovered = JSON.parse(localStorage.getItem(key) || 'null');
  let record = poem || newPoem({ content: sessionStorage.getItem(notebookKey('marginalia-quick')) || '' });
  if (recovered && (!poem || recovered.id === poem.id)) record = { ...record, ...recovered };
  if (!id) sessionStorage.removeItem(notebookKey('marginalia-quick'));
  root.innerHTML = `<section class="writing-desk" aria-labelledby="writing-title">
    <header class="page-heading writing-heading"><h1 id="writing-title">Escrever<span>.</span></h1><button class="secondary" id="focus-mode" type="button" aria-pressed="false">Modo foco</button></header>
    <div class="writing-workspace"><form class="editor" id="writing">
      <div class="editor-fields"><label for="poem-title" class="sr">Título do poema</label><input id="poem-title" name="title" class="poem-title" placeholder="Título do poema" autocomplete="off">
      <label for="poem-content" class="sr">Versos</label><textarea name="content" id="poem-content" placeholder="Escreva seu primeiro verso…" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea></div>
      <div class="editor-bar"><div><span id="counts"></span><span id="reading-time"></span><span id="save-state" aria-live="polite"></span></div><div class="actions"><button class="secondary" id="rhyme-from-verse" type="button">Rimar verso</button><a id="read-link" class="text-button" hidden>Ler poema</a></div></div>
      <details class="editor-options"><summary>Detalhes do poema</summary><div class="editor-details">
      <label>Estado<select name="status">${options(Object.fromEntries(Object.entries(statuses).filter(([key]) => key !== 'finished')), record.status)}</select></label>
      <label>Categoria<input name="category" value="${esc(record.category)}" autocomplete="off"></label>
      <label>Sentimentos e tags, separados por vírgula<input name="tags" placeholder="saudade, raiva, pertencimento" value="${esc(record.tags.join(', '))}" autocomplete="off"></label>
      </div><button class="secondary" type="button" id="finalize">Finalizar poema</button></details>
    </form>
    <aside id="writing-rhymes" class="rhyme-desk" aria-labelledby="rhyme-title">
      <div class="rhyme-heading"><h2 id="rhyme-title">Laboratório de rimas</h2><button class="icon-button" id="rhyme-close" type="button" aria-label="Fechar rimas">×</button></div>
      <form id="rhyme-form" class="rhyme-search">
        <label class="sr" for="rhyme-word">Palavra</label>
        <input id="rhyme-word" name="word" placeholder="Digite uma palavra" required maxlength="80" autocomplete="off">
        <button class="secondary">Buscar rimas</button>
      </form>
      <p id="rhyme-status" role="status"></p><div id="rhyme-output"></div>
    </aside></div>
    <dialog id="writing-audio" aria-labelledby="writing-audio-title">
      <div class="drawer-heading"><h2 id="writing-audio-title">Áudio do poema</h2><form method="dialog"><button class="text-button">Fechar</button></form></div>
      ${voicePanel('Gravações e arquivos', !poem, true)}
    </dialog>
    <div class="install-slot"></div>
    <details class="writing-tools"><summary>Ferramentas de escrita</summary>
    <details class="settings-block"><summary>Revisar texto</summary>
      <form id="find-verses" class="repertoire-form"><label>Buscar no poema<input name="find" required></label><label>Substituir por<input name="replace"></label>
      <div class="actions"><button class="secondary">Buscar próximo</button><button class="secondary" id="replace-verse" type="button">Substituir trecho</button></div>
      <p id="find-status" role="status"></p></form>
      <div class="actions"><button class="secondary" id="export-txt" type="button">Baixar TXT</button><button class="secondary" id="export-md" type="button">Baixar Markdown</button><button class="secondary" id="print-poem" type="button">Imprimir ou salvar PDF</button></div>
    </details>
    <details class="settings-block" id="capture-tools"><summary>Escrever em blocos</summary>
    <div id="capture-blocks" class="capture-blocks"></div>
    <form id="capture-fragment" class="repertoire-form"><label>Verso ou ideia<textarea id="fragment-input" rows="3" required placeholder="Guarde um trecho para usar depois"></textarea></label><button class="primary">Guardar fragmento</button></form></details>
    <details class="settings-block"><summary>Banco de fragmentos</summary><label>Buscar fragmentos <input id="fragment-search" type="search"></label><div id="fragment-bank"></div></details>
    <details class="settings-block"><summary>Juntar ideias de rascunhos</summary><p class="muted">Selecione um trecho ou insira o texto todo.</p><div id="draft-bank"></div></details>
    <details id="versions"><summary>Histórico de versões</summary><div id="history"></div></details>
    </details>
    <div class="writing-dock">
      <p class="writing-dock-status" id="dock-status" role="status"></p>
      <button class="secondary writing-rhyme-toggle" id="writing-rhyme-toggle" type="button" aria-controls="writing-rhymes" aria-expanded="false">${icon('search')} Rimas</button>
      <div class="writing-dock-actions" role="group" aria-label="Ações de escrita">
        <button class="icon-button" id="writing-attach" type="button" title="Anexar arquivo de áudio" aria-label="Anexar arquivo de áudio">${icon('attach')}</button>
        <button class="icon-button" id="writing-mic" type="button" title="Gravar voz" aria-label="Gravar voz">${icon('mic')}</button>
        <button class="primary writing-submit" type="submit" form="writing" aria-label="Salvar poema">${icon('send')}<span>Salvar</span></button>
      </div>
    </div></section>`;
  const form = root.querySelector('form');
  form.elements.title.value = record.title;
  form.elements.content.value = record.content;
  root.querySelector('#poem-content').onkeydown = event => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      form.requestSubmit();
    }
  };
  const saveState = root.querySelector('#save-state');
  const readLink = root.querySelector('#read-link');
  const history = root.querySelector('#history');
  let timer;
  let dirty = Boolean(recovered || !poem && record.content);
  let pending = Promise.resolve();
  let persisted = Boolean(poem);
  let revision = 0;
  let cleanupVoice;
  const rhymePanel = root.querySelector('#writing-rhymes');
  const rhymeToggle = root.querySelector('#writing-rhyme-toggle');
  const compactLayout = matchMedia('(max-width: 1099px)');
  function setRhymes(open) {
    rhymePanel.classList.toggle('rhyme-open', open);
    rhymeToggle.setAttribute('aria-expanded', String(open));
  }
  rhymeToggle.onclick = () => {
    const open = !rhymePanel.classList.contains('rhyme-open');
    setRhymes(open);
    if (open) root.querySelector('#rhyme-word').focus();
  };
  root.querySelector('#rhyme-close').onclick = () => { setRhymes(false); rhymeToggle.focus(); };
  rhymePanel.onkeydown = event => {
    if (event.key === 'Escape' && compactLayout.matches) { setRhymes(false); rhymeToggle.focus(); }
  };
  root.querySelector('#rhyme-from-verse').addEventListener('click', () => setRhymes(true));
  const audioDialog = root.querySelector('#writing-audio');
  const dockStatus = root.querySelector('#dock-status');
  const reportVoice = message => { if (!audioDialog.open) dockStatus.textContent = message; };
  if (poem) cleanupVoice = bindVoice(root, poem, { report: reportVoice });
  const startVoice = root.querySelector('#voice-start');
  const stopVoice = root.querySelector('#voice-stop');
  const mic = root.querySelector('#writing-mic');
  const attach = root.querySelector('#writing-attach');
  let waitingForAudio = false;
  function syncVoiceActions() {
    const label = stopVoice.hidden ? 'Gravar voz' : 'Parar gravação';
    mic.innerHTML = icon(stopVoice.hidden ? 'mic' : 'stop');
    mic.title = label;
    mic.classList.toggle('recording', !stopVoice.hidden);
    dockStatus.textContent = stopVoice.hidden ? '' : 'Gravando…';
    mic.setAttribute('aria-label', label);
  }
  const observer = new window.MutationObserver(syncVoiceActions);
  observer.observe(stopVoice, { attributes: true, attributeFilter: ['hidden'] });
  function canUseAudio() {
    if (persisted) return true;
    waitingForAudio = Boolean(form.elements.content.value.trim());
    if (waitingForAudio) {
      dockStatus.textContent = 'Salvando o verso para vincular o áudio…';
      save(true);
    } else {
      form.elements.content.focus();
      dockStatus.textContent = 'Escreva um verso para guardar o áudio junto do poema.';
    }
    return false;
  }
  function openAudio() {
    if (!audioDialog.open) audioDialog.showModal();
  }
  attach.onclick = () => { if (canUseAudio()) openAudio(); };
  mic.onclick = () => {
    if (!canUseAudio()) return;
    if (!stopVoice.hidden) {
      stopVoice.click();
      openAudio();
      return;
    }
    if (startVoice.disabled) openAudio();
    else startVoice.click();
  };
  const viewport = window.visualViewport;
  function fitViewport() {
    const layoutHeight = document.documentElement.clientHeight;
    const inset = viewport && viewport.scale === 1
      ? Math.max(0, layoutHeight - viewport.height - viewport.offsetTop) : 0;
    document.body.style.setProperty('--writing-keyboard', `${inset}px`);
  }
  viewport?.addEventListener('resize', fitViewport);
  viewport?.addEventListener('scroll', fitViewport);
  fitViewport();
  function fields() {
    const data = new FormData(form);
    return { title: data.get('title'), content: data.get('content'), status: data.get('status'), category: data.get('category').trim(), tags: [...new Set(data.get('tags').split(',').map(tag => tag.trim()).filter(Boolean))] };
  }
  function update() {
    const value = form.elements.content.value;
    const words = value.trim() ? value.trim().split(/\s+/).length : 0;
    const verses = value.split(/\r?\n/).filter(line => line.trim()).length;
    const stanzas = value.trim() ? value.trim().split(/\r?\n[ \t]*\r?\n/).filter(stanza => stanza.trim()).length : 0;
    root.querySelector('#counts').textContent = `${words} palavras · ${verses} versos · ${stanzas} estrofes`;
    root.querySelector('#reading-time').textContent = words ? `Leitura estimada: ${Math.max(1, Math.ceil(words / 130))} min` : '';
    readLink.href = `#ler/${record.id}`;
    readLink.hidden = !persisted;
    saveState.textContent = dirty ? 'Alterações pendentes' : persisted ? 'Salvo neste dispositivo' : 'Salvamento automático';
  }
  function save(force = false, finish = false) {
    clearTimeout(timer);
    if (record.archiveLocked || !dirty && !force) return pending;
    const current = fields();
    if (!current.content.trim()) {
      if (force) notify('Escreva um verso para salvar.');
      try { localStorage.removeItem(key); } catch {}
      saveState.textContent = persisted ? 'Última versão mantida' : 'Escreva um verso para salvar';
      return pending;
    }
    if (finish) Object.assign(current, { status: 'finished', archiveLocked: true });
    const number = revision;
    saveState.textContent = 'Salvando…';
    pending = pending.then(async () => {
      const firstSave = !persisted;
      const saved = await mutate(record, { ...current, excerpt: current.content.slice(0, 180), ...(record.demo ? { demo: false } : {}) }, force ? 'Poema salvo.' : '', true);
      if (!saved) {
        saveState.textContent = 'Falha ao salvar';
        if (waitingForAudio) {
          waitingForAudio = false;
          dockStatus.textContent = 'Não foi possível salvar o verso. Seu texto continua no editor.';
        }
        return;
      }
      if (firstSave && !finish && form.isConnected && document.visibilityState === 'visible' &&
          (!location.hash || location.hash === '#criar' || location.hash === `#criar/${saved.id}`)) {
        inviteInstall?.(root.querySelector('.install-slot'), saved.id);
      }
      record = saved;
      try { localStorage.setItem(notebookKey('marginalia-last-edit'), saved.id); } catch {}
      if (finish) { dirty = false; localStorage.removeItem(key); location.hash = 'ler/' + saved.id; return; }
      persisted = true;
      if (!id && key === draftKey && form.isConnected && (!location.hash || location.hash === '#criar')) {
        localStorage.removeItem(key);
        key = `${draftKey}/${record.id}`;
        if (number !== revision) localStorage.setItem(key, JSON.stringify({ id: record.id, ...fields() }));
        window.history.replaceState(null, '', `#criar/${record.id}`);
      }
      if (number === revision) { dirty = false; localStorage.removeItem(key); }
      if (form.isConnected) {
        if (!cleanupVoice) cleanupVoice = bindVoice(root, saved, { report: reportVoice });
        if (waitingForAudio) {
          waitingForAudio = false;
          dockStatus.textContent = '';
          openAudio();
        }
        update();
        if (root.querySelector('#versions')?.open) await showHistory();
      }
    }).catch(() => { saveState.textContent = 'Falha ao salvar'; });
    return pending;
  }
  function change() {
    if (!persisted) dockStatus.textContent = '';
    revision++;
    dirty = true;
    try { localStorage.setItem(key, JSON.stringify({ id: record.id, ...fields() })); } catch { /* IndexedDB still receives the scheduled save. */ }
    update();
    clearTimeout(timer);
    timer = setTimeout(save, 750);
  }
  function versionPanel(label, title, content) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const name = document.createElement('strong');
    const body = document.createElement('p');
    heading.textContent = label;
    name.textContent = title || 'Sem título';
    body.textContent = content;
    section.append(heading, name, body);
    return section;
  }
  async function showHistory() {
    const entries = (await poems.versions(record.id)).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    history.replaceChildren();
    if (!entries.length) { history.textContent = 'As versões anteriores aparecem aqui depois da primeira edição.'; return; }
    for (const entry of entries.slice(0, 20)) {
      const comparison = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `${date(entry.savedAt)} · ${new Date(entry.savedAt).toLocaleTimeString('pt-BR')} · ${entry.title || 'Sem título'}`;
      const versions = document.createElement('div');
      versions.className = 'conflict-versions';
      const restore = document.createElement('button');
      restore.type = 'button';
      restore.className = 'secondary';
      restore.textContent = 'Recuperar esta versão';
      comparison.append(summary, versions, restore);
      comparison.ontoggle = () => {
        if (!comparison.open) { versions.replaceChildren(); return; }
        versions.replaceChildren(
          versionPanel('Versão anterior', entry.title, entry.content),
          versionPanel('No editor agora', form.elements.title.value, form.elements.content.value)
        );
      };
      restore.onclick = () => {
        if (!confirm('Recuperar o título e os versos desta versão?')) return;
        form.elements.title.value = entry.title;
        form.elements.content.value = entry.content;
        change();
        save();
      };
      history.append(comparison);
    }
  }
  const revisionForm = root.querySelector('#find-verses');
  const text = form.elements.content;
  const findStatus = root.querySelector('#find-status');
  function findNext() {
    const query = revisionForm.elements.find.value;
    if (!query) { findStatus.textContent = 'Digite o trecho a procurar.'; return false; }
    let index = text.value.indexOf(query, text.selectionEnd);
    if (index < 0) index = text.value.indexOf(query);
    findStatus.textContent = index < 0 ? 'Trecho não encontrado.' : 'Trecho selecionado.';
    if (index < 0) return false;
    text.focus();
    text.setSelectionRange(index, index + query.length);
    return true;
  }
  revisionForm.onsubmit = event => { event.preventDefault(); findNext(); };
  root.querySelector('#replace-verse').onclick = () => {
    const query = revisionForm.elements.find.value;
    if (!query || text.value.slice(text.selectionStart, text.selectionEnd) !== query) {
      findNext();
      return;
    }
    text.setRangeText(revisionForm.elements.replace.value, text.selectionStart, text.selectionEnd, 'end');
    findStatus.textContent = 'Trecho substituído.';
    text.focus();
    change();
  };
  for (const [extension, mime] of [['txt', 'text/plain'], ['md', 'text/markdown']]) {
    root.querySelector('#export-' + extension).onclick = () => {
      const title = form.elements.title.value.trim();
      const name = title.replace(/[^\p{L}\p{N} ._-]/gu, '-').slice(0, 100) || 'poema';
      download(name + '.' + extension, title ? (extension === 'md' ? '# ' : '') + title + '\n\n' + text.value : text.value, mime + ';charset=utf-8');
    };
  }
  root.querySelector('#print-poem').onclick = () => {
    const print = document.createElement('article');
    print.className = 'poem-print';
    const heading = document.createElement('h1');
    heading.textContent = form.elements.title.value || 'Sem título';
    const body = document.createElement('p');
    body.textContent = text.value;
    print.append(heading, body);
    document.body.append(print);
    try { window.print(); } finally { print.remove(); }
  };
  bindWritingTools(root, { record, records, mutate, notify, form, change, afterRhyme: () => { if (compactLayout.matches) setRhymes(false); } });
  root.querySelector('#finalize').onclick = async event => {
    if (!confirm('Finalizar este poema? Para alterar o texto depois, você poderá criar uma cópia.')) return;
    form.inert = true;
    try { await save(true, true); } finally { form.inert = false; }
  };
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
    observer.disconnect();
    viewport?.removeEventListener('resize', fitViewport);
    viewport?.removeEventListener('scroll', fitViewport);
    document.body.style.removeProperty('--writing-keyboard');
    cleanupVoice?.();
    await save();
  };
}
