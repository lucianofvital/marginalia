import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { JSDOM, VirtualConsole } from 'jsdom';

test('criação, edição, releitura, busca, favoritos, lixeira e palco pelas rotas da aplicação', async () => {
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error));
  console.on('error', error => errors.push(error));
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const dom = new JSDOM(html, { url: 'https://marginalia.test/', pretendToBeVisual: true, virtualConsole: console });
  const { window } = dom;
  const { document, location } = window;
  const bindings = {
    window, document, location, navigator: window.navigator, history: window.history,
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, FormData: window.FormData,
    AbortController: window.AbortController, confirm: () => true, console: window.console,
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
    matchMedia: () => ({ matches: false, addEventListener() {} })
  };
  window.scrollTo = () => {};
  const originals = Object.fromEntries(Object.keys(bindings).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(bindings)) Object.defineProperty(globalThis, key, { value, configurable: true });
  const $ = selector => document.querySelector(selector);
  const wait = async predicate => {
    for (let i = 0; i < 160; i++) {
      if (predicate()) return;
      await delay(15);
    }
    assert.fail('A interface não chegou ao estado esperado. ' + $('#main').textContent.slice(0, 450));
  };
  const input = (selector, value) => {
    const element = $(selector);
    element.value = value;
    element.dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  const open = async (hash, selector) => {
    location.hash = hash;
    await wait(() => $(selector));
  };
  try {
    await import('../src/app.js');
    await wait(() => $('#poem-content'));
    assert.equal($('#poem-content').value, '');
    assert.equal($('.feature'), null);
    assert.equal($('.topbar #install-open'), null);
    assert.equal($('#install-invite').hidden, true);
    assert.equal($('#privacy-note').hidden, false);
    $('#privacy-ok').click();
    assert.equal($('#privacy-note').hidden, true);
    await open('#privacidade', '.privacy-page');
    assert.match($('.privacy-page').textContent, /O que o navegador guarda/);
    assert.match($('.privacy-page').textContent, /Baixar cópia do caderno/);
    assert.doesNotMatch($('.privacy-page').textContent, /Supabase|GitHub Pages|JSON/);
    assert.equal($('#account-label').textContent, 'Visitante');
    assert.equal($('#account-entry').getAttribute('href'), '#entrar');
    await open('#entrar', '#login-status');
    assert.ok(document.querySelector('input[type="password"]'));
    assert.equal($('#login-google'), null);
    await open('#entrar/recuperar', '.login-form:not(:has(input[name=password]))');
    assert.match($('#main').textContent, /Enviar link/);
    await open('#criar', '#poem-content');
    input('#poem-title', 'Um título sem texto');
    input('#poem-content', '   ');
    $('#writing').requestSubmit();
    await open('#acervo', '#query');
    assert.equal(document.querySelectorAll('#results .poem-card').length, 0);
    await open('#inicio', '#quick');
    input('#quick-content', 'Escrevo sobre memória.');
    $('#quick').requestSubmit();
    await wait(() => $('#poem-content'));
    assert.equal($('#poem-content').value, 'Escrevo sobre memória.');
    const content = 'Escrevo sobre memória.\n\n  Duas margens.';
    input('#poem-title', 'Um poema de teste');
    input('#poem-content', content);
    input('[name="category"]', 'Recife');
    input('[name="tags"]', 'rua, memória, rua');
    await wait(() => location.hash.startsWith('#criar/') && !$('#read-link').hidden);
    const poemId = location.hash.split('/')[1];
    assert.match($('#counts').textContent, /2 versos · 2 estrofes/);
    assert.equal($('.install-slot #install-invite').hidden, false);
    $('#install-dismiss').focus();
    $('#install-dismiss').click();
    assert.equal($('#install-invite').hidden, true);
    assert.equal(document.activeElement.id, 'poem-content');
    await open('#inicio', '#quick');
    assert.match($('.home-resume').textContent, /Um poema de teste/);
    assert.equal($('.home-resume .primary').getAttribute('href'), '#criar/' + poemId);
    input('#home-query', 'MEMORIA');
    $('#home-search').requestSubmit();
    await wait(() => $('#query'));
    assert.equal($('#query').value, 'MEMORIA');
    assert.equal(document.querySelectorAll('.archive-tools select').length, 1);
    assert.ok($('#results [data-poem="' + poemId + '"]'));
    await open('#criar/' + poemId, '#poem-content');
    assert.equal($('#poem-content').value, content);
    const edited = content + '\nVerso único.';
    input('#poem-content', edited);
    $('#writing').requestSubmit();
    await wait(() => $('#save-state').textContent === 'Salvo neste dispositivo');
    assert.equal($('.install-slot #install-invite'), null);
    await open('#acervo', '#query');
    input('#query', 'VERSO UNICO');
    assert.equal(document.querySelectorAll('#results .poem-card').length, 1);
    assert.match($('#results').textContent, /Um poema de teste/);
    $('#results [data-star]').click();
    await wait(() => $('#results [data-star]').getAttribute('aria-pressed') === 'true');
    input('#query', 'MEMORIA');
    assert.equal($('#results [data-poem="' + poemId + '"] [data-star]').getAttribute('aria-pressed'), 'true');
    await open('#ler/' + poemId, '.reader');
    assert.equal($('.poetry').textContent, edited);
    assert.match($('.tags').textContent, /#memória/);
    await open('#ensaio/' + poemId, '.live-stage:not([hidden])');
    assert.match($('.stage-verses').textContent, /oculto/);
    $('#stage-play').click();
    assert.equal($('.stage-verses').textContent, edited.split('\n')[0]);
    await open('#perfil', '#cloud-panel');
    await open('#palco/' + poemId, '.live-stage:not([hidden])');
    assert.equal($('.stage-verses').textContent, edited);
    $('#stage-mode').value = 'verse';
    $('#stage-mode').dispatchEvent(new window.Event('change'));
    assert.equal($('.stage-verses').textContent, edited.split('\n')[0]);
    $('#stage-close').click();
    assert.equal($('.live-stage').hidden, true);
    $('#repertoire').open = true;
    input('.repertoire-form [name="name"]', 'Repertório de teste');
    $('.repertoire-poems [value="' + poemId + '"]').click();
    $('.repertoire-form').requestSubmit();
    await wait(() => [...$('#stage-list').options].some(option => option.label === 'Repertório de teste'));
    assert.equal($('#stage-poem').value, poemId);
    assert.equal($('#stage-poem').options.length, 1);
    await open('#ler/' + poemId, '#delete-poem');
    $('#delete-poem').click();
    await wait(() => $('[data-restore]'));
    $('[data-restore]').click();
    await wait(() => ! $('[data-restore]'));
    const { backup, poems, newPoem } = await import('../src/data.js');
    const { validateBackup } = await import('../src/backup.js');
    assert.ok((await poems.versions(poemId)).some(version => version.content.startsWith('Escrevo')));
    const data = await backup.export();
    assert.equal(validateBackup(data), true);
    assert.deepEqual(data.setlists[0].poemIds, [poemId]);
    assert.equal(validateBackup({ ...data, poems: [...data.poems, data.poems[0]] }), false);
    const added = newPoem({ title: '<img onerror="alert(1)">', content: 'Verso importado' });
    const imported = { ...data, poems: [...data.poems, added], settings: { theme: 'light', motion: 'off' } };
    assert.equal(validateBackup(imported), true);
    await backup.restore(imported);
    await open('#ler/' + added.id, '.reader img, .reader h1');
    assert.equal($('.reader h1').textContent, added.title);
    assert.equal($('.reader img'), null);
    await backup.restore(data, true);
    assert.equal((await poems.all()).some(item => item.id === added.id), false);
    await open('#criar/' + poemId, '#finalize');
    input('#fragment-input', 'Uma ideia para amanhã.');
    $('#capture-fragment').requestSubmit();
    await wait(() => $('#fragment-bank').textContent.includes('Uma ideia para amanhã.'));
    $('#finalize').click();
    await wait(() => $('#copy-poem'));
    assert.equal($('.poetry').textContent, edited);
    assert.equal($('#publication').hidden, false);
    assert.equal((await poems.all()).find(poem => poem.id === poemId).archiveLocked, true);
    await open('#criar/' + poemId, '.empty');
    assert.match($('.empty').textContent, /Arquivo autoral/);
    await open('#design', '#studio-source');
    assert.ok([...$('#studio-source').options].some(option => option.value === poemId));
    assert.match($('#main').textContent, /Minhas peças/);
    await open('#criar', '#poem-content');
    assert.equal($('.install-slot #install-invite'), null);
    input('#poem-content', 'Outro verso de teste.');
    $('#writing').requestSubmit();
    await wait(() => $('.install-slot #install-invite:not([hidden])'));
    await open('#palavras', '#personal-words');
    input('#personal-words input', 'aperreio');
    $('#personal-words').requestSubmit();
    assert.match($('#saved-words').textContent, /aperreio/);
    await open('#colecoes', '#collections');
    await wait(() => !$('#collections button').disabled);
    input('#collections [name=name]', 'Zine de teste');
    $('#collections [name=poem]').click();
    $('#collections').requestSubmit();
    await wait(() => !$('#collection-export').hidden);
    assert.match($('#collections select').selectedOptions[0].textContent, /Zine de teste/);
    assert.deepEqual(errors, []);
  } finally {
    dom.window.close();
    for (const [key, descriptor] of Object.entries(originals)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
