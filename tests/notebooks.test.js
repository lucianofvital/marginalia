import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cloudState, guestPoems, newPoem, notebookKey, poems, useNotebook } from '../src/data.js';

test('migra caderno anterior vinculado só para seu dono e isola visitante e outra conta', async () => {
  const project = 'https://example.supabase.co';
  const owner = { id: 'original' };
  const another = { id: 'outra-conta' };
  const original = newPoem({ title: 'Legado', content: 'Poema do dono' });
  await poems.save(original);
  await cloudState.bind(project + '/' + owner.id);
  await cloudState.set(original.id, 'revisão-base');

  await useNotebook(null, project);
  assert.deepEqual(await poems.all(), []);
  const guestKey = notebookKey('marginalia-editor');
  const guest = newPoem({ title: 'Visitante', content: 'Rascunho local' });
  await poems.save(guest);

  await useNotebook(another, project);
  assert.deepEqual(await poems.all(), []);
  assert.notEqual(notebookKey('marginalia-editor'), guestKey);
  assert.deepEqual((await guestPoems()).map(poem => poem.id), [guest.id]);

  await useNotebook(owner, project);
  assert.deepEqual((await poems.all()).map(poem => poem.id), [original.id]);
  assert.equal(await cloudState.get(original.id), 'revisão-base');
  await poems.save(original, { content: 'Edição atual' });

  await useNotebook(null, project);
  assert.deepEqual((await poems.all()).map(poem => poem.id), [guest.id]);
  await useNotebook(owner, project);
  assert.equal((await poems.all())[0].content, 'Edição atual');
});
