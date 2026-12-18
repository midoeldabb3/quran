const CACHE = 'quran-shell-v3';
const SHELL = [
  './', './index.html', './fonts.css', './manifest.json',
  './fonts/IBMPlexSansArabic-400-ar.woff2', './fonts/IBMPlexSansArabic-400-la.woff2',
  './fonts/IBMPlexSansArabic-600-ar.woff2', './fonts/IBMPlexSansArabic-700-ar.woff2',
  './fonts/NotoNaskhArabic-700-ar.woff2',
  './icon-32.png', './icon-192.png', './icon-512.png', './icon-mask-512.png', './icon-180.png'
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // audio and anything external: never cached
  if (url.pathname.slice(-12) === 'version.json') { e.respondWith(fetch(req)); return; } // always fresh
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy)).catch(() => {});
        return r;
      }).catch(() => caches.match('./index.html').then((m) => m || caches.match('./')))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((r) => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return r;
    }).catch(() => hit))
  );
});
