const essentials = [
  "./index.html",
  "./publico.html",
  "./src/public-author.js",
  "./src/features/publication.js",
  "./src/cloud.js",
  "./src/account.js",
  "./src/install.js",
  "./src/features/privacy.js",
  "./src/rhymes.js",
  "./src/features/word-lab.js",
  "./src/features/voice.js",
  "./src/features/collections.js",
  "./assets/data/rimas-pt-br.json.gz",
  "./src/features/login.js",
  "./src/cloud-automation.js",
  "./src/cloud-config.js",
  "./src/features/cloud-settings.js",
  "./assets/vendor/supabase.min.js",
  "./src/import-poems.js",
  "./src/features/import-library.js",
  "./assets/vendor/fflate.mjs",
  "./manifest.webmanifest",
  "./src/app.js",
  "./src/backup.js",
  "./src/data.js",
  "./src/features/editor.js",
  "./src/features/design.js",
  "./src/features/studio-media.js",
  "./src/features/writing-tools.js",
  "./src/features/expression.js",
  "./src/features/library.js",
  "./src/features/profile.js",
  "./src/features/stage.js",
  "./src/motion.js",
  "./src/presets/breath.js",
  "./src/presets/collage.js",
  "./src/presets/impact.js",
  "./src/router.js",
  "./src/ui.js",
  "./src/fonts.css",
  "./src/style.css",
  "./assets/vendor/Flip.min.js",
  "./assets/vendor/gsap.min.js",
  "./assets/mark.svg",
  "./assets/print.svg",
  "./assets/mark-192.png",
  "./assets/mark-512.png",
  "./assets/fonts/HTxwL3I-JCGChYJ8VI-L6OO_au7B46r2z3bWuQ.woff2",
  "./assets/fonts/HTxwL3I-JCGChYJ8VI-L6OO_au7B47b1z3bWuQ.woff2",
  "./assets/fonts/HTxwL3I-JCGChYJ8VI-L6OO_au7B4873z3bWuQ.woff2",
  "./assets/fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtK.woff2",
  "./assets/fonts/pxiTypc9vsFDm051Uf6KVwgkfoSxQ0GsQv8ToedPibnr0SZe1Q.woff2"
];

const base = new URL(self.registration.scope);
const prefix = `marginalia:${base.pathname}:`;
const cacheName = prefix + 'v20';
const shell = new URL('index.html', base).href;
const urls = new Set(essentials.map(path => new URL(path, base).href));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(essentials.map(path => new Request(new URL(path, base), { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== base.origin) return;
  const navigation = request.mode === 'navigate' && [base.pathname, new URL(shell).pathname].includes(url.pathname);
  if (!navigation && !urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(navigation ? shell : request) || fetch(request);
  })());
});
