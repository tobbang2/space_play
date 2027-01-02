import { Globe } from './globe.js';
import { Sound } from './sound.js';
import { PLANETS, SUN, MAP } from './planets.js';
import { HILL, buildHill } from './hill.js';
import { ZODIAC, SIGNS } from './zodiac.js';
import { NEBULA, CLOUDS } from './nebula.js';
import { buildRing } from './ring.js';
import { PLAY, GAMES } from './games.js';
import { BED, LATE } from './bed.js';
import { settings, buildAdult } from './adult.js';
import { t as tr, ENGLISH, callName, wordArt, write, setLanguage } from './english.js';
import { OBSERVATORY, SIGHTS } from './observatory.js';
import { TRIP } from './trip.js';
import { PAL, METEOR, drawPal, drawRocket, drawMeteor } from './friends.js';
import { CAT, buildCat } from './cat.js';
import { loadNight } from './keep.js';
import { SCENES as SKY, drawTail, drawIce, drawStar, starSheet } from './scenes.js';

// 자리는 시안(1366×1024) 기준
const NOTCH = 40 * Math.PI / 180, FULL = 2 * Math.PI, FLIGHT = 320;
const $ = (id) => document.getElementById(id);
const sky = $('sky'), canvas = $('globe'), stage = $('stage'), hint = $('hint'), nameView = $('name'), lineView = $('line'), speaker = $('speaker'), start = $('start'), home = $('home'), next = $('next'), map = $('map'), orbits = $('orbits'), doors = $('doors'), gates = $('gates'), tongues = $('tongues'), hill = $('hill'), wheel = $('wheel'), garden = $('garden'), playroom = $('playroom'), lobby = $('lobby'), dome = $('dome'), lock = $('lock'), lockWord = $('lock-word'), late = $('late'), adult = $('adult'), sceneView = $('scene');

const sound = new Sound();
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cat = buildCat($('cat'), $('magic'), { effect: (n, r) => sound.effect(n, r), tell: (i) => tell(i, CAT), touched: () => sound.touched(), talking: () => !!sound.talking, calm: () => calm.matches });
const image = (src, alt) => Object.assign(new Image(), { src: `media/${src}.png`, alt });
const words = (src, alt) => write(Object.assign(new Image(), { alt }), src);   // 글자 그림은 고른 언어를 따른다
// 장소마다 id, name, bg, dots, lines가 있다. 집 단추는 한 단계 위(up)로 간다.
HILL.up = PLAY.up = OBSERVATORY.up = MAP; ZODIAC.up = NEBULA.up = HILL;
for (const p of PLANETS) p.up = MAP;
const SCENES = [...SKY, ...GAMES, ...SIGHTS, BED, TRIP];
for (const s of SCENES) s.up = s.id === 'comet' || s === BED || s === TRIP ? MAP : GAMES.includes(s) ? PLAY : SIGHTS.includes(s) ? OBSERVATORY : SIGNS.some((z) => z.id === s.id) ? ZODIAC : CLOUDS.some((c) => c.id === s.id) ? NEBULA : HILL;
const NIGHT = SCENES.filter((s) => s.up === HILL), BIRTH = SCENES.filter((s) => s.up === ZODIAC), MIST = SCENES.filter((s) => s.up === NEBULA);
const ROOMS = new Map([[HILL, hill], [ZODIAC, wheel], [NEBULA, garden], [PLAY, playroom], [OBSERVATORY, lobby]]);   // 다음 단추로 도는 차례
let globe, here = MAP, planet = null, scene = null;   // here: 지금 있는 장소, planet: 행성 화면일 때만 그 행성
let middle = [0, 0], radius = 1, scale = 1, cosR = 1, sinR = 0;
let line = 0, speed = 0, notch = 0, turned = 0, toldTurning = false, on = false, moves = [];
let frame = 0, last = 0;

// MARK: 자리 잡기

function layout() {
  const w = innerWidth, h = innerHeight, s = scale = Math.min(w / 1366, h / 1024), left = (w - 1366 * s) / 2, dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [sky, canvas, orbits]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  if (planet) { middle = [left + planet.center[0] * s, h / 2 - (512 - planet.center[1]) * s]; radius = planet.radius * s; }
  drawSky(w, h, dpr);
  const box = (v, x, y, d) => Object.assign(v.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: h / 2 + (y - 512 - d / 2) * s + 'px' });
  const edge = (v, x, up, d) => Object.assign(v.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: h - (up + d / 2) * s + 'px' });
  edge(speaker, 120, 80, 120);
  edge(next, 1244, 122, 176);
  Object.assign(home.style, { width: 112 * s + 'px', height: 112 * s + 'px', left: left + 36 * s + 'px', top: 36 * s + 'px' });
  if (here === MAP) layoutMap(w, h, s, dpr);
  layoutHill(s, left, h); layoutWheel(s, left, h); layoutGarden(s, left, h); layoutPlay(s, left, h); layoutLobby(s, left, h);
  [...doors.children].forEach((v, i) => edge(v, 942 + i * 164, 90, 152));
  [...tongues.children].forEach((v, i) => box(v, 402 + i * 108, 0, 100));
  [...tongues.children].forEach((v, i) => { v.style.top = (i ? 4 : 14) * s + 'px'; });   // 별처럼 조금 어긋나게
  placeLock();
  layoutFriends(w, h, s, left, dpr);
  MAP.gates.forEach(([, , x, y, gw, gh], i) => Object.assign(gates.children[i].style, { width: gw * s + 'px', height: gh * s + 'px', left: left + (x - gw / 2) * s + 'px', top: (y - gh / 2) * s + 'px' }));
  adult.style.setProperty('--s', s + 'px'); late.style.setProperty('--s', s + 'px');
  const place = (v, x, up) => { v.style.width = v.naturalWidth / 2 * s + 'px'; v.style.transform = `translate(${left + x * s}px, ${h - up * s}px) translateY(-50%)`; };
  place(lineView, 206, 80);
  if (planet || scene) place(nameView, 80, 282);
  if (scene) { layoutScene(w, h, s, left, dpr); return; }
  if (!planet) return;
  const [hx, hy] = planet.hint ?? [0, planet.radius * 0.62];
  Object.assign(hint.style, { width: 250 * s + 'px', height: 80 * s + 'px', transform: `translate(${middle[0] + (hx - 125) * s}px, ${middle[1] + (hy - 40) * s}px) rotate(${-planet.roll}deg)` });
  if (globe) { globe.center = [middle[0] * dpr, canvas.height - middle[1] * dpr]; globe.radius = radius * dpr; globe.draw(performance.now()); }
}

function drawSky(w, h, dpr) {
  const g = sky.getContext('2d');
  let seed = 77;
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / (1 << 24); };
  g.scale(dpr, dpr);
  g.globalAlpha = 0.85;
  g.fillStyle = here.dots;
  for (let i = 0; i < 60; i++) { const x = next() * w, y = next() * h, r = 1.4 + next() ** 3 * 4.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  if (planet) drawHome(g, scale);
}

/** 행성 화면의 배경: 왼쪽의 태양과, 이 행성이 지나는 궤도. 태양에서 멀수록 태양이 작게 보인다. */
function drawHome(g, s) {
  const r = [185, 125, 92, 70, 42, 32, 24, 18][PLANETS.indexOf(planet)] * s, x = middle[0] - (planet.center[0] - 62) * s - Math.max(0, r - 60 * s), y = middle[1], rx = middle[0] - x;
  g.globalAlpha = 0.6;
  g.strokeStyle = planet.dots; g.lineWidth = 4 * s;
  g.beginPath(); g.ellipse(x, y, rx, rx * 0.3, 0, 0, 7); g.stroke();
  g.globalAlpha = 1;
  const halo = g.createRadialGradient(x, y, r * 0.8, x, y, r * 2);
  halo.addColorStop(0, 'rgb(255 190 70 / .7)'); halo.addColorStop(1, 'rgb(255 160 50 / 0)');
  g.fillStyle = halo; g.beginPath(); g.arc(x, y, r * 2, 0, 7); g.fill();
  g.drawImage(sunPicture, x - r * THUMB, y - r * THUMB, 2 * r * THUMB, 2 * r * THUMB);
}

