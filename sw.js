// 인터넷이 되면 늘 새 것을, 안 되거나 느리면 저장해 둔 것을 쓴다.
const STORE = 'space-play-3';
const each = (list, f) => list.flatMap(f), PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const FILES = ['./', 'style.css', 'app.js', 'globe.js', 'planets.js', 'sound.js', 'manifest.webmanifest',
  ...[...each(PLANETS, (p) => [`${p}.jpg`, `name-${p}.png`, `${p}-0.png`, `${p}-1.png`, `${p}-2.png`]), 'map-0.png', 'map-1.png', 'map-2.png', 'sun.jpg',
    'mercury-crater.png', 'venus-ground.jpg', 'earth-night.jpg', 'earth-cloud.png', 'mars-dust.jpg', 'saturn-ring.png', 'uranus-ring.png', 'neptune-cloud.png',
    ...each(['tok', 'pop', 'ice', 'hit', 'whoosh', 'twinkle', 'blow', 'roll', 'music'], (s) => s + '.wav'), 'icon-180.png'].map((f) => 'media/' + f)];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(STORE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))));
});
// 같은 주소(github.io)의 다른 사이트 저장소는 건드리지 않는다
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (/^(saturn|space-play)-/.test(k) && k !== STORE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const fresh = fetch(e.request.url, { cache: 'no-cache' }).then(async (r) => {
    if (r.ok) await (await caches.open(STORE)).put(e.request.url, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const saved = await caches.match(e.request.url, { ignoreSearch: true });
    if (!saved) return fresh;
    const slow = new Promise((ok) => setTimeout(ok, 2500, saved));
    return Promise.race([fresh.then((r) => (r.ok ? r : saved), () => saved), slow]);
  })());
});
