import { bindCloud } from './cloud-settings.js';
import { bindImport } from './import-library.js';
import { backup, guestPoems, notebookKey, poems, themes } from '../data.js';
import { validateBackup } from '../backup.js';
import { download, esc, header, options } from '../ui.js';
export function profile(root, { preferences, changeSettings, notify, reload, refreshCloud, queueCloud, account }) {
  root.innerHTML = `${header('ESPAÇO PESSOAL', 'Perfil<span>.</span>')}
    <section class="settings-block" id="cloud-panel"><h2>Conta</h2>
    ${account ? `<p>${esc(account.email || 'Conta conectada')}</p><div class="actions"><button class="secondary" id="cloud-sync">Atualizar agora</button><button class="text-button" id="cloud-logout">Sair</button></div>`
    : '<p>Seu caderno de visitante fica neste dispositivo.</p><a class="primary" href="#entrar">Entrar</a>'}
    <p id="cloud-status" role="status"></p><ul id="cloud-conflicts"></ul></section>
    <details class="settings-block profile-tools" id="profile-files"><summary>Importar e exportar</summary>
    <div class="actions"><button class="primary" id="import-txt">Importar ZIP</button><button class="secondary" id="export-backup">Baixar cópia do caderno</button><button class="secondary" id="import-backup">Importar cópia</button><button class="text-button" id="replace-backup">Restaurar cópia</button></div>
    <input type="file" id="zip-file" accept=".zip,application/zip" hidden><div id="zip-review" hidden></div>
    <p class="muted">Guarde uma cópia fora do navegador. As artes do Estúdio podem ser baixadas no próprio Estúdio.</p>
    <button class="text-button" id="keep-storage" type="button" hidden>Pedir ao navegador para manter meus dados</button>
    <p id="keep-storage-status" role="status"></p>
    <input id="backup-file" type="file" accept=".json,application/json" hidden>
    ${account ? '<button class="secondary" id="copy-guest" hidden>Trazer poemas de visitante</button>' : ''}
    </details>
    <details class="settings-block profile-tools"><summary>Aparência</summary><div class="filter-row">
    <label>Tema<select id="pref-theme">${options(themes, preferences.theme)}</select></label>
    <label>Tipografia dos versos<select id="pref-readingFont">${options({ serif: 'Literária', sans: 'Sem serifa' }, preferences.readingFont)}</select></label>
    <label>Tamanho dos versos<select id="pref-readingSize">${options({ regular: 'Padrão', large: 'Grande' }, preferences.readingSize)}</select></label>
    <label>Espaço entre versos<select id="pref-readingSpace">${options({ regular: 'Padrão', wide: 'Amplo' }, preferences.readingSpace)}</select></label>
    <label>Abrir o aplicativo em<select id="pref-startPage">${options({ criar: 'Escrever', inicio: 'Início' }, preferences.startPage)}</select></label>
    <label>Movimento<select id="pref-motion">${options({ system: 'Padrão do sistema', subtle: 'Sutil', off: 'Desativado' }, preferences.motion)}</select></label>
    </div></details>`;
  bindImport(root, notify, queueCloud);
  bindCloud(root, refreshCloud, account);
  const $ = selector => root.querySelector(selector);
  $('#pref-theme').onchange = event => changeSettings({ theme: event.target.value });
  for (const key of ['readingFont', 'readingSize', 'readingSpace', 'startPage']) {
    $('#pref-' + key).onchange = event => changeSettings({ [key]: event.target.value });
  }
  $('#pref-motion').onchange = event => changeSettings({ motion: event.target.value });
  $('#export-backup').onclick = async () => {
    try { download(`marginalia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await backup.export(), null, 2), 'application/json'); }
    catch { notify('Não foi possível exportar o acervo.'); }
  };
  const keep = $('#keep-storage');
  if (navigator.storage?.persist) {
    const status = $('#keep-storage-status');
    keep.hidden = false;
    keep.onclick = async () => {
      keep.disabled = true;
      try {
        status.textContent = await navigator.storage.persist()
          ? 'O navegador vai manter os dados ao liberar espaço. Se você apagar os dados do site, eles ainda podem ser perdidos.'
          : 'O navegador não garantiu essa proteção. Você pode baixar uma cópia do caderno.';
      } catch {
        status.textContent = 'Não foi possível pedir essa proteção. Você pode baixar uma cópia do caderno.';
      } finally { keep.disabled = false; }
    };
  }
  const input = $('#backup-file');
  let replace = false;
  $('#import-backup').onclick = () => { replace = false; input.click(); };
  $('#replace-backup').onclick = () => { replace = true; input.click(); };
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error();
      const data = JSON.parse(await file.text());
      if (!validateBackup(data)) throw new Error();
      const confirmation = replace
        ? 'Substituir acervo, lixeira, versões, repertórios e preferências pela cópia selecionada? Os registros atuais serão substituídos.'
        : 'Importar os registros ausentes e aplicar as preferências da cópia? Poemas com o mesmo identificador serão preservados.';
      if (!confirm(confirmation)) return;
      await backup.restore(data, replace);
      if (replace) {
        for (const key of Object.keys(localStorage)) {
          if (key === notebookKey('marginalia-editor') || key.startsWith(notebookKey('marginalia-editor/'))) localStorage.removeItem(key);
        }
        sessionStorage.removeItem(notebookKey('marginalia-quick'));
      }
      await reload();
      notify('Backup importado.');
      queueCloud?.();
    } catch { notify('O arquivo é inválido ou não foi possível importar o backup.'); }
    finally { input.value = ''; }
  };
  const transfer = $('#copy-guest');
  if (transfer) {
    guestPoems().then(records => { if (transfer.isConnected) transfer.hidden = !records.length; }).catch(() => {});
    transfer.onclick = async () => {
      if (!confirm('Copiar os poemas do modo visitante para esta conta e salvá-los na nuvem?')) return;
      transfer.disabled = true;
      try {
        const count = await poems.addMissing(await guestPoems());
        notify(count ? `${count} poemas copiados para sua conta.` : 'Os poemas já estão nesta conta.');
        queueCloud?.();
      } catch { notify('Não foi possível copiar os poemas.'); }
      finally { transfer.disabled = false; }
    };
  }
}