// MARK: 우주 지도와 행성 사이를 오가기

const THUMB = 1.04, SIZE = 560;       // 작은 그림 둘레의 여백과 크기
const small = () => Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
const thumbs = PLANETS.map(small), sunPicture = small();   // 다음 단추와 배경에 쓰는 작은 그림
/** 작은 그림을 한 번 그려 둔다. even이면 그늘 없이 그린다(지도에서는 태양 반대쪽에 그늘을 따로 얹는다). */
function drawThumb(p, to, even) {
  const size = canvas.width = canvas.height = to.width;
  globe.center = [size / 2, size / 2];
  globe.radius = size / 2 / THUMB / (p.rim?.[1] ?? 1);
  globe.show(p);
  globe.even = even;
  globe.t = p.id === 'mars' ? 1 : 0;   // 화성은 먼지 없는 얼굴이 알아보기 쉽다
  globe.draw(performance.now());
  const g = to.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.drawImage(canvas, 0, 0);
}

// MARK: 우주 지도. 행성들이 태양 둘레를 돈다

const make = (name, ...inside) => { const b = document.createElement('button'); b.setAttribute('aria-label', name); b.append(...inside); map.append(b); return b; };
const halo = Object.assign(document.createElement('i'), { className: 'halo' }), sunButton = make(SUN.name, halo, small());
/** 왼쪽에서 빛을 받는 공의 그늘. 지도에서 태양 쪽으로 돌려 쓴다. */
function drawShade(c) {
  const g = c.getContext('2d'), r = SIZE / 2, f = g.createRadialGradient(r * 0.24, r, r * 0.8, r * 0.24, r, r * 1.85);
  f.addColorStop(0, 'rgb(14 10 48 / 0)'); f.addColorStop(1, 'rgb(14 10 48 / .75)');
  g.fillStyle = f; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill();
  return c;
}
const shade = drawShade(small());
// 지도의 행성은 공전하면서 자전도 한다. 작은 행성 여덟을 캔버스 하나(whirl)에 나란히 그린 뒤 저마다의 자리로 옮긴다.
const whirl = document.createElement('canvas');
let spinner = null, facesAt = -1e9;
try { spinner = new Globe(whirl, true); } catch (e) { console.error(e); }   // 안 되면 멈춘 그림을 쓴다
/** 작게 보이는 행성이라 표면 그림도 줄여서 올린다 */
function readySpin(b) {
  if (!spinner) return;
  const { p } = b, skin = p.id === 'mars' ? p.under : p.skin ?? p.id + '.jpg', over = p.id === 'mercury' ? undefined : p.over;
  for (const f of [skin, p.ring, over]) if (f) {
    const from = globe.pictures[f], w = f === p.ring ? from.naturalWidth : Math.min(from.naturalWidth, b.r >= 38 ? 1024 : 512), h = f === p.ring ? from.naturalHeight : Math.round(from.naturalHeight * w / from.naturalWidth);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h);
    spinner.pictures[f] = c;
  }
  b.model = { ...p, skin, over, under: undefined };
}
function drawSpins() {
  if (!spinner?.ready) return;
  for (const b of bodies) {
    if (!b.model) continue;
    const n = b.face.width;
    spinner.center = [b.cell + n / 2, whirl.height - n / 2]; spinner.radius = n / 2 / THUMB / (b.p.rim?.[1] ?? 1);
    spinner.show(b.model); spinner.even = 1;
    spinner.angle += b.spin; spinner.over += b.spin * 1.12;   // 지구 구름은 땅보다 조금 빨리 흐른다
    spinner.draw(0, [b.cell, whirl.height - n, n, n]);
  }
}
/** 지도의 행성 하나를 그린다. 밝은 쪽이 태양을 본다. */
function drawFace(b, toward) {
  const c = b.face, n = c.width, g = c.getContext('2d'), r = n / 2 / THUMB / (b.p.rim?.[1] ?? 1);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, n, n);
  g.imageSmoothingQuality = 'high';
  if (b.model && spinner.ready) g.drawImage(whirl, b.cell, 0, n, n, 0, 0, n, n); else g.drawImage(b.picture, 0, 0, n, n);
  g.translate(n / 2, n / 2);
  g.rotate(toward + Math.PI);
  g.drawImage(shade, -r, -r, 2 * r, 2 * r);
  b.lit = toward;
}
/** 자전 빠르기(1초에 라디안). 목성은 10초에 한 바퀴, 지구는 13초, 수성은 44초, 금성은 거꾸로 68초쯤 */
const turn = (hours) => Math.sign(hours) * FULL / (10 * (Math.abs(hours) / 9.9) ** 0.3);
const bodies = PLANETS.map((p, i) => {
  const [far, r, from, years] = MAP.orbits[i], picture = small(), face = document.createElement('canvas'), name = Object.assign(words('name-' + p.id, ''), { draggable: false });
  // 진짜 빠르기 차이는 700배쯤이라 줄였다. 수성은 45초, 해왕성은 7분쯤에 한 바퀴
  return { p, far, r, a: from * Math.PI / 180, pace: FULL / 45 * (0.24 / years) ** 0.35, whirls: turn(MAP.days[i]), spin: 0, cell: 0, model: null, picture, face, lit: NaN, name, x: 0, y: 0, view: make(p.name, face, name) };
});
// 혜성은 길쭉한 길로 돈다. 태양은 그 길의 한가운데가 아니라 한쪽 끝 가까이에 있다.
const tour = MAP.comet, tailView = Object.assign(document.createElement('canvas'), { width: 480, height: 160 }), iceView = Object.assign(document.createElement('canvas'), { width: 160, height: 160 });
{ const g = tailView.getContext('2d'); g.translate(0, 70); drawTail(g, 470, 30); const k = iceView.getContext('2d'); k.translate(80, 80); drawIce(k, 40); }
tailView.className = 'tail';
const cometName = Object.assign(words('name-comet', ''), { draggable: false });
const wanderer = { at: tour.at, x: 0, y: 0, view: make('혜성', tailView, iceView, cometName) };
wanderer.view.addEventListener('click', () => go(SCENES.find((s) => s.id === 'comet')));
/** 궤도 위의 자리 (시안 단위, 태양이 0,0). E: 타원의 각도 */
function cometAt(E) {
  const u = tour.a * (Math.cos(E) - tour.e), v = tour.a * Math.sqrt(1 - tour.e ** 2) * Math.sin(E), w = (tour.away + 180) * Math.PI / 180;
  return [u * Math.cos(w) - v * Math.sin(w), -(u * Math.sin(w) + v * Math.cos(w)) * MAP.flat];
}
function arrangeComet() {
  const M = FULL * wanderer.at;
  let E = M + tour.e * Math.sin(M);
  for (let i = 0; i < 6; i++) E -= (E - tour.e * Math.sin(E) - M) / (1 - tour.e * Math.cos(E));   // 태양 가까이에서 빨라진다
  const [x, y] = cometAt(E), d = Math.hypot(x, y / MAP.flat);
  wanderer.x = mapMiddle[0] + x * scale; wanderer.y = mapMiddle[1] + y * scale;
  wanderer.view.style.transform = `translate(${wanderer.x}px, ${wanderer.y}px)`;
  wanderer.view.style.zIndex = Math.round(1000 + y / MAP.flat);
  tailView.style.transform = `rotate(${Math.atan2(y, x)}rad) scaleX(${0.28 + 0.9 * Math.max(0, 1 - d / 520)})`;   // 꼬리는 늘 태양 반대쪽
}
let mapMiddle = [0, 0], mapFrame = 0, mapLast = 0, grab = null, rush = 0, mapNotch = 0;

