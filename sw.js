/* Skyscraper — offline cache (cache-first, versioned) */
var CACHE = 'portfolio-v9';
var ASSETS = [
  './', './index.html', './kontak.html', './404.html', './cv/', './cv/index.html',
  './manifest.webmanifest', './feed.xml', './feed.json',
  './notes/index.html',
  './notes/determinism-probe-budget.html', './notes/png-filter-per-line.html',
  './notes/webgl-memory-leak-qa.html',
  './assets/style.css', './assets/main.js',
  './assets/img/10-belajar-3d.webp', './assets/img/10-beranda-hero.webp',
  './assets/img/10-peta.webp', './assets/img/10-kamus.webp',
  './assets/fonts/SpaceGrotesk-latin.woff2', './assets/fonts/SpaceGrotesk-latin-ext.woff2',
  './case-studies/aetherforge.html', './case-studies/jelajah-kata-3d.html',
  './case-studies/jelajah-pencernaan.html', './case-studies/png-squeeze.html',
  './case-studies/rubiks-cube-solver.html', './case-studies/tiny-checkers.html',
  './case-studies/btc-ledger.html', './case-studies/tendrelo-heist-warmup.html', './case-studies/token-radar.html', './case-studies/turkey-run-escape.html',
  './case-studies/warung-rona.html',
  './en/index.html', './en/contact.html', './en/cv/index.html',
  './en/notes/index.html',
  './en/notes/determinism-probe-budget.html', './en/notes/png-filter-per-line.html',
  './en/notes/webgl-memory-leak-qa.html',
  './en/case-studies/aetherforge.html', './en/case-studies/jelajah-kata-3d.html',
  './en/case-studies/jelajah-pencernaan.html', './en/case-studies/png-squeeze.html',
  './en/case-studies/rubiks-cube-solver.html', './en/case-studies/tiny-checkers.html',
  './en/case-studies/btc-ledger.html', './en/case-studies/tendrelo-heist-warmup.html', './en/case-studies/token-radar.html', './en/case-studies/turkey-run-escape.html',
  './en/case-studies/warung-rona.html'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.mode === 'navigate' && !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(e.request).then(function (res) {
        if (res.ok && e.request.url.startsWith(self.location.origin)) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        if (e.request.mode === 'navigate') return caches.match('./404.html');
      });
    })
  );
});
