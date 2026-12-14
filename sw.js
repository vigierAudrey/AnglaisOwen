// Service worker : rend l'appli disponible hors-ligne.
// Stratégie "stale-while-revalidate" : réponse immédiate depuis le cache,
// mise à jour en arrière-plan. Quand sw.js change, la nouvelle version s'installe et
// js/core/update.js recharge l'appli dès qu'on est sur un menu (jamais en plein exercice).
// ⚠️ Quand on ajoute un fichier, l'ajouter à ASSETS et incrémenter VERSION.

const VERSION = 'v8';
const CACHE = `anglaisowen-${VERSION}`;
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'css/adventure.css',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app.js',
  'js/adventure/arena.js',
  'js/adventure/homeCard.js',
  'js/adventure/map.js',
  'js/adventure/progress.js',
  'js/adventure/treasures.js',
  'js/adventure/worlds.js',
  'js/core/rewards.js',
  'js/core/router.js',
  'js/core/session.js',
  'js/core/srs.js',
  'js/core/store.js',
  'js/core/sync.js',
  'js/core/update.js',
  'js/core/util.js',
  'js/data/actions.js',
  'js/data/colours.js',
  'js/data/facts.js',
  'js/data/hello.js',
  'js/data/numbers.js',
  'js/data/phrases.js',
  'js/data/vocab.js',
  'js/exercises/common.js',
  'js/exercises/index.js',
  'js/exercises/special.js',
  'js/lang/en.js',
  'js/screens/bubbles.js',
  'js/screens/cafe.js',
  'js/screens/chrono.js',
  'js/screens/games.js',
  'js/screens/home.js',
  'js/screens/lab.js',
  'js/screens/learn.js',
  'js/screens/memory.js',
  'js/screens/parent.js',
  'js/screens/parrot.js',
  'js/screens/results.js',
  'js/screens/rewards.js',
  'js/screens/session.js',
  'js/screens/simon.js',
  'js/screens/unitMenu.js',
  'js/ui/components.js',
  'js/ui/confetti.js',
  'js/ui/dom.js',
  'js/ui/record.js',
  'js/ui/sound.js',
  'js/ui/speech.js',
  'js/units/actions.js',
  'js/units/colours.js',
  'js/units/hello.js',
  'js/units/index.js',
  'js/units/numbers.js',
  'js/units/phrases.js',
  'js/units/words.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  // Jamais le serveur de sauvegarde (/api/) : la progression doit toujours être fraîche.
  if (e.request.method !== 'GET' || new URL(e.request.url).pathname.startsWith('/api/')) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const network = fetch(e.request)
        .then((res) => {
          if (res && (res.ok || res.type === 'opaque')) cache.put(e.request, res.clone());
          return res;
        })
        .catch(() => null);
      if (cached) return cached;
      const res = await network;
      if (res) return res;
      // './' plutôt que 'index.html' : certains serveurs redirigent index.html vers './', et une
      // réponse redirigée ne peut pas servir de page.
      if (e.request.mode === 'navigate') return (await cache.match('./')) || cache.match('index.html');
      return new Response('', { status: 504 });
    })
  );
});