function layoutMap(w, h, s, dpr) {
  mapMiddle = [w / 2 + (MAP.center[0] - 683) * s, h / 2 + (MAP.center[1] - 512) * s];
  const [x, y] = mapMiddle, g = orbits.getContext('2d'), wide = (v, d) => { v.style.width = v.style.height = d * s + 'px'; };
  g.scale(dpr, dpr);
  g.strokeStyle = '#8FA2EE'; g.lineWidth = Math.max(1, 2.5 * s); g.globalAlpha = 0.55;
  for (const b of bodies) { g.beginPath(); g.ellipse(x, y, b.far * s, b.far * s * MAP.flat, 0, 0, 7); g.stroke(); }
  g.setLineDash([2 * s, 11 * s]); g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i <= 90; i++) { const [a, b] = cometAt(i / 90 * FULL); g.lineTo(x + a * s, y + b * s); }
  g.stroke(); g.setLineDash([]);
  wide(iceView, tour.size * 4);
  tailView.style.width = 190 * s + 'px';
  cometName.style.height = 60 * s + 'px'; cometName.style.top = 44 * s + 'px';
  sunButton.style.transform = `translate(${x}px, ${y}px)`;
  sunButton.style.zIndex = 1000;
  wide(halo, MAP.sun * 4.4);
  wide(sunButton.lastChild, MAP.sun * 2 * THUMB);
  for (const b of bodies) {
    const d = b.r * 2 * THUMB * (b.p.rim?.[1] ?? 1);
    wide(b.face, d);
    b.face.width = b.face.height = Math.ceil(d * 1.16 * s * dpr);
    b.lit = NaN;
    b.name.style.height = 66 * s + 'px';
    b.name.style.top = (b.r * (b.p.id === 'uranus' ? 1.5 : 1.12) + 25) * s + 'px';
  }
  let wideAll = 0;
  for (const b of bodies) { b.cell = wideAll; wideAll += b.face.width; }
  whirl.width = wideAll; whirl.height = Math.max(...bodies.map((b) => b.face.width));
  arrange();
}

function arrange() {
  arrangeComet();
  const now = performance.now(), due = now - facesAt > 30 || bodies.some((b) => Number.isNaN(b.lit));   // 자전은 1초에 30번이면 부드럽다
  if (due) { facesAt = now; drawSpins(); }
  for (const b of bodies) {
    const near = -Math.sin(b.a), k = 1 + 0.16 * near;   // 앞쪽에 오면 조금 커진다
    b.x = mapMiddle[0] + b.far * scale * Math.cos(b.a);
    b.y = mapMiddle[1] + b.far * scale * MAP.flat * near;
    b.view.style.transform = `translate(${b.x}px, ${b.y}px) scale(${k})`;
    b.view.style.zIndex = Math.round(1000 + near * b.far);
const toward = Math.atan2(mapMiddle[1] - b.y, mapMiddle[0] - b.x);
    if (due) drawFace(b, toward);
  }
}

/** 시간을 흘려보낸다. 가까운 행성일수록 많이 움직인다. */
function pass(seconds) { for (const b of bodies) b.a = (b.a + b.pace * seconds) % FULL; wanderer.at = (((wanderer.at + seconds / tour.time) % 1) + 1) % 1; }

function wakeMap() { if (!mapFrame && here === MAP) { mapLast = 0; mapFrame = requestAnimationFrame(tickMap); } }
function tickMap(now) {
  mapFrame = 0;
  if (here !== MAP) return;
  const dt = mapLast ? Math.min(0.05, (now - mapLast) / 1000) : 0;
  mapLast = now;
  if (!calm.matches) for (const b of bodies) b.spin += b.whirls * dt;
  if (!grab?.moved) {
    pass((calm.matches ? 0 : dt) + rush * dt);
    rush *= Math.exp(-1.7 * dt);
    if (Math.abs(rush) < 0.3) rush = 0;
  }
  arrange();
  if (!calm.matches || grab || rush) wakeMapAgain();
}
const wakeMapAgain = () => { mapFrame = requestAnimationFrame(tickMap); };

/** 손가락 자리를 궤도 위의 각도와 거리로 바꾼다. */
function onOrbit(e) { const x = (e.clientX - mapMiddle[0]) / scale, y = -(e.clientY - mapMiddle[1]) / scale / MAP.flat; return { a: Math.atan2(y, x), far: Math.hypot(x, y) }; }

map.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || (grab && !e.isPrimary)) return;
  const { a, far } = onOrbit(e);
  // 손가락에서 가장 가까운 궤도의 행성이 손가락을 따라온다
  const body = bodies.reduce((m, b) => (Math.abs(b.far - far) < Math.abs(m.far - far) ? b : m));
  grab = { id: e.pointerId, a, body, x: e.clientX, y: e.clientY, moved: false, sum: 0, told: false, trail: [] };
  rush = 0;
  sound.touched();
  try { map.setPointerCapture(e.pointerId); } catch {}
  wakeMap();
});
map.addEventListener('pointermove', (e) => {
  if (grab?.id !== e.pointerId) return;
  const { a, far } = onOrbit(e);
  if (!grab.moved && Math.hypot(e.clientX - grab.x, e.clientY - grab.y) < 16) return;
  if (!grab.moved) { grab.moved = true; grab.a = a; }
  let step = a - grab.a;
  step -= FULL * Math.round(step / FULL);
  grab.a = a;
  if (far < MAP.sun) return;           // 태양 한가운데에서는 각도가 홱 바뀐다
  const seconds = Math.max(-0.35, Math.min(0.35, step)) / grab.body.pace, now = performance.now();
  pass(seconds);
  grab.trail = grab.trail.filter((s) => now - s.t < 90);
  grab.trail.push({ t: now, seconds });
  grab.sum += step;
  const k = Math.floor(grab.sum / NOTCH);
  if (k !== mapNotch) { mapNotch = k; sound.effect('tok'); }
  if (!grab.told && Math.abs(grab.sum) > NOTCH) { grab.told = true; if (!shown(1)) tell(1); }
});
function letGo(e, real) {
  if (grab?.id !== e.pointerId) return;
  const { moved, trail } = grab, now = performance.now();
  grab = null; mapNotch = 0;
  if (!real) return;
  sound.touched();
  if (moved) {
    const recent = trail.filter((s) => now - s.t < 90);
    if (recent.length) rush = Math.max(-60, Math.min(60, recent.reduce((n, s) => n + s.seconds, 0) / Math.max(0.03, (now - recent[0].t) / 1000)));
    return wakeMap();
  }
  // 움직이는 작은 행성도 쉽게 잡히도록 가장 가까운 것을 고른다
  const reach = (x, y, r) => Math.hypot(e.clientX - x, e.clientY - y) - r * scale;
  const best = bodies.map((b) => ({ d: reach(b.x, b.y, b.r), go: () => go(b.p) })).concat({ d: reach(...mapMiddle, MAP.sun), go: touchSun }, { d: reach(wanderer.x, wanderer.y, tour.size), go: () => wanderer.view.click() }).sort((m, n) => m.d - n.d)[0];
  if (best.d < Math.max(24, 45 * scale)) best.go();
}
map.addEventListener('pointerup', (e) => letGo(e, true));
map.addEventListener('pointercancel', (e) => letGo(e, false));

