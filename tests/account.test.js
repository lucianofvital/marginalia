import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

test('o retorno PKCE de recuperação abre a nova senha e remove o código da URL', async () => {
  const { window } = new JSDOM('<!doctype html>', { url: 'https://marginalia.test/marginalia/?code=sample' });
  const bindings = { window, document: window.document, location: window.location, history: window.history,
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, navigator: window.navigator };
  const previous = Object.fromEntries(Object.keys(bindings).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const [key, value] of Object.entries(bindings)) Object.defineProperty(globalThis, key, { value, configurable: true });
  try {
    const user = { id: '00000000-0000-4000-8000-000000000001' };
    window.supabase = { createClient: () => ({ auth: { async exchangeCodeForSession(code) {
      assert.equal(code, 'sample');
      return { data: { session: { user }, redirectType: 'PASSWORD_RECOVERY' } };
    } } }) };
    window.document.head.append = script => script.onload();
    const { currentAccount, isRecovering, clearRecovery, sessionKey } = await import('../src/account.js');
    assert.deepEqual(await currentAccount(), user);
    assert.equal(window.location.hash, '#entrar/nova-senha');
    assert.equal(window.location.search, '');
    assert.equal(isRecovering(), true);
    clearRecovery();
    assert.equal(isRecovering(), false);
    window.localStorage.setItem(sessionKey, JSON.stringify({ access_token: 'local-fixture', user }));
    await assert.doesNotReject(async () => assert.deepEqual(await currentAccount(), user));
  } finally {
    window.close();
    for (const [key, descriptor] of Object.entries(previous)) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
