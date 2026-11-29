import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { syncDirection, syncPoems } from '../src/cloud.js';
import { newPoem, poems } from '../src/data.js';

test('edições concorrentes e desaparecimento remoto não sobrescrevem o acervo', () => {
  assert.equal(syncDirection('local', 'cloud', 'initial'), 'conflict');
  assert.equal(syncDirection('local', null, 'initial'), 'conflict');
  assert.equal(syncDirection('initial', 'cloud', 'initial'), 'pull');
  assert.equal(syncDirection('local', 'initial', 'initial'), 'push');
  assert.equal(syncDirection('same', 'same', null), 'same');
});

test('primeira sincronização envia autoria, recebe alterações e preserva as duas versões em conflito', async () => {
  const project = 'https://example.supabase.co';
  const owner = 'owner-test';
  const rows = new Map();
  const client = {
    auth: { getUser: async () => ({ data: { user: { id: owner } } }) },
    from: () => ({
      select: () => ({ eq: () => ({ order: () => ({ range: async () => ({ data: [...rows.values()] }) }) }) }),
      insert: fields => ({ select: async () => {
        const row = { ...fields, updated_at: fields.created_at, revision: 1 };
        rows.set(row.id, row);
        return { data: [row] };
      } }),
      update: fields => {
        const filters = {};
        const query = {
          eq: (name, value) => { filters[name] = value; return query; },
          select: async () => {
            assert.equal(filters.owner_id, owner);
            const previous = rows.get(filters.id);
            assert.equal(filters.revision, previous.revision);
            const row = { ...previous, ...fields, revision: previous.revision + 1 };
            rows.set(row.id, row);
            return { data: [row] };
          }
        };
        return query;
      }
    })
  };
  const poem = newPoem({ title: 'Meu poema', content: 'Verso A\n\n  Verso B' });
  await poems.addMissing([poem]);
  assert.equal((await syncPoems(client, project)).sent, 1);
  assert.equal(rows.size, 1);
  const remote = rows.get(poem.id);
  assert.equal(remote.content, poem.content);
  remote.content = 'Remoto\n  com recuo';
  remote.revision++;
  assert.equal((await syncPoems(client, project)).received, 1);
  const stored = (await poems.all()).find(item => item.id === poem.id);
  assert.equal(stored.content, remote.content);
  assert.equal((await poems.versions(poem.id))[0].content, poem.content);
  await poems.save(stored, { favorite: true });
  assert.equal((await syncPoems(client, project)).sent, 1);
  assert.equal(rows.get(poem.id).favorite, true);
  const changed = rows.get(poem.id);
  changed.content = 'Mudança remota posterior';
  await poems.save(stored, { content: 'Mudança local posterior' });
  const [conflict] = (await syncPoems(client, project)).conflicts;
  assert.equal(conflict.title, 'Meu poema');
  assert.equal(conflict.local.content, 'Mudança local posterior');
  assert.equal(conflict.remote.content, 'Mudança remota posterior');
  assert.equal(rows.get(poem.id).content, 'Mudança remota posterior');
  assert.equal((await poems.all()).find(item => item.id === poem.id).content, 'Mudança local posterior');
  await assert.rejects(syncPoems(client, 'https://different.supabase.co'), /ligado a outra conta/);
});