function touchSun() {
  sound.touched(); sound.effect('whoosh'); tell(2);
  sunButton.lastChild.animate([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 700, easing: 'ease-in-out' });
}
sunButton.addEventListener('click', touchSun);          // 자판으로 고를 때
for (const b of bodies) b.view.addEventListener('click', () => go(b.p));

let follower = null;                  // 다음 단추가 가리키는 곳
function go(to) {
  if (to === here) return;
  sound.touched(); sound.effect('pop');
  open(to);
  if (!late.hidden) return;           // 달님이 떴으면 잘 시간 말이 먼저다
  say(0);
  if (!ENGLISH && !nameView.hidden) sound.add(callName(here.name), flipName);   // 말이 끝나면 이름을 영어로도 불러 준다
}

function open(to) {
  const from = here, came = from === MAP && bodies.find((b) => b.p === to);   // 지도에서 왔으면 그 자리에서 커진다
  here = to; planet = PLANETS.includes(to) ? to : null; scene = SCENES.includes(to) ? to : null; grab = null; rush = 0;
  speed = 0; on = false; moves = []; down.clear();
  document.body.style.background = here.bg;
  document.querySelector('meta[name=theme-color]').content = here.bg;
  map.hidden = doors.hidden = gates.hidden = tongues.hidden = rocket.hidden = dome.hidden = here !== MAP;
  meetPal(); endMeteor(); cat.clear();
  if ((here === ZODIAC || here === NEBULA) && ROOMS.has(from) + (from === MAP) && from !== here) here.up = from;   // 메인에서 왔으면 집 단추도 메인으로
  for (const [room, view] of ROOMS) view.hidden = here !== room;
  sound.mood(here === BED);
  if (here.up) home.setAttribute('aria-label', here.up.name + (here.up === HILL ? '으로' : '로') + ' 가기');
  for (const v of [stage, hint]) v.toggleAttribute('hidden', !planet);
  sceneView.hidden = !scene;
  nameView.hidden = !planet && (!scene || !!scene.plain);
  const circle = planet ? PLANETS : [NIGHT, BIRTH, MIST, GAMES, SIGHTS].find((c) => c.includes(here));
  follower = circle?.[(circle.indexOf(here) + 1) % circle.length];
  next.hidden = !follower;
  if (follower) {
    next.setAttribute('aria-label', '다음은 ' + follower.name);
    const g = next.querySelector('canvas').getContext('2d');
    g.clearRect(0, 0, SIZE, SIZE);
    if (planet) g.drawImage(thumbs[PLANETS.indexOf(follower)], 0, 0); else drawIcon(g, follower);
  }
  clearTimeout(nameTimer);
  if (!nameView.hidden) writeName(ENGLISH);
  if (scene) { finger = null; scene.start(api); }
  settle();
  if (planet) {
    canvas.setAttribute('aria-label', planet.name + '. 손가락으로 밀면 돌아가요');
    cosR = Math.cos(planet.roll * Math.PI / 180); sinR = Math.sin(planet.roll * Math.PI / 180);
    hint.classList.remove('gone');
    globe.show(planet);
    notch = Math.floor(globe.angle / NOTCH);
    canvas.getAnimations().forEach((x) => x.cancel());
  }
  show(0);
  sound.ready([...here.lines.map(tr), ...(nameView.hidden ? [] : [callName(here.name)])]);
  layout();
  if (came) {
    const k = came.r * scale / radius;
    canvas.style.transformOrigin = `${middle[0]}px ${middle[1]}px`;
    canvas.animate([{ transform: `translate(${came.x - middle[0]}px, ${came.y - middle[1]}px) scale(${k})` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3, 0, .2, 1)' });
  } else if (planet) canvas.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { duration: 260, easing: 'ease-out' });
  else if (here === MAP) map.animate([{ opacity: 0, scale: from === HILL ? 0.85 : 1.25 }, { opacity: 1, scale: 1 }], { duration: 450, easing: 'ease-out' });
  else if (scene) sceneView.animate([{ opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1 }], { duration: 380, easing: 'ease-out' });
  else if (here !== HILL && from === here.up) ROOMS.get(here).animate([{ opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1 }], { duration: 380, easing: 'ease-out' });
  else if (from.up === here && here !== MAP) ROOMS.get(here).animate([{ opacity: 0, scale: 1.15 }, { opacity: 1, scale: 1 }], { duration: 380, easing: 'ease-out' });
  else hill.animate([{ opacity: 0, transform: 'translateY(12%)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' });
  wakeMap(); wakeScene();
}
home.addEventListener('click', () => go(here.up));

const layoutWheel = buildRing(wheel, ZODIAC, SIGNS, (s) => go(BIRTH.find((b) => b.id === s.id)));
const layoutGarden = buildRing(garden, NEBULA, CLOUDS, (c) => go(MIST.find((m) => m.id === c.id)));
const layoutPlay = buildRing(playroom, PLAY, GAMES, (s) => go(s));
const layoutLobby = buildRing(lobby, OBSERVATORY, SIGHTS, (s) => go(s));
const layoutHill = buildHill(hill, (id, name, view) => { const s = [ZODIAC, NEBULA, ...SCENES].find((s) => s.id === id); go(s); });
$('to-hill').addEventListener('click', () => go(HILL));
write(dome.lastElementChild, 'gate-word-observatory');
dome.addEventListener('click', () => go(OBSERVATORY));
$('to-play').addEventListener('click', () => go(PLAY));
MAP.gates.forEach(([id, name]) => {
  const v = document.createElement('button');
  v.className = id;
  v.setAttribute('aria-label', name + ' 보러 가기');
  v.append(image('gate-' + id, ''), words('gate-word-' + id, ''));
  v.addEventListener('click', () => go(id === 'zodiac' ? ZODIAC : NEBULA));
  gates.append(v);
});
$('to-bed').addEventListener('click', () => go(BED));

next.addEventListener('click', () => go(follower));

// MARK: 달, 북두칠성, 은하수, 혜성처럼 한 장에 그리는 화면

const pictures = { sun: sunPicture, moon: image('moon', ''), river: image('hill-milkyway', ''), spiral: image('spiral', '') };
const closeUp = Object.assign(document.createElement('canvas'), { width: 1500, height: 1500 });
const arts = {};                      // 들어갈 때 받는 그림
const api = { pictures, art: (n, kind = 'png') => (arts[n] ??= n === 'title-goodnight' || n === 'zzz' ? write(Object.assign(new Image(), { onload: () => wakeScene() }), n) : Object.assign(new Image(), { onload: () => wakeScene(), src: `media/${n}.${kind}` })),
  view: () => { const [x, y] = sceneAt; return [-x / scale, -y / scale, (innerWidth - x) / scale, (innerHeight - y) / scale]; },   // 화면 끝의 시안 좌표
  face: (id) => thumbs[PLANETS.findIndex((p) => p.id === id)],
  close: (id) => { drawThumb(id === 'sun' ? SUN : PLANETS.find((p) => p.id === id), closeUp, 1); return closeUp; },   // 크게 볼 때 쓰는 또렷한 그림
  calm: () => calm.matches, arrive: (p) => setTimeout(() => { if (here === TRIP) go(p); }), effect: (name, rate) => sound.effect(name, rate), tell: (i) => tell(i), wake: () => wakeScene(), settle: () => settle() };
let sceneAt = [0, 0], sceneFrame = 0, sceneLast = 0, finger = null;

function layoutScene(w, h, s, left, dpr) {
  sceneAt = [left, h / 2 - 512 * s];
  sceneView.width = Math.round(w * dpr); sceneView.height = Math.round(h * dpr);
  drawScene(performance.now(), 0, dpr);
}
function drawScene(now, dt, dpr = Math.min(devicePixelRatio || 1, 2)) {
  const g = sceneView.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, sceneView.width, sceneView.height);
  g.setTransform(scale * dpr, 0, 0, scale * dpr, sceneAt[0] * dpr, sceneAt[1] * dpr);
  return scene.draw(g, now, dt);
}
function wakeScene() { if (!sceneFrame && scene) { sceneLast = 0; sceneFrame = requestAnimationFrame(tickScene); } }
function tickScene() {
  sceneFrame = 0;
  if (!scene) return;
  const now = performance.now(), dt = sceneLast ? Math.min(0.05, (now - sceneLast) / 1000) : 0.016;
  sceneLast = now;
  if (drawScene(now, dt) || finger) sceneFrame = requestAnimationFrame(tickScene);
}
/** 다음 단추 안의 작은 그림 */
function drawIcon(g, s) {
  g.save();
  g.beginPath(); g.arc(SIZE / 2, SIZE / 2, SIZE / 2, 0, FULL); g.clip();
  g.fillStyle = '#1A1F5E'; g.fillRect(0, 0, SIZE, SIZE);
  if (SIGHTS.includes(s)) s.icon(g, api);
  if (s.id === 'moon') g.drawImage(pictures.moon, 50, 50, 460, 460);
  if (s.up === ZODIAC || s.up === NEBULA) g.drawImage(ROOMS.get(s.up).querySelector(`[data-id=${s.id}] img`), 0, 0, SIZE, SIZE);
  if (s.id === 'milkyway') g.drawImage(pictures.spiral, 20, 20, 520, 520);
  if (s.id === 'whois') {              // 돋보기로 본 목성
    g.fillStyle = '#2E8583'; g.fillRect(0, 0, SIZE, SIZE);
    g.strokeStyle = '#FFBE36'; g.lineWidth = 46; g.lineCap = 'round'; g.beginPath(); g.moveTo(365, 365); g.lineTo(455, 455); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(245, 245, 172, 0, FULL); g.fill();
    g.beginPath(); g.arc(245, 245, 150, 0, FULL); g.clip(); g.fillStyle = '#123F48'; g.fill();
    g.drawImage(thumbs[4], -185, -185, 660, 660);
  }
  if (s.id === 'sizes') {
    g.fillStyle = '#C9E8EA'; g.fillRect(0, 0, SIZE, SIZE); g.fillStyle = '#8CC5CB'; g.fillRect(0, 330, SIZE, 230);
    [[3, 105, 42], [2, 212, 62], [4, 385, 112]].forEach(([i, x, r]) => { g.fillStyle = '#1E5B66'; g.beginPath(); g.ellipse(x, 330, r + 12, r * 0.36, 0, 0, FULL); g.fill(); g.drawImage(thumbs[i], x - r * THUMB, 322 - r * 2, 2 * r * THUMB, 2 * r * THUMB); });
  }
  if (s.id === 'hop') {
    g.fillStyle = '#2A2F7A'; g.fillRect(0, 0, SIZE, SIZE); g.drawImage(pictures.moon, 70, 345, 420, 420);
    g.strokeStyle = '#A9B4F5'; g.lineWidth = 12; g.lineCap = 'round'; for (const x of [150, 410]) { g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 250); g.stroke(); }
    g.translate(280, 325); drawPal(g, 128, { joy: true, arms: 1 }); g.translate(-280, -325);
  }
  if (s.id === 'paint') {
    const p = [[110, 370], [190, 215], [300, 300], [390, 160], [465, 330]];
    g.strokeStyle = '#8FA4F2'; g.lineWidth = 12; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
    p.forEach(([x, y], i) => drawStar(g, x, y, 62, ['#FFE27A', '#FFB3C7', '#A8E6FF', '#C9F5B8', '#E3C8FF'][i]));
  }
  if (s.id === 'dipper') {
    const p = [[70, 350], [135, 255], [200, 245], [280, 235], [325, 300], [455, 255], [465, 155]];
    g.strokeStyle = '#8FA4F2'; g.lineWidth = 9; g.beginPath(); [...p, p[3]].forEach(([x, y]) => g.lineTo(x, y)); g.stroke();
    for (const [x, y] of p) drawStar(g, x, y, 42);
  }
  g.restore();
}

