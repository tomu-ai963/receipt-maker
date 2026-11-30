// オフラインでも開けるようにする Service Worker。
// 同一オリジンの GET はネットワーク優先で取り、成功したらキャッシュを更新する。圏外のときだけキャッシュを返す
// （更新がすぐ反映されるように、キャッシュ優先にはしない）。Google Fonts は対象外で、圏外では代替フォントになる。
// 入力内容はキャッシュしない（入力はページ内と localStorage にだけある）。
const CACHE = 'receipt-maker-v1';
const PRECACHE = [
  './',
  './app.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
        }
        return res;
      })
      .catch(async () => (await caches.match(req, { ignoreSearch: true }))
        || (req.mode === 'navigate' ? caches.match('./') : Response.error())),
  );
});
