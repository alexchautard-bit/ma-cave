// Service worker : fonctionne hors ligne (utile en cave, où le réseau est souvent faible).
const V = 'macave-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.includes('openfoodfacts')) return; // toujours en direct

  // Pages : réseau d'abord, cache en secours
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(r => { caches.open(V).then(c => c.put('index.html', r.clone())); return r; })
        .catch(() => caches.match('index.html'))
    );
    return;
  }
  // Reste : cache d'abord (dont la bibliothèque de scan, mise en cache à la première utilisation)
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok && (url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net')) {
        const copy = r.clone(); caches.open(V).then(c => c.put(req, copy));
      }
      return r;
    }))
  );
});
