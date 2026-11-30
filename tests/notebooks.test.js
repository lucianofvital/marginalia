import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cloudState, guestPoems, newPoem, notebookKey, poems, recordings, useNotebook } from '../src/data.js';

test('migra caderno anterior vinculado só para seu dono e isola visitante e outra conta', async () => {
  const project = 'https://example.supabase.co';
  const owner = { id: 'original' };
  const another = { id: 'outra-conta' };
  const original = newPoem({ title: 'Legado', content: 'Poema do dono' });
  await poems.save(original);
  await cloudState.bind(project + '/' + owner.id);
  await cloudState.set(original.id, 'revisão-base');
  await new Promise((resolve, reject) => {
    const request = indexedDB.open('marginalia', 1);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('settings', 'readwrite');
      tx.objectStore('settings').put(new Blob(['audio anterior'], { type: 'audio/wav' }), 'recording/' + original.id);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
    request.onerror = () => reject(request.error);
  });

  await useNotebook(null, project);
  assert.deepEqual(await poems.all(), []);
  assert.deepEqual(await recordings.get(original.id), []);
  const guestKey = notebookKey('marginalia-editor');
  const guest = newPoem({ title: 'Visitante', content: 'Rascunho local' });
  await poems.save(guest);

  await useNotebook(another, project);
  assert.deepEqual(await poems.all(), []);
  assert.deepEqual(await recordings.get(original.id), []);
  assert.notEqual(notebookKey('marginalia-editor'), guestKey);
  assert.deepEqual((await guestPoems()).map(poem => poem.id), [guest.id]);

  await useNotebook(owner, project);
  assert.deepEqual((await poems.all()).map(poem => poem.id), [original.id]);
  assert.equal(await cloudState.get(original.id), 'revisão-base');
  const [legacy] = await recordings.get(original.id);
  assert.equal(await legacy.audio.text(), 'audio anterior');
  await Promise.all([
    recordings.add(original.id, { id: 'take-1', audio: new Blob(['primeira']) }),
    recordings.add(original.id, { id: 'take-2', audio: new Blob(['segunda']) })
  ]);
  assert.deepEqual((await recordings.get(original.id)).map(take => take.id), ['legacy', 'take-1', 'take-2']);
  assert.deepEqual((await recordings.remove(original.id, 'take-1')).map(take => take.id), ['legacy', 'take-2']);
  await poems.save(original, { content: 'Edição atual' });

  await useNotebook(null, project);
  assert.deepEqual((await poems.all()).map(poem => poem.id), [guest.id]);
  await useNotebook(owner, project);
  assert.equal((await poems.all())[0].content, 'Edição atual');
});
