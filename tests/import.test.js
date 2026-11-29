import assert from 'node:assert/strict';
import { test } from 'node:test';
import 'fake-indexeddb/auto';
import { zipSync, strToU8 } from '../assets/vendor/fflate.mjs';
import { readPoemsZip } from '../src/import-poems.js';
import { poems } from '../src/data.js';

test('importador preserva texto, classifica as pastas e evita duplicatas', async () => {
  const verse = 'Primeiro verso\r\n\r\n  Outro verso.\r\n';
  const zip = zipSync({
    'CHICO PRETO/POEMAS COMPLETOS/A.txt': strToU8(verse),
    'CHICO PRETO/POEMAS EM CONSTRUÇÃO/B.txt': strToU8('Rascunho'),
    'CHICO PRETO/C.TXT': strToU8('Para revisar'),
    '__MACOSX/.oculto.txt': strToU8('Ignorar'),
    'imagem.jpg': new Uint8Array(2)
  });
  const records = await readPoemsZip(zip);
  assert.equal(records.length, 3);
  assert.deepEqual(records.map(p => [p.title, p.status, Boolean(p.archiveLocked)]), [
    ['A', 'finished', true], ['B', 'developing', false], ['C', 'draft', false]
  ]);
  assert.equal(records[0].content, verse);
  assert.equal(await poems.addMissing(records), 3);
  assert.equal(await poems.addMissing(await readPoemsZip(zip)), 0);
});
