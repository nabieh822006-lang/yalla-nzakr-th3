/* Yalla Nzakr Th3: the app opens and works offline after the first load */
const SHELL = 'yn3en-shell-v1';
const ASSETS = 'yn3en-assets-v1';
const SHELL_URLS = ['./', './index.html', './manifest.webmanifest'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) {
    return Promise.all(SHELL_URLS.map(function (u) { return c.add(new Request(u, {cache: 'reload'})).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== SHELL && k !== ASSETS; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          /* YouTube and any external source: network */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) {
      const copy = r.clone();
      caches.open(SHELL).then(function (c) { c.put('./index.html', copy); });
      return r;
    }).catch(function () {
      return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (r) {
      if (r && r.status === 200) {
        const copy = r.clone();
        caches.open(ASSETS).then(function (c) { c.put(req, copy); });
      }
      return r;
    }).catch(function () { return hit; });
  }));
});
