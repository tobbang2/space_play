// 인터넷이 되면 늘 새 것을, 안 되거나 느리면 저장해 둔 것을 쓴다.
const STORE = 'space-play-21';
const each = (list, f) => list.flatMap(f), PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpius', 'sagittarius', 'capricornus', 'aquarius', 'pisces'];
const CLOUDS = ['horsehead', 'rosette', 'heart', 'butterfly', 'catseye', 'ring', 'jellyfish', 'owl'];
const FILES = ['./', 'style.css', 'app.js', 'hill.js', 'ring.js', 'zodiac.js', 'stars.js', 'nebula.js', 'shapes.js', 'games.js', 'observatory.js', 'friends.js', 'cat.js', 'trip.js', 'hop.js', 'paint.js', 'keep.js', 'english.js', 'bed.js', 'adult.js', 'scenes.js', 'globe.js', 'planets.js', 'sound.js', 'manifest.webmanifest',
  ...[...each(PLANETS, (p) => [`${p}.jpg`, `name-${p}.png`, `${p}-0.png`, `${p}-1.png`, `${p}-2.png`]), 'map-0.png', 'map-1.png', 'map-2.png', 'sun.jpg', 'stars.webp', 'hill-0.png', 'zodiac-0.png', 'nebula-0.png', 'play-0.png', ...each(['idle', 'blink', 'talk', 'joy', 'sleep'], (n) => `cat-${n}.webp`), 'observatory-0.png', 'name-observatory.png', 'gate-word-observatory.png', ...[['scope', 7], ['sunny', 3], ['eclipse', 3], ['starlife', 6], ['blackhole', 4], ['astronaut', 4]].flatMap(([n, k]) => [`name-${n}.png`, `label-${n}.png`, ...Array.from({ length: k }, (_, i) => `${n}-${i}.png`)]), 'gate-zodiac.png', 'gate-nebula.png', 'gate-word-zodiac.png', 'gate-word-nebula.png', 'title-goodnight.png', 'zzz.png', 'late-0.png', 'late-1.png', 'lock.png', ...Array.from({ length: 11 }, (_, i) => `goodnight-${i}.png`), 'name-play.png', 'label-whois.png', 'label-sizes.png', 'label-hop.png', 'label-paint.png', 'count-1.png', 'count-2.png', 'count-3.png', ...[['trip', 6], ['hop', 4], ['paint', 3], ['cat', 6], ['cat-dark', 6], ['pal', 3], ['pal-dark', 3], ['meteor', 1]].flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}-${i}.png`)), ...Array.from({ length: 17 }, (_, i) => `whois-${i}.png`), ...Array.from({ length: 5 }, (_, i) => `sizes-${i}.png`), ...each(CLOUDS, (c) => [`neb-${c}.jpg`, `neb-${c}-wide.jpg`, `medal-${c}.png`, `name-${c}.png`, `label-${c}.png`, `${c}-0.png`, `${c}-1.png`, `${c}-2.png`]), ...each(SIGNS, (z) => [`fig-${z}.webp`, `medal-${z}.png`, `name-${z}.png`, `label-${z}.png`, `${z}-0.png`, `${z}-1.png`, `${z}-2.png`]), 'moon.png', 'spiral.png', ...[['moon', 3], ['dipper', 3], ['milkyway', 2], ['comet', 2]].flatMap(([n, k]) => Array.from({ length: k }, (_, i) => `${n}-${i}.png`)), 'hill-ground.svg', 'hill-milkyway.png', 'hill-moon.svg', 'hill-dipper.svg', 'hill-zodiac.svg', 'hill-nebula.png',
    ...each(['moon', 'dipper', 'zodiac', 'milkyway', 'nebula', 'comet'], (n) => `name-${n}.png`),
    'mercury-crater.png', 'venus-ground.jpg', 'earth-night.jpg', 'earth-cloud.png', 'mars-dust.jpg', 'saturn-ring.png', 'uranus-ring.png', 'neptune-cloud.png',
    ...each(['tok', 'pop', 'ice', 'hit', 'whoosh', 'twinkle', 'blow', 'roll', 'star', 'done', 'sleep', 'lull', 'giggle', 'launch', 'hop', 'meow'], (s) => s + '.wav'), 'music.m4a', 'icon-180.png'].map((f) => 'media/' + f)];

// 영어 글자 그림: 한국어 글자 그림과 이름이 같다
FILES.push(...FILES.filter((f) => /^media\/(name-|label-|gate-word-|title-|zzz|lock|.*-\d{1,2}\.png)/.test(f) && !f.includes('count-')).map((f) => f.replace('media/', 'media/en/')));

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(STORE).then(async (c) => {
    const get = (f) => new Request(f, { cache: 'no-cache' }), dirs = ['media/voice/', 'media/voice-en/'];
    await c.addAll([...FILES, ...dirs.map((d) => d + 'list.json')].map(get));
    for (const d of dirs) {             // 녹음은 몇 개 못 받아도 앱은 저장한다
      const voices = await (await c.match(d + 'list.json')).json();
      await Promise.allSettled(Object.values(voices).map((f) => c.add(get(d + f))));
    }
  }));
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
