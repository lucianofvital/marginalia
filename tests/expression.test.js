import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import 'fake-indexeddb/auto';
import { expression } from '../src/features/expression.js';

test('os presets usam os versos originais e os controles acionam a linha do tempo', async () => {
  const dom = new JSDOM('<main></main>', { runScripts: 'outside-only', pretendToBeVisual: true });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  try {
    const source = await readFile(new URL('../assets/vendor/gsap.min.js', import.meta.url), 'utf8');
    window.eval(source);
    const root = document.querySelector('main');
    const poem = { id: 'teste', title: 'Teste', content: 'Um verso\n\n  Outro verso' };
    const cleanup = expression(root, { poem, reduced: false });
    const $ = selector => root.querySelector(selector);
    for (const preset of ['impact', 'breath', 'collage']) {
      $('#preset').value = preset;
      $('#preset').dispatchEvent(new window.Event('change'));
      assert.equal($('.expression-page').dataset.preset, preset);
      assert.equal($('.expression-lines').lastElementChild.textContent, '  Outro verso');
      $('#play-expression').click();
      assert.equal($('#play-expression').textContent, 'Pausar');
      await new Promise(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)));
      $('#play-expression').click();
      assert.equal($('#play-expression').textContent, 'Retomar');
      $('#reset-expression').click();
      assert.equal($('#play-expression').textContent, 'Pausar');
    }
    cleanup();
    expression(root, { poem, reduced: true });
    assert.equal($('#play-expression'), null);
    assert.equal($('.expression-lines').firstElementChild.textContent, 'Um verso');
  } finally {
    dom.window.gsap?.ticker.sleep();
    dom.window.close();
    delete globalThis.window;
    delete globalThis.document;
  }
});
