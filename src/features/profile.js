import { bindCloud } from './cloud-settings.js';
import { bindImport } from './import-library.js';
import { backup, poems } from '../data.js';
import { validateBackup } from '../backup.js';
import { download, header, options } from '../ui.js';
export function profile(root, { preferences, changeSettings, notify, reload }) {
  root.innerHTML = `${header('ESPAÇO PESSOAL', 'Perfil<span>.</span>')}
    <div class="profile-id"><span class="avatar">CP</span><div><h2>Chico Preto</h2><p>Recife · Poesia, arte e rua</p></div></div>
    <section class="settings-block"><h2>Aparência</h2><div class="filter-row">
    <label>Tema<select id="pref-theme">${options({ dark: 'Carvão', light: 'Papel' }, preferences.theme)}</select></label>
    <label>Movimento<select id="pref-motion">${options({ system: 'Padrão do sistema', subtle: 'Sutil', off: 'Desativado' }, preferences.motion)}</select></label>
    </div></section>
    <section class="settings-block"><h2>Acervo e backup</h2><p>Seus textos ficam neste navegador. Você pode sincronizar os poemas com sua conta do Supabase e guardar uma cópia do acervo em JSON.</p>
    <div class="actions"><button class="primary" id="export-backup">Exportar JSON</button><button class="secondary" id="import-backup">Importar JSON</button><button class="text-button" id="replace-backup">Restaurar cópia</button><input id="backup-file" type="file" accept=".json,application/json" hidden></div></section>
    <details class="settings-block" id="cloud-panel"><summary>Sincronização com Supabase</summary>
    <p>Sincronize os poemas, favoritos e a lixeira. Repertórios, preferências e histórico de versões ficam neste navegador.</p>
    <form id="cloud-project" class="repertoire-form">
      <label>Project URL<input type="url" name="url" placeholder="https://seu-projeto.supabase.co" required></label>
      <label>Publishable key<input name="apiKey" placeholder="sb_publishable_…" autocomplete="off" required></label>
      <button class="secondary" type="submit">Salvar conexão</button>
    </form>
    <form id="cloud-auth" class="repertoire-form" hidden>
      <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
      <label>Senha<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="secondary" type="submit">Entrar no Supabase</button>
    </form>
    <div class="actions"><button class="primary" id="cloud-sync" hidden>Sincronizar poemas</button><button class="secondary" id="cloud-logout" hidden>Sair do Supabase</button></div>
    <p id="cloud-status" role="status"></p><ul id="cloud-conflicts"></ul></details>
    <section class="settings-block"><h2>Importar poemas TXT</h2><p>Escolha um ZIP. As pastas Poemas completos e Poemas em construção classificam a importação. Os demais entram como rascunhos para classificar.</p>
    <button class="primary" id="import-txt">Selecionar ZIP</button><input type="file" id="zip-file" accept=".zip,application/zip" hidden><div id="zip-review" hidden></div></section>
    <section class="settings-block"><h2>Conteúdo demonstrativo</h2><p>Os poemas de demonstração são fictícios. Ao editar um deles, sua versão passa a fazer parte do seu acervo.</p>
    <button class="secondary" id="clear-demo">Remover demonstrações</button></section>`;
  bindImport(root, notify);
  bindCloud(root);
  const $ = selector => root.querySelector(selector);
  $('#pref-theme').onchange = event => changeSettings({ theme: event.target.value });
  $('#pref-motion').onchange = event => changeSettings({ motion: event.target.value });
  $('#export-backup').onclick = async () => {
    try { download(`marginalia-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(await backup.export(), null, 2), 'application/json'); }
    catch { notify('Não foi possível exportar o acervo.'); }
  };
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
          if (key === 'marginalia-editor' || key.startsWith('marginalia-editor/')) localStorage.removeItem(key);
        }
        sessionStorage.removeItem('marginalia-quick');
      }
      await reload();
      notify('Backup importado.');
    } catch { notify('O arquivo é inválido ou não foi possível importar o backup.'); }
    finally { input.value = ''; }
  };
  $('#clear-demo').onclick = async () => {
    if (!confirm('Remover os poemas fictícios de demonstração?')) return;
    try { await poems.clearDemo(); await reload(); notify('Demonstrações removidas.'); }
    catch { notify('Não foi possível remover as demonstrações.'); }
  };
}
