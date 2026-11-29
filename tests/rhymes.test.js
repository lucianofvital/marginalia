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
