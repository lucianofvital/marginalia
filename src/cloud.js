import { cloudState, newPoem, poems, statuses, notebookUserId } from './data.js';

const encoder = new TextEncoder();
let sdk;
let connection;

export async function cloudClient(config) {
  if (!sdk) sdk = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('../assets/vendor/supabase.min.js', import.meta.url);
    script.onload = () => resolve(window.supabase);
    script.onerror = () => { script.remove(); reject(new Error('Não foi possível carregar a conexão.')); };
    document.head.append(script);
  }).catch(error => { sdk = null; throw error; });
  if (connection?.config.apiKey === config.apiKey && connection.config.url === config.url) return connection.client;
  const library = await sdk;
  const client = library.createClient(config.url, config.apiKey, { auth: { detectSessionInUrl: false, flowType: 'pkce' } });
  connection = { config, client };
  return client;
}

function iso(value) {
  return value ? new Date(value).toISOString() : null;
}

function payload(poem) {
  return {
    title: poem.title, content: poem.content, tags: poem.tags, category: poem.category,
    status: poem.status, archive_locked: Boolean(poem.archiveLocked), favorite: poem.favorite,
    appearance: { theme: poem.appearance.theme, motionPreset: poem.appearance.motionPreset },
    deleted_at: iso(poem.deletedAt)
  };
}

function fromCloud(row) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(row.id) || !Object.hasOwn(statuses, row.status)) throw new Error('Registro remoto inválido.');
  return newPoem({
    id: row.id, title: row.title, content: row.content, excerpt: row.content.slice(0, 180),
    tags: row.tags, category: row.category, status: row.status, archiveLocked: row.archive_locked,
    favorite: row.favorite, createdAt: iso(row.created_at), updatedAt: iso(row.updated_at),
    deletedAt: iso(row.deleted_at), appearance: {
      theme: typeof row.appearance?.theme === 'string' ? row.appearance.theme : 'default',
      motionPreset: ['impact', 'breath', 'collage'].includes(row.appearance?.motionPreset) ? row.appearance.motionPreset : 'impact'
    }
  });
}

async function fingerprint(poem) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(JSON.stringify(payload(poem))));
  return Array.from(new Uint8Array(bytes), value => value.toString(16).padStart(2, '0')).join('');
}

export function syncDirection(local, remote, baseline) {
  if (local === remote) return 'same';
  if (!local) return 'pull';
  if (!remote) return baseline ? 'conflict' : 'create';
  if (local === baseline) return 'pull';
  if (remote === baseline) return 'push';
  return 'conflict';
}

export async function syncPoems(client, url, repository = poems, state = cloudState, { pushOnly = false, deferPull } = {}) {
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || !auth?.user) throw new Error('Entre novamente na sua conta para salvar seus poemas online.');
  const owner = auth.user.id;
  if (notebookUserId() && notebookUserId() !== owner) throw new Error('A sessão mudou. Reabra o caderno antes de sincronizar.');
  const identity = url + '/' + owner;
  const remote = new Map();
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from('poems').select('*').eq('owner_id', owner)
      .order('id').range(offset, offset + pageSize - 1);
    if (error) throw new Error('Não foi possível buscar os poemas da sua conta. Tente novamente em instantes.');
    for (const row of data) remote.set(row.id, row);
    if (data.length < pageSize) break;
  }

  if (!await state.bind(identity)) throw new Error('Este caderno está ligado a outra conta. Entre com a conta que você usava antes.');

  const local = new Map((await repository.all()).filter(poem => !poem.demo).map(poem => [poem.id, poem]));
  const result = { sent: 0, received: 0, conflicts: [], failed: 0, deferred: 0 };
  for (const id of new Set([...local.keys(), ...remote.keys()])) {
    const mine = local.get(id);
    const row = remote.get(id);
    const theirs = row ? fromCloud(row) : null;
    const [localHash, remoteHash, baseline] = await Promise.all([
      mine ? fingerprint(mine) : null, theirs ? fingerprint(theirs) : null, state.get(id)
    ]);
    const action = syncDirection(localHash, remoteHash, baseline);
    const title = mine?.title || theirs?.title || 'Sem título';
    if (action === 'conflict') {
      result.conflicts.push({ id, title, local: mine, remote: theirs });
      continue;
    }
    if (action === 'pull') {
      if (pushOnly || deferPull?.(id)) { result.deferred++; continue; }
      if (!await repository.applyCloud(theirs, mine)) {
        result.conflicts.push({ id, title, stale: true });
        continue;
      }
      result.received++;
    }
    if (action === 'create' || action === 'push') {
      const fields = payload(mine);
      const query = action === 'create'
        ? client.from('poems').insert({ ...fields, id, owner_id: owner, created_at: mine.createdAt })
        : client.from('poems').update(fields).eq('owner_id', owner).eq('id', id).eq('revision', row.revision);
      const { data, error } = await query.select('id');
      if (error || data.length !== 1) {
        if (error?.code === '23505' || !error) result.conflicts.push({ id, title, stale: true });
        else result.failed++;
        continue;
      }
      result.sent++;
    }
    await state.set(id, action === 'pull' ? remoteHash : localHash);
  }
  return result;
}
