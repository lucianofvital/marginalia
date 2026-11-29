import assert from 'node:assert/strict';
import { test } from 'node:test';
import 'fake-indexeddb/auto';
import { paginateStanzas } from '../src/features/design.js';

test('carrossel mantém estrofes juntas quando cabem em uma página', () => {
  const lines = stanza => stanza.split('\n');
  assert.deepEqual(paginateStanzas('A\nB\n\nC\nD\n\nE', 4, lines), [['A', 'B'], ['C', 'D', '', 'E']]);
  assert.deepEqual(paginateStanzas('A\nB\nC\nD', 3, lines), [['A', 'B', 'C'], ['D']]);
});
