'use strict';
/* RePubS service worker: オフライン閲覧用キャッシュ */
const CACHE = 'repubs-pwa-v1';
const MUSIC_PAGE = new URL('music/index.html', self.registration.scope);
const MUSIC_DIR = new URL('./', MUSIC_PAGE);
const MUSIC_AUDIO_CACHE = `repubs-music-audio-v1:${self.registration.scope}`;
const MUSIC_AUDIO_PREFIX = new URL('audio/', MUSIC_DIR).pathname;
const CORE = [
  './',
  './index.html',
  './characters.html',
  './search.html',
  './reading-order.html',
  './manifest.webmanifest',
  './music/assets/ArdiaScript-Karabal.ttf',
  './assets/images/アイコン.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async cache => {
        await cache.addAll(CORE);
        await cacheWithAssets(cache, MUSIC_PAGE.href, true);
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('repubs-pwa-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(MUSIC_AUDIO_PREFIX)) {
    event.respondWith(musicAudio(request));
    return;
  }

  if (request.mode === 'navigate') {
    // ページはネットワーク優先。成功したらキャッシュを更新し、オフライン時はキャッシュで返す
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
          }
          return response;
        })
        .catch(() => caches.match(request, { ignoreSearch: true })
          .then(hit => {
            if (hit) return hit;
            if (url.pathname === MUSIC_DIR.pathname || url.pathname === MUSIC_PAGE.pathname) {
              return caches.match(MUSIC_PAGE.href);
            }
            return caches.match('./index.html');
          }))
    );
    return;
  }

  // バージョン付きアセットはHTMLが指定した版だけを使う。
  // 別バージョンのスクリプトを返すと新旧の画面と動作が食い違う。
  event.respondWith(
    caches.match(request, { ignoreSearch: !url.searchParams.has('v') }).then(hit => {
      const network = fetch(request).then(response => {
        if (response.ok && response.status !== 206) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {}));
        }
        return response;
      });
      if (hit) {
        event.waitUntil(network.catch(() => {}));
        return hit;
      }
      return network;
    })
  );
});

// Saved audio is a complete response. HTMLAudioElement can request byte ranges
// for metadata and seeking even when it is playing an offline download.
async function musicAudio(request) {
  const cache = await caches.open(MUSIC_AUDIO_CACHE).catch(() => null);
  const saved = await cache?.match(request.url).catch(() => null);
  if (!saved) return fetch(request);
  const range = request.headers.get('Range');
  if (!range) return saved;

  const blob = await saved.blob();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const headers = new Headers({
    'Accept-Ranges': 'bytes',
    'Content-Type': blob.type || 'audio/mpeg',
  });
  const invalid = () => {
    headers.set('Content-Range', `bytes */${blob.size}`);
    return new Response(null, {status: 416, headers});
  };
  if (!match || (!match[1] && !match[2])) return invalid();

  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;
  if (start >= blob.size || start > end) return invalid();

  headers.set('Content-Length', String(end - start + 1));
  headers.set('Content-Range', `bytes ${start}-${end}/${blob.size}`);
  return new Response(blob.slice(start, end + 1), {status: 206, headers});
}

/* 作品ページの「オフライン用にダウンロード」からの依頼で、各話ページと参照アセットをまとめて保存する */
async function cacheWithAssets(cache, pageUrl, requireAssets = false) {
  const response = await fetch(pageUrl);
  if (!response.ok) throw new Error('fetch failed: ' + pageUrl);
  const html = await response.clone().text();
  const assets = new Set();
  const pattern = /(?:href|src)="([^"]+)"/g;
  let m;
  while ((m = pattern.exec(html)) !== null) {
    const resolved = new URL(m[1], pageUrl);
    if (resolved.origin === self.location.origin && resolved.pathname.includes('/assets/')) {
      assets.add(resolved.href);
    }
  }
  await Promise.all([...assets].map(url => {
    const saved = cache.add(url);
    return requireAssets ? saved : saved.catch(() => {});
  }));
  await cache.put(pageUrl, response);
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