const spot = (e) => [(e.clientX - sceneAt[0]) / scale, (e.clientY - sceneAt[1]) / scale];
sceneView.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || (finger && !e.isPrimary)) return;
  const [x, y] = spot(e);
  finger = { id: e.pointerId, x, y, x0: x, y0: y, t: performance.now(), moved: false, name: onName(e.clientX, e.clientY) };
  sound.touched();
  try { sceneView.setPointerCapture(e.pointerId); } catch {}
  if (!finger.name) scene.press(x, y);
  wakeScene();
});
sceneView.addEventListener('pointermove', (e) => {
  if (finger?.id !== e.pointerId) return;
  const [x, y] = spot(e), now = performance.now();
  if (!finger.moved && Math.hypot(x - finger.x0, y - finger.y0) < 18) return;
  if (finger.name) { finger.name = false; scene.press(finger.x0, finger.y0); }   // 이름 위에서 밀기 시작했으면 놀이다
  finger.moved = true;
  scene.drag(x, y, x - finger.x, y - finger.y, (now - finger.t) / 1000);
  Object.assign(finger, { x, y, t: now });
});
function liftFinger(e, real) {
  if (finger?.id !== e.pointerId) return;
  const { moved, name } = finger, [x, y] = spot(e);
  finger = null;
  if (real) sound.touched();
  if (name) { if (real) sayName(); return; }
  scene.release(x, y, real && !moved, real);
  wakeScene();
}
sceneView.addEventListener('pointerup', (e) => liftFinger(e, true));
sceneView.addEventListener('pointercancel', (e) => liftFinger(e, false));

// MARK: 로켓. 행성까지 끌고 가면 타고 떠난다. 그냥 누르면 아무 행성으로나 간다

