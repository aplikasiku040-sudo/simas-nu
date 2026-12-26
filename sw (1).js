/* Service worker SIMAS-NU: kerangka aplikasi tersimpan di perangkat (bisa dibuka cepat/offline).
   Data tetap diambil dari server (Apps Script); permintaan ke server tidak pernah disimpan di sini. */
const V = 'simasnu-v2';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;   // API Apps Script & foto Drive: langsung ke jaringan
  if (u.pathname.startsWith('/verifikasi')) return;                      // halaman cek keaslian surat selalu online
  if (r.mode === 'navigate') {                                           // halaman: utamakan versi terbaru, cadangan dari cache
    e.respondWith(fetch(r).then(res => {
      if (res.ok && (u.pathname === '/' || u.pathname === '/index.html')) { const cp = res.clone(); caches.open(V).then(c => c.put('/index.html', cp)); }
      return res;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(hit => {                            // berkas statis: cepat dari cache, diperbarui di belakang
    const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
