import { reloadNotebook } from '../account.js';
import { cloudClient } from '../cloud.js';
import { runCloudSync } from '../cloud-automation.js';
import { cloudConfig as config } from '../cloud-config.js';

export function bindCloud(root, refreshCloud, account) {
  const panel = root.querySelector('#cloud-panel');
  const status = panel.querySelector('#cloud-status');
  const sync = panel.querySelector('#cloud-sync');
  const logout = panel.querySelector('#cloud-logout');
  const conflicts = panel.querySelector('#cloud-conflicts');
  let active = false;
  async function run(job) {
    if (active) return;
    active = true;
    const buttons = [...panel.querySelectorAll('button')];
    buttons.forEach(button => { button.disabled = true; });
    try { await job(); }
    catch (error) { status.textContent = error.message || 'Não foi possível concluir a operação.'; }
    finally {
      active = false;
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  if (!config.url || !config.apiKey) {
    status.textContent = 'A sincronização ainda não está disponível. Seu acervo continua neste dispositivo.';
    return;
  }

  if (!account) return;
  sync.hidden = logout.hidden = false;
  logout.onclick = () => run(async () => {
    const { error } = await (await cloudClient(config)).auth.signOut({ scope: 'local' });
    if (error) throw new Error('Não foi possível encerrar a sessão.');
    reloadNotebook();
  });
  sync.onclick = () => run(async () => {
    if (!account || !navigator.onLine) { status.textContent = 'Conecte-se à internet para sincronizar.'; return; }
    conflicts.replaceChildren();
    status.textContent = 'Sincronizando poemas…';
    const client = await cloudClient(config);
    const result = await runCloudSync(client);
    refreshCloud?.(result);
    status.textContent = `Enviados: ${result.sent}. Recebidos: ${result.received}. Divergências preservadas: ${result.conflicts.length}. Falhas: ${result.failed}.`;
    for (const conflict of result.conflicts) {
      const entry = document.createElement('li');
      const comparison = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = conflict.title;
      comparison.append(summary);
      if (conflict.stale) {
        const message = document.createElement('p');
        message.textContent = 'O poema mudou durante a sincronização. Clique em Atualizar agora para comparar as versões atuais.';
        comparison.append(message);
      } else {
        const versions = document.createElement('div');
        versions.className = 'conflict-versions';
        for (const [label, poem] of [['Neste dispositivo', conflict.local], ['Na nuvem', conflict.remote]]) {
          const section = document.createElement('section');
          const heading = document.createElement('h3');
          const title = document.createElement('strong');
          const text = document.createElement('p');
          heading.textContent = label;
          title.textContent = poem?.title || (poem ? 'Sem título' : 'Cópia ausente');
          text.textContent = poem?.content || '';
          section.append(heading, title, text);
          if (poem?.deletedAt) {
            const deleted = document.createElement('small');
            deleted.textContent = 'Na lixeira';
            section.append(deleted);
          }
          versions.append(section);
        }
        comparison.append(versions);
      }
      entry.append(comparison);
      conflicts.append(entry);
    }
  });
}