const DOCK = [112, 775, 176];          // 로켓이 서 있는 자리와 크기
const rocket = $('rocket'), rocketView = rocket.firstElementChild;
let ride = null;
{ const g = rocketView.getContext('2d'); g.translate(210, 200); g.rotate(0.3); drawRocket(g, 165, { t: 1000 }); }
function aimAt(body) { for (const b of bodies) b.face.classList.toggle('target', b === body); }
const DOME = [1256, 752, 180];          // 천문대 단추. 로켓과 마주 보는 오른쪽 아래
function parkRocket() { const s = scale, left = (innerWidth - 1366 * s) / 2; for (const [v, [x, y, d]] of [[rocket, DOCK], [dome, DOME]]) Object.assign(v.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: innerHeight / 2 + (y - 512 - d / 2) * s + 'px' }); }
function launch(p) { TRIP.to = p; go(TRIP); }
rocket.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || ride) return;
  ride = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, body: null };
  sound.touched();
  rocket.classList.add('held');
  try { rocket.setPointerCapture(e.pointerId); } catch {}
});
rocket.addEventListener('pointermove', (e) => {
  if (ride?.id !== e.pointerId) return;
  const dx = e.clientX - ride.x, dy = e.clientY - ride.y;
  if (!ride.moved && Math.hypot(dx, dy) < 14) return;
  if (!ride.moved) { ride.moved = true; sound.effect('hop'); tell(5, TRIP); }
  rocket.style.transform = `translate(${dx}px, ${dy}px)`;
  const best = bodies.map((b) => [Math.hypot(e.clientX - b.x, e.clientY - b.y) - b.r * scale, b]).sort((a, b) => a[0] - b[0])[0], body = best[0] < 62 * scale ? best[1] : null;
  if (body !== ride.body) { ride.body = body; aimAt(body); if (body) sound.effect('tok', 1.3); }
});
function dropRocket(e, real) {
  if (ride?.id !== e.pointerId) return;
  const { moved, body } = ride, from = rocket.style.transform;
  ride = null; aimAt(null); rocket.classList.remove('held'); rocket.style.transform = '';
  if (real && moved && body) return launch(body.p);
  if (real && !moved) return launch(PLANETS[Math.floor(Math.random() * PLANETS.length)]);
  if (from) rocket.animate([{ transform: from }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3, 0, .2, 1)' });
}
rocket.addEventListener('pointerup', (e) => dropRocket(e, true));
rocket.addEventListener('pointercancel', (e) => dropRocket(e, false));
rocket.addEventListener('click', (e) => { if (!e.detail) launch(PLANETS[Math.floor(Math.random() * PLANETS.length)]); });   // 자판으로 고를 때

// MARK: 숨바꼭질. 외계인은 늘 한 행성 뒤에 숨어 있고, 지도에서는 그 행성 뒤로 살짝 보인다

const palView = $('pal'), clue = Object.assign(document.createElement('canvas'), { width: 200, height: 200, className: 'peek' });
{ const g = clue.getContext('2d'); g.translate(100, 196); drawPal(g, 92, { t: 1000 }); }
const away = (id) => { const rest = PLANETS.filter((p) => p.id !== id); return rest[Math.floor(Math.random() * rest.length)].id; };
let hideout = away('jupiter'), peep = null, palTimer = 0, palFrame = 0, side = 1;
function meetPal() {
  clearTimeout(palTimer); cancelAnimationFrame(palFrame); palFrame = 0; peep = null;
  palView.getContext('2d').clearRect(0, 0, palView.width, palView.height);
  if (planet?.id === hideout) palTimer = setTimeout(peek, 2500 + Math.random() * 2500);
}
function peek() {
  if (!start.hidden || document.hidden || down.size) { palTimer = setTimeout(peek, 1500); return; }
  side = -side;
  const turn = (planet.id === 'saturn' ? 8 + Math.random() * 12 : 50 + Math.random() * 14) * side * Math.PI / 180;   // 토성은 고리에 가리지 않게 위쪽에서
  peep = { t: performance.now(), turn, caught: 0 };
  sound.effect('giggle', 1.25);
  palFrame = requestAnimationFrame(tickPal);
}
/** 얼굴이 나온 곳 (화면 좌표) */
const palAt = (out) => { const d = radius + out * scale; return [middle[0] + d * Math.sin(peep.turn), middle[1] - d * Math.cos(peep.turn)]; };
function tickPal() {
  palFrame = 0;
  if (!peep || !planet) return;
  const now = performance.now(), g = palView.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), t = now - peep.t, STAY = 7000;
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  let up = smooth(t / 600) * (1 - smooth((t - STAY) / 500)), jump = 0, over = t > STAY + 500;
  if (peep.caught) { const c = now - peep.caught; up = 1 - smooth((c - 1700) / 500); jump = Math.abs(Math.sin(c / 1700 * 3 * Math.PI)) * (c < 1700 ? 46 : 0); over = c > 2200; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, palView.width, palView.height);
  if (over) {
    const caught = peep.caught; peep = null;
    if (!caught) palTimer = setTimeout(peek, 3500 + Math.random() * 3500);
    return;
  }
  const [x, y] = palAt(-215 + 155 * up + jump);
  g.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr); g.rotate(peep.turn + 0.05 * Math.sin(now / 300));
  drawPal(g, 100 * scale, { t: now, joy: !!peep.caught, arms: peep.caught ? 1 : 0 });
  if (peep.caught) { const k = Math.min(1, (now - peep.caught) / 900); g.globalAlpha = 1 - k; for (let i = 0; i < 12; i++) { const a = i / 12 * FULL, r = (70 + 130 * k) * scale; drawStar(g, r * Math.cos(a), -100 * scale + r * Math.sin(a), 24 * scale, '#FFE27A', i); } g.globalAlpha = 1; }
  palFrame = requestAnimationFrame(tickPal);
}
/** 빼꼼 나온 외계인을 눌렀으면 true */
function catchPal(x, y, now) {
  if (!peep || now - peep.t < 200) return false;
  const [a, b] = palAt(50);
  if (Math.hypot(x - a, y - b) > 115 * scale) return false;
  if (!peep.caught) { peep.caught = now; hideout = away(planet.id); sound.effect('giggle'); tell(Math.floor(Math.random() * PAL.lines.length), PAL); }
  return true;
}

// MARK: 별똥별. 고르는 화면에 가끔 지나가고, 잡으면 반짝인다

const meteor = $('meteor'), meteorView = meteor.firstElementChild;
let meteorRun = null, meteorTimer = 0;
function paintMeteor(burst = 0) {
  const g = meteorView.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 480, 240); g.translate(360, 120);
  if (!burst) return drawMeteor(g, 40);
  g.globalAlpha = 1 - burst;
  for (let i = 0; i < 12; i++) { const a = i / 12 * FULL, r = 20 + 85 * burst; drawStar(g, r * Math.cos(a), r * Math.sin(a), 30 * (1 - 0.5 * burst), i % 2 ? '#FFE27A' : '#FFFFFF', i >> 1); }
  g.globalAlpha = 1;
}
function endMeteor() {
  meteorRun?.cancel(); meteorRun = null; meteor.hidden = true;
  clearTimeout(meteorTimer);
  if ((here === MAP || here === HILL) && !calm.matches) meteorTimer = setTimeout(flyMeteor, 9000 + Math.random() * 16000);
}
function flyMeteor() {
  if (!start.hidden || document.hidden || !late.hidden || !adult.hidden || ride || grab) { endMeteor(); return; }
  const w = 300 * scale, y = innerHeight * (0.12 + Math.random() * 0.25), fall = innerWidth * 0.22;
  Object.assign(meteor.style, { width: w + 'px', height: w / 2 + 'px' });
  paintMeteor(); meteor.hidden = false;
  const turn = `rotate(${Math.atan2(fall, innerWidth + 2 * w)}rad)`;
  const run = meteorRun = meteor.animate([{ transform: `translate(${-w}px, ${y}px) ${turn}` }, { transform: `translate(${innerWidth + w}px, ${y + fall}px) ${turn}` }], { duration: 5200, fill: 'both' });
  run.onfinish = endMeteor;
}
meteor.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (e.button > 0 || meteorRun?.playState !== 'running') return;
  const run = meteorRun, t = performance.now();
  run.pause(); sound.touched(); sound.effect('twinkle'); tell(0, METEOR);
  const burst = () => { if (meteorRun !== run) return; const k = (performance.now() - t) / 800; if (k >= 1) return endMeteor(); paintMeteor(Math.max(0.01, k)); requestAnimationFrame(burst); };
  burst();
});

function layoutFriends(w, h, s, left, dpr) {
  parkRocket(); placeCat();
  palView.width = Math.round(w * dpr); palView.height = Math.round(h * dpr);
  if (here !== MAP) return;
  const b = bodies.find((b) => b.p.id === hideout), d = b.r * 1.25 + 26;
  Object.assign(clue.style, { width: d * s + 'px', height: d * s + 'px', left: b.r * 0.35 * s + 'px', top: -(b.r * 0.88 + d * 0.18) * s + 'px' });
  if (clue.parentNode !== b.view) b.view.prepend(clue);
}

