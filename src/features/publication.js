import { cloudClient } from '../cloud.js';
import { cloudConfig } from '../cloud-config.js';

export function bindPublication(root, poem, notify) {
  const panel = root.querySelector('#publication');
  if (!panel) return;
  const publish = panel.querySelector('[data-publish]');
  const unpublish = panel.querySelector('[data-unpublish]');
  const status = panel.querySelector('[role=status]');
  const publicLink = panel.querySelector('[data-public-link]');
  publicLink.href = './publico.html#' + encodeURIComponent(poem.id);
  panel.querySelector('[data-public-title]').textContent = poem.title || 'Sem título';
  panel.querySelector('[data-public-content]').textContent = poem.content;
  let client;

  async function refresh() {
    const result = await client.from('published_poems').select('id').eq('id', poem.id).maybeSingle();
    if (result.error) throw new Error('A página pública ainda precisa ser configurada no Supabase.');
    publish.hidden = false;
    publish.textContent = result.data ? 'Atualizar versão pública' : 'Publicar poema';
    unpublish.hidden = publicLink.hidden = !result.data;
    status.textContent = result.data ? 'Há uma versão publicada deste poema.' : 'Este poema está privado.';
  }

  panel.ontoggle = async () => {
    if (!panel.open) return;
    status.textContent = 'Verificando publicação…';
    try {
      client = await cloudClient(cloudConfig);
      const { data } = await client.auth.getSession();
      if (!data.session) throw new Error('Entre com sua conta no Perfil para publicar.');
      const allowed = await client.rpc('marginalia_can_publish');
      if (allowed.error || allowed.data !== true) throw new Error('A publicação ainda precisa ser habilitada para a conta do autor.');
      await refresh();
    } catch (error) { status.textContent = error.message; publish.hidden = unpublish.hidden = publicLink.hidden = true; }
  };

  async function update(button, message, action) {
    if (!confirm(message)) return;
    publish.disabled = unpublish.disabled = true;
    try {
      const { data, error } = await action();
      if (error || data.length !== 1) throw new Error();
      await refresh();
      button.focus();
    } catch { notify('Não foi possível alterar a publicação. Confira sua conta e a conexão.'); }
    finally { publish.disabled = unpublish.disabled = false; }
  }
  publish.onclick = () => update(publish, 'Tornar o título e o texto deste poema visíveis na página pública?', () =>
    client.from('published_poems').upsert({
      id: poem.id, title: poem.title, content: poem.content, published_at: new Date().toISOString()
    }).select('id'));
  unpublish.onclick = () => update(unpublish, 'Retirar este poema da página pública? Seu original continuará no caderno.', () =>
    client.from('published_poems').delete().eq('id', poem.id).select('id'));
}
