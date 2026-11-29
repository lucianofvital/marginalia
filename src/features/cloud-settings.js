import { cloudClient } from '../cloud.js';
import { cloudEnabled, disableCloud, enableCloud, runCloudSync } from '../cloud-automation.js';
import { cloudConfig as config } from '../cloud-config.js';

export function bindCloud(root, refreshCloud) {
  const panel = root.querySelector('#cloud-panel');
  const auth = panel.querySelector('#cloud-auth');
  const status = panel.querySelector('#cloud-status');
  const sync = panel.querySelector('#cloud-sync');
  const logout = panel.querySelector('#cloud-logout');
  const conflicts = panel.querySelector('#cloud-conflicts');
  let active = false;
  let account;

  function session(user) {
    account = user;
    const enabled = user && cloudEnabled() === user.id;
    auth.hidden = Boolean(user);
    sync.hidden = logout.hidden = !user;
    sync.textContent = enabled ? 'Atualizar agora' : 'Ativar backup e sincronização';
    status.textContent = enabled ? 'Backup na nuvem ativado.' : user
      ? 'Ative o backup para guardar uma cópia dos seus poemas na nuvem.'
      : 'Entre com o e-mail e a senha da sua conta.';
  }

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

  panel.ontoggle = () => {
    if (!panel.open) return;
    run(async () => {
      const client = await cloudClient(config);
      const { data, error } = await client.auth.getSession();
      if (error && error.name !== 'AuthSessionMissingError') throw new Error('Não foi possível verificar a sessão. Tente abrir o painel novamente.');
      session(data?.session?.user);
    });
  };
  auth.onsubmit = event => {
    event.preventDefault();
    const email = auth.elements.email.value.trim();
    const password = auth.elements.password.value;
    auth.elements.password.value = '';
    run(async () => {
      const client = await cloudClient(config);
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw new Error('Não foi possível entrar. Verifique o e-mail, a senha e a confirmação no Supabase.');
      session(data.user);
    });
  };
  logout.onclick = () => run(async () => {
    const { error } = await (await cloudClient(config)).auth.signOut({ scope: 'local' });
    if (error) throw new Error('Não foi possível encerrar a sessão.');
    disableCloud();
    conflicts.replaceChildren();
    session(null);
  });
  sync.onclick = () => run(async () => {
    if (!account || !navigator.onLine) { status.textContent = 'Conecte-se à internet para sincronizar.'; return; }
    if (cloudEnabled() !== account.id && !confirm('Guardar uma cópia dos poemas deste dispositivo na sua conta e ativar a sincronização automática?')) return;
    conflicts.replaceChildren();
    status.textContent = 'Sincronizando poemas…';
    const client = await cloudClient(config);
    const result = await runCloudSync(client);
    enableCloud(account.id);
    sync.textContent = 'Atualizar agora';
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
