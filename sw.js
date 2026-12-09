'use strict';
/* RePubS service worker: オフライン閲覧用キャッシュ */
const CACHE = 'repubs-pwa-v1';
const CORE = [
  './',
  './index.html',
  './characters.html',
  './search.html',
  './reading-order.html',
  './manifest.webmanifest',
  './assets/images/アイコン.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // ページはネットワーク優先。成功したらキャッシュを更新し、オフライン時はキャッシュで返す
    event.respondWith(
      fetch(request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then(hit => hit || caches.match('./index.html')))
    );
    return;
  }

  // バージョン付きアセットはHTMLが指定した版だけを使う。
  // 別バージョンのスクリプトを返すと新旧の画面と動作が食い違う。
  event.respondWith(
    caches.match(request, { ignoreSearch: !url.searchParams.has('v') }).then(hit => {
      const network = fetch(request)
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});

/* 作品ページの「オフライン用にダウンロード」からの依頼で、各話ページと参照アセットをまとめて保存する */
async function cacheWithAssets(cache, pageUrl) {
  const response = await fetch(pageUrl);
  if (!response.ok) throw new Error('fetch failed: ' + pageUrl);
  const html = await response.clone().text();
  await cache.put(pageUrl, response);
  const assets = new Set();
  const pattern = /(?:href|src)="([^"]+)"/g;
  let m;
  while ((m = pattern.exec(html)) !== null) {
    const resolved = new URL(m[1], pageUrl);
    if (resolved.origin === self.location.origin && resolved.pathname.includes('/assets/')) {
      assets.add(resolved.href);
    }
  }
  await Promise.all([...assets].map(u => cache.add(u).catch(() => {})));
}

self.addEventListener('message', event => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];
  if (!port) return;
  if (data.type === 'CACHE_URLS') {
    (async () => {
      const cache = await caches.open(CACHE);
      let done = 0, failed = 0;
      for (const u of data.urls) {
        try { await cacheWithAssets(cache, u); done++; } catch { failed++; }
        port.postMessage({ type: 'PROGRESS', done: done + failed, total: data.urls.length });
      }
      port.postMessage({ type: 'DONE', done, failed, total: data.urls.length });
    })();
  } else if (data.type === 'CHECK_URLS') {
    (async () => {
      const cache = await caches.open(CACHE);
      let cached = 0;
      for (const u of data.urls) { if (await cache.match(u)) cached++; }
      port.postMessage({ type: 'CHECKED', cached, total: data.urls.length });
    })();
  } else if (data.type === 'DELETE_URLS') {
    (async () => {
      const cache = await caches.open(CACHE);
      for (const u of data.urls) { await cache.delete(u); }
      port.postMessage({ type: 'DELETED', total: data.urls.length });
    })();
  }
});