// MARK: 자물쇠, 어른 방, 잘 시간

function placeCat() { cat.place(here.id, ROOMS.has(here), scale, here === BED && BED.locked); }
/** 자물쇠는 오른쪽 위 구석에 있고, 메인 화면에서만 성운 단추 옆으로 비켜선다. */
function placeLock() {
  const s = scale, left = (innerWidth - 1366 * s) / 2, [x, y, d] = here === MAP && late.hidden ? [1000, 58, 80] : [1290, 76, 96];
  Object.assign(lock.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: (y - d / 2) * s + 'px' });
  Object.assign(lockWord.style, { height: d * 0.52 * s + 'px', left: left + (x - d * 0.6) * s + 'px', top: y * s + 'px' });
}
/** 집 단추와 자물쇠를 지금 자리에 맞춘다. 모두 잠들면 집 단추가 사라지고 어른만 열 수 있다. */
function settle() {
  const asleep = here === BED && BED.locked;
  home.hidden = !here.up || asleep;
  document.body.classList.toggle('asleep', asleep);
  checkLate();
  if (asleep !== $('cat').classList.contains('sleeping')) placeCat();
  lock.hidden = lockWord.hidden = here !== MAP && !asleep && late.hidden;
  placeLock();
  lock.setAttribute('aria-label', (asleep ? '아침이야' : '어른 방 열기') + ', 2초 동안 누르기');
}
/** 정한 시간이 지났으면 고르는 화면에서만 달님이 뜬다. 하던 놀이는 끊지 않는다. */
function checkLate() {
  const show = settings.late && adult.hidden && (here === MAP || ROOMS.has(here));
  if (show === !late.hidden) return;
  late.hidden = !show;
  if (show) sayLate();
}
function sayLate() { sound.say(tr(LATE)); }
setInterval(() => { if (!document.hidden) settle(); }, 1000);
$('late-moon').addEventListener('click', () => go(BED));

write(late.children[0], 'late-0'); write(late.children[2], 'late-1'); write(lockWord, 'lock');   // index.html에 적힌 글자 그림

// MARK: 언어. 메인 화면의 국기 별을 누르면 그 언어로 바뀌고, 바뀐 언어로 말한다

function markLanguage() {
  document.documentElement.lang = ENGLISH ? 'en' : 'ko';
  for (const v of tongues.children) v.setAttribute('aria-pressed', (v.lang === 'en') === ENGLISH);
}
for (const v of tongues.children) v.addEventListener('click', () => {
  sound.touched(); sound.effect('twinkle');
  if ((v.lang === 'en') !== ENGLISH) { setLanguage(v.lang); markLanguage(); sound.ready([...MAP.lines, ...CAT.lines].map(tr)); }
  v.firstElementChild.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 1 }], { duration: 600, easing: 'ease-in-out' });
  show(0); say(0);
});
markLanguage();
for (const [k] of Object.entries(sound.on)) sound.on[k] = settings.sound(k);
const refreshAdult = buildAdult(adult, {
  changed: (k, on) => { sound.turn(k, on); sound.touched(); sound.effect('pop'); },
  quiet: () => sound.stopAll(),
  listen: async (data) => { sound.unlock(); sound.touched(); const clip = await sound.ctx.decodeAudioData(data.slice(0)); sound.hush(); sound.play(clip); },
  close: () => { adult.hidden = true; sound.touched(); sound.effect('pop'); settle(); if (late.hidden) wakeMap(); },
  sleep: () => { adult.hidden = true; if (here === BED) settle(); else go(BED); },
});
let holding = 0;
function hold() {
  if (holding) return;
  sound.touched();
  lock.classList.add('held');
  holding = setTimeout(() => {
    unhold();
    sound.effect('done');
    if (here === BED && BED.locked) { settings.clear(); go(MAP); return; }
    sound.hush();
    adult.hidden = false; refreshAdult(); settle();
  }, 2000);
}
function unhold() { clearTimeout(holding); holding = 0; lock.classList.remove('held'); }
lock.addEventListener('pointerdown', (e) => { if (!e.button) hold(); });
for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'blur', 'keyup']) lock.addEventListener(n, unhold);
lock.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(); } });

// MARK: 말

let teller = MAP;                     // 지금 보이는 말의 주인. 보통은 here이고, 외계인이나 별똥별일 때도 있다
const shown = (i) => i === line && teller === here;
function show(i, whose = here) {
  line = i; teller = whose;
  lineView.src = wordArt(`${(whose === PAL || whose === CAT) && (planet ? planet.fg !== '#FFFFFF' : scene?.ink) ? whose.id + '-dark' : whose.id}-${i}`);
  lineView.alt = tr(whose.lines[i]);
  lineView.decode().then(layout, () => {});
}
function say(i, whose = here) { sound.say(tr(whose.lines[i])); if (whose === BED && i === 1) night(); }
function tell(i, whose = here) { if (i !== line || whose !== teller) show(i, whose); say(i, whose); if (i > 0 && whose !== CAT) cat.cheer(); }
// 이름을 누르면 영어로 불러 주고, 글자도 잠깐 영어로 바뀐다
let nameTimer = 0;
function writeName(english) {
  nameView.src = wordArt('name-' + here.id, english);
  nameView.alt = english ? callName(here.name).slice(0, -1) : [here.name, here.dates].filter(Boolean).join(' ');
  nameView.decode().then(layout, () => {});
}
function flipName() {
  nameView.animate([{ scale: 1 }, { scale: 1.12 }, { scale: 1 }], { duration: 500, easing: 'ease-in-out' });
  if (ENGLISH) return;
  clearTimeout(nameTimer); writeName(true);
  nameTimer = setTimeout(() => { if (!nameView.hidden) writeName(false); }, 2600);
}
function onName(x, y) {
  if (nameView.hidden) return false;
  const r = nameView.getBoundingClientRect(), pad = r.height * 0.2;    // 그림의 위아래는 빈 곳이다
  return x > r.left && x < r.right && y > r.top + pad && y < r.bottom - pad;
}
function sayName() { sound.effect('pop'); sound.hush(); sound.add(callName(here.name), flipName); }
/** 엄마 아빠가 녹음해 둔 "잘 자"가 있으면 이어서 들려준다. */
async function night() {
  const turn = sound.round;
  try {
    const data = await loadNight();
    if (!data || !sound.ctx) return;
    const clip = await sound.ctx.decodeAudioData(data);
    if (sound.round === turn) sound.follow(clip);
  } catch (e) { console.error(e); }
}

// MARK: 돌리기와 톡 누르기
// 화면 어디를 밀어도 돌고, 행성을 톡 누르면 저마다 다른 일이 생긴다. 손바닥이 같이 닿아도 가장 많이 움직인 손가락을 따른다.

const down = new Map();              // 손가락 -> 마지막 자리와 이번 프레임에 움직인 양
let far = 0, onPlanet = false, trail = [];

function near(x, y) {
  const dx = x - middle[0], dy = y - middle[1], ring = planet.rim?.[1];
  return Math.hypot(dx, dy) < radius * 1.1 || (!!ring && Math.hypot((dx * cosR - dy * sinR) / (radius * ring * 1.08), (dx * sinR + dy * cosR) / (radius * 0.95)) < 1);
}

