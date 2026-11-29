import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import vm from 'node:vm';

test('cache inicial completo e navegação offline em um subdiretório', async () => {
  const root = new URL('../', import.meta.url);
  const worker = await readFile(new URL('sw.js', root), 'utf8');
  const scope = 'https://example.test/marginalia/';
  const listeners = {};
  const contents = new Map();
  const cache = {
    async addAll(requests) {
      await Promise.all(requests.map(async request => {
        const pathname = new URL(request.url).pathname.replace('/marginalia/', '');
        contents.set(request.url, await readFile(new URL(pathname, root)));
      }));
    },
    match: request => contents.get(request.url || request)
  };
  const deleted = [];
  const other = 'marginalia:/another/:v1';
  vm.runInNewContext(worker, {
    URL, Request, self: {
      registration: { scope },
      clients: { claim: async () => {} },
      addEventListener: (name, callback) => { listeners[name] = callback; }
    },
    fetch: () => Promise.reject(new Error('Sem conexão')),
    caches: {
      open: async () => cache,
      keys: async () => [other, 'marginalia:/marginalia/:v0'],
      delete: async key => deleted.push(key)
    }
  });
  const lifecycle = name => new Promise(resolve => listeners[name]({ waitUntil: resolve }));
  await lifecycle('install');
  await lifecycle('activate');
  assert.deepEqual(deleted, ['marginalia:/marginalia/:v0']);
  const offline = (path, mode) => new Promise(resolve => listeners.fetch({
    request: { method: 'GET', mode, url: new URL(path, scope).href }, respondWith: resolve
  }));
  assert.match(String(await offline('#palco', 'navigate')), /<title>Marginalia/);
  for (const path of ['src/features/stage.js', 'src/features/editor.js', 'assets/vendor/Flip.min.js']) assert.ok((await offline(path, 'cors')).length);
  const manifest = JSON.parse(await cache.match(scope + 'manifest.webmanifest'));
  for (const item of manifest.icons) assert.ok(cache.match(new URL(item.src, scope).href));
});

test('servidor HTTP local entrega shell, manifesto e worker', async () => {
  const { spawn } = await import('node:child_process');
  const { once } = await import('node:events');
  const server = spawn('python3', ['-u', '-m', 'http.server', '--bind', '127.0.0.1', '0'], {
    cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    const [banner] = await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(([code]) => { throw new Error('Servidor de teste encerrou: ' + code); })
    ]);
    const port = String(banner).match(/port (\d+)/)?.[1];
    assert.ok(port);
    const base = 'http://127.0.0.1:' + port;
    const [page, manifest, worker] = await Promise.all(['/', '/manifest.webmanifest', '/sw.js'].map(path => fetch(base + path)));
    assert.equal(page.status, 200);
    assert.match(await page.text(), /src\/app\.js/);
    assert.equal((await manifest.json()).start_url, './#inicio');
    assert.match(await worker.text(), /addEventListener\('install'/);
  } finally {
    server.kill();
  }
});
