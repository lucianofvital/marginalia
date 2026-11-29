import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { rhymeMatches } from '../src/rhymes.js';

const words = JSON.parse(gunzipSync(readFileSync(new URL('../assets/data/rimas-pt-br.json.gz', import.meta.url))));

test('rimas fonéticas distinguem abertura da vogal tônica e incluem fala popular', () => {
  const saudade = rhymeMatches('Saudade?', words);
  assert.ok(saudade.exact.includes('cidade'));
  assert.ok(saudade.exact.includes('irmandade'));
  const role = rhymeMatches('rolê', words);
  assert.ok(role.exact.includes('você'));
  assert.ok(role.near.includes('café'));
  assert.ok(!role.exact.includes('café'));
  assert.ok(rhymeMatches('oxente', words).exact.includes('gente'));
  assert.ok(rhymeMatches('perifa', words).exact.includes('tarifa'));
  assert.equal(rhymeMatches('escrevivênciainexistente', words).found, false);
});

test('a busca por vogais pode mostrar sons com consoantes diferentes e preservar o filtro de ritmo', () => {
  const sample = { exemplo: 'e d u', modelo: 'e d u', aceno: 'e n u', apego: 'E g u', adeus: 'e w s', sapato: 'a t u' };
  const result = rhymeMatches('Exemplo!', sample, 18, { includeAssonance: true, rhythm: 'same' });
  assert.deepEqual(result.exact, ['modelo']);
  assert.deepEqual(result.assonance, ['aceno', 'apego']);
  assert.equal(result.near.includes('adeus'), false);
  assert.equal(result.assonance.includes('sapato'), false);
  assert.deepEqual(rhymeMatches('adeus', sample, 18, { rhythm: 'extended' }).exact, []);
});