// 그림이 커지며 나타나는 동안에도 누를 수 있도록, 손가락은 움직이지 않는 stage가 받는다
stage.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !planet) return;
  if (e.isPrimary) down.clear();     // 놓친 손가락이 있으면 잊는다
  if (!down.size) { far = 0; trail = []; onPlanet = false; speed = 0; turned = 0; toldTurning = false; sound.touched(); }
  onPlanet ||= near(e.clientX, e.clientY);
  down.set(e.pointerId, { x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  try { stage.setPointerCapture(e.pointerId); } catch {}
  wake();
});
stage.addEventListener('pointermove', (e) => {
  const f = down.get(e.pointerId);
  if (!f) return;
  f.dx += e.clientX - f.x; f.dy += e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
});
stage.addEventListener('pointerup', (e) => lift(e, true));
stage.addEventListener('pointercancel', (e) => lift(e, false));

function follow(now) {
  let best = 0, step = 0;
  for (const f of down.values()) {
    const along = f.dx * cosR - f.dy * sinR;   // 행성이 기운 방향으로 민 만큼
    if (Math.abs(along) > Math.abs(best)) best = along;
    step = Math.max(step, Math.hypot(f.dx, f.dy));
    f.dx = f.dy = 0;
  }
  if (!step) return;
  far += step;
  if (far <= radius * 0.07) return;
  moves = moves.filter((m) => !m.turning);     // 손가락이 이긴다
  const a = best / radius;
  trail = trail.filter((s) => now - s.t < 90);
  trail.push({ t: now, a });
  spin(a);
  turned += a;
  hint.classList.add('gone');
  if (!toldTurning && Math.abs(turned) > NOTCH) { toldTurning = true; if (!shown(2)) tell(2); }
}

function lift(e, real) {
  if (!down.has(e.pointerId)) return;
  const now = performance.now();
  follow(now);
  down.delete(e.pointerId);
  if (down.size) return;
  if (real) sound.touched();         // 전화 등으로 끊긴 소리는 손을 뗄 때만 다시 켤 수 있다
  if (far <= radius * 0.07) {
    if (!real || catchPal(e.clientX, e.clientY, now)) {} else if (onName(e.clientX, e.clientY)) sayName(); else if (onPlanet) tap(now);
  } else if (real) {
    const recent = trail.filter((s) => now - s.t < 90);
    const time = Math.max(0.03, (now - (recent[0]?.t ?? now)) / 1000);
    speed = Math.max(-9, Math.min(9, recent.reduce((n, s) => n + s.a, 0) / time));
  }
  wake();
}

/** 톡 눌렀을 때 행성마다 다른 일 */
function tap(now) {
  const { id, tap: { sound: name, toggle, time, face } } = planet;
  if (!toggle && time && moves.length) return;   // 한 번 도는 동안에는 또 돌지 않는다
  on = toggle ? !on : true;
  speed = 0;
  sound.effect(name);
  tell(on ? 1 : 0);
  if (toggle) { const from = globe.t, to = on ? 1 : 0; moves = []; move(now, time, (q) => { globe.t = from + (to - from) * q; }); }
  if (face && on) {                  // 보여 줄 것이 있는 쪽을 앞으로 돌린다
    const from = globe.angle, front = -planet.lon * Math.PI / 180, to = front + FULL * Math.round((from - front) / FULL);
    move(now, 900, (q, step) => spin((to - from) * step), { turning: true });
  }
  if (id === 'mercury') {            // 콩 부딪친 순간 앞을 보는 곳에 구덩이가 생긴다
    const was = globe.overAlpha;
    moves = [];
    globe.strike(now, FLIGHT);
    move(now, FLIGHT * 0.8, (q) => { globe.overAlpha = was * (1 - q); });
    move(now + FLIGHT, 120, (q, step) => { if (q === step) globe.over = 0; globe.overAlpha = q; });
  }
  if (id === 'mars' && on) globe.blow(now);
  if (id === 'jupiter') move(now, time, (q) => { globe.swirl = -FULL * q; });
  if (id === 'saturn') globe.scatter(now);
  if (id === 'uranus') move(now, time, (q, step) => spin(FULL * step), { turning: true });
  if (id === 'neptune') move(now, time, (q, step) => { globe.over += FULL * step; });
}
/** 천천히 시작해 천천히 멈추는 움직임. step은 이번에 나아간 만큼이다. */
function move(from, time, act, more) { moves.push({ from, time, act, q: 0, ...more }); }
function play(now) {
  for (const m of moves) {
    const k = Math.min(1, (now - m.from) / m.time);
    if (k <= 0) continue;
    const q = k * k * (3 - 2 * k), step = q - m.q;
    m.q = q; m.done = k === 1;
    m.act(q, step);
  }
  moves = moves.filter((m) => !m.done);
}

function spin(a) {
  globe.angle += a;
  globe.over += a * (planet.id === 'earth' ? 1.12 : 1);   // 지구 구름은 땅보다 조금 빨리 흐른다
  const k = Math.floor(globe.angle / NOTCH);
  if (k !== notch) { notch = k; sound.effect('tok'); }
}

// MARK: 움직일 때만 그린다

function wake() { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }
function tick() {
  const now = performance.now(), dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (!planet) { frame = 0; return; }
  follow(now);
  play(now);
  if (!down.size && speed) {
    spin(speed * dt);
    speed *= Math.exp(-1.7 * dt);
    if (Math.abs(speed) < 0.03) speed = 0;
  }
  globe.draw(now);
  frame = down.size || speed || moves.length || globe.ice.length ? requestAnimationFrame(tick) : 0;
}

// MARK: 켜고 끄기

function pause() { speed = 0; down.clear(); sound.stopAll(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (globe) { wake(); wakeMap(); wakeScene(); cat.wake(); } });
addEventListener('pagehide', pause);
addEventListener('resize', layout);

// 확대, 화면 끌림, 길게 누르기 메뉴를 막는다
for (const n of ['gesturestart', 'touchmove', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => { if (n !== 'touchmove' || !adult.contains(e.target)) e.preventDefault(); }, { passive: false });   // 어른 방은 작은 화면에서 밀어 볼 수 있다

speaker.addEventListener('click', () => { sound.touched(); sound.effect('tok'); say(line, teller); });
start.addEventListener('click', () => {
  sound.unlock();
  sound.touched();
  start.classList.add('gone');
  setTimeout(() => { start.hidden = true; }, 400);
  if (late.hidden) say(0); else sayLate();
}, { once: true });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

open(MAP);
sound.ready(CAT.lines.map(tr));
try {
  start.disabled = true;
  globe = new Globe(canvas);
  globe.onrestore = wake;
  // 다 받은 행성부터 지도에 나타난다
  await Promise.all([...[pictures.moon, pictures.river, pictures.spiral, starSheet].map((i) => i.decode()), globe.load(SUN).then(() => { drawThumb(SUN, sunPicture, 1); sunButton.lastChild.getContext('2d').drawImage(sunPicture, 0, 0); }),
    ...PLANETS.map((p, i) => globe.load(p).then(() => { drawThumb(p, thumbs[i], 0); drawThumb(p, bodies[i].picture, 1); readySpin(bodies[i]); bodies[i].lit = NaN; }))]);
  for (const s of SIGHTS) drawIcon(lobby.querySelector(`[data-id=${s.id}] canvas`).getContext('2d'), s);
  for (const s of GAMES) drawIcon(playroom.querySelector(`[data-id=${s.id}] canvas`).getContext('2d'), s);
  arrange();
  start.disabled = false;
} catch (e) {
  console.error(e);
  start.hidden = $('cat').hidden = dome.hidden = rocket.hidden = map.hidden = doors.hidden = gates.hidden = tongues.hidden = true;
  $('fail').hidden = false;
}
