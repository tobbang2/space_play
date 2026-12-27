import { Globe } from './globe.js';
import { Sound } from './sound.js';
import { PLANETS, MAP } from './planets.js';

// 자리는 시안(1366×1024) 기준
const NOTCH = 40 * Math.PI / 180, FULL = 2 * Math.PI, FLIGHT = 320;
const $ = (id) => document.getElementById(id);
const sky = $('sky'), canvas = $('globe'), hint = $('hint'), nameView = $('name'), lineView = $('line'), speaker = $('speaker'), start = $('start'), home = $('home'), next = $('next'), map = $('map');

const sound = new Sound();
const image = (src, alt) => Object.assign(new Image(), { src: `media/${src}.png`, alt });
let globe, planet = null;            // null이면 우주 지도
let middle = [0, 0], radius = 1, scale = 1, cosR = 1, sinR = 0;
let line = 0, speed = 0, notch = 0, turned = 0, toldTurning = false, on = false, moves = [];
let frame = 0, last = 0;

// MARK: 자리 잡기

function layout() {
  const w = innerWidth, h = innerHeight, s = scale = Math.min(w / 1366, h / 1024), left = (w - 1366 * s) / 2, dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [sky, canvas]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  drawSky(w, h, dpr);
  const box = (v, x, y, d) => Object.assign(v.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: h / 2 + (y - 512 - d / 2) * s + 'px' });
  const edge = (v, x, up, d) => Object.assign(v.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: h - (up + d / 2) * s + 'px' });
  edge(speaker, 120, 80, 120);
  edge(next, 1244, 122, 176);
  Object.assign(home.style, { width: 112 * s + 'px', height: 112 * s + 'px', left: left + 36 * s + 'px', top: 36 * s + 'px' });
  MAP.places.forEach(([x, y, r], i) => {
    const b = map.children[i], half = r * (PLANETS[i].rim?.[1] ?? 1);
    box(b, x, y, Math.max(150, half * 2));
    b.firstChild.style.width = half * 2 * THUMB * s + 'px';
    b.lastChild.style.height = 92 * s + 'px';
    b.lastChild.style.top = `calc(50% + ${(PLANETS[i].id === 'saturn' ? r * 1.12 : half) * s}px)`;
  });
  const place = (v, x, up) => { v.style.width = v.naturalWidth / 2 * s + 'px'; v.style.transform = `translate(${left + x * s}px, ${h - up * s}px) translateY(-50%)`; };
  place(lineView, 206, 80);
  if (!planet) return;
  middle = [left + planet.center[0] * s, h / 2 - (512 - planet.center[1]) * s];
  radius = planet.radius * s;
  place(nameView, 80, 282);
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
  g.fillStyle = (planet ?? MAP).dots;
  for (let i = 0; i < 60; i++) { const x = next() * w, y = next() * h, r = 1.4 + next() ** 3 * 4.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}

// MARK: 우주 지도와 행성 사이를 오가기

const THUMB = 1.04;                  // 작은 그림 둘레의 여백
/** 행성마다 작은 그림을 한 번 그려 지도와 다음 단추에 쓴다. */
const thumbs = PLANETS.map((p) => Object.assign(document.createElement('canvas'), { width: 560, height: 560 }));
function drawThumb(i) {
  const p = PLANETS[i], size = 560;
  canvas.width = canvas.height = size;
  globe.center = [size / 2, size / 2];
  globe.radius = size / 2 / THUMB / (p.rim?.[1] ?? 1);
  globe.show(p);
  globe.t = p.id === 'mars' ? 1 : 0;   // 화성은 먼지 없는 얼굴이 알아보기 쉽다
  globe.draw(performance.now());
  thumbs[i].getContext('2d').drawImage(canvas, 0, 0);
}

for (const [i, p] of PLANETS.entries()) {
  const b = Object.assign(document.createElement('button'), { disabled: true });
  b.setAttribute('aria-label', p.name);
  b.append(thumbs[i], Object.assign(image('name-' + p.id, ''), { draggable: false }));
  b.addEventListener('click', () => go(p));
  map.append(b);
}

function go(to) {
  if (to === planet) return;
  sound.touched(); sound.effect('pop');
  open(to);
  say(0);
}

function open(to) {
  planet = to;
  speed = 0; on = false; moves = []; down.clear();
  const look = planet ?? MAP;
  document.body.style.background = look.bg;
  document.querySelector('meta[name=theme-color]').content = look.bg;
  map.hidden = !!planet;
  for (const v of [canvas, hint, nameView, home, next]) v.toggleAttribute('hidden', !planet);
  if (planet) {
    const follower = PLANETS[(PLANETS.indexOf(planet) + 1) % PLANETS.length];
    next.setAttribute('aria-label', '다음은 ' + follower.name);
    next.querySelector('canvas').getContext('2d').clearRect(0, 0, 560, 560);
    next.querySelector('canvas').getContext('2d').drawImage(thumbs[PLANETS.indexOf(follower)], 0, 0);
    canvas.setAttribute('aria-label', planet.name + '. 손가락으로 밀면 돌아가요');
    cosR = Math.cos(planet.roll * Math.PI / 180); sinR = Math.sin(planet.roll * Math.PI / 180);
    hint.classList.remove('gone');
    nameView.src = `media/name-${planet.id}.png`; nameView.alt = planet.name;
    nameView.decode().then(layout, () => {});
    globe.show(planet);
    notch = Math.floor(globe.angle / NOTCH);
    canvas.getAnimations().forEach((x) => x.cancel());
    canvas.animate([{ opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1 }], { duration: 260, easing: 'ease-out' });
  }
  show(0);
  layout();
}
home.addEventListener('click', () => go(null));
next.addEventListener('click', () => go(PLANETS[(PLANETS.indexOf(planet) + 1) % PLANETS.length]));

// MARK: 말

const words = () => planet?.lines ?? [MAP.line];
function show(i) {
  line = i;
  lineView.src = planet ? `media/${planet.id}-${i}.png` : 'media/map.png';
  lineView.alt = words()[i];
  lineView.decode().then(layout, () => {});
}
function say(i) { sound.say(words()[i]); }
function tell(i) { if (i !== line) show(i); say(i); }

// MARK: 돌리기와 톡 누르기
// 화면 어디를 밀어도 돌고, 행성을 톡 누르면 저마다 다른 일이 생긴다. 손바닥이 같이 닿아도 가장 많이 움직인 손가락을 따른다.

const down = new Map();              // 손가락 -> 마지막 자리와 이번 프레임에 움직인 양
let far = 0, onPlanet = false, trail = [];

function near(x, y) {
  const dx = x - middle[0], dy = y - middle[1], ring = planet.rim?.[1];
  return Math.hypot(dx, dy) < radius * 1.1 || (!!ring && Math.hypot((dx * cosR - dy * sinR) / (radius * ring * 1.08), (dx * sinR + dy * cosR) / (radius * 0.95)) < 1);
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !planet) return;
  if (e.isPrimary) down.clear();     // 놓친 손가락이 있으면 잊는다
  if (!down.size) { far = 0; trail = []; onPlanet = false; speed = 0; turned = 0; toldTurning = false; sound.touched(); }
  onPlanet ||= near(e.clientX, e.clientY);
  down.set(e.pointerId, { x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  wake();
});
canvas.addEventListener('pointermove', (e) => {
  const f = down.get(e.pointerId);
  if (!f) return;
  f.dx += e.clientX - f.x; f.dy += e.clientY - f.y;
  f.x = e.clientX; f.y = e.clientY;
});
canvas.addEventListener('pointerup', (e) => lift(e, true));
canvas.addEventListener('pointercancel', (e) => lift(e, false));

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
  if (!toldTurning && Math.abs(turned) > NOTCH) { toldTurning = true; if (line !== 2) tell(2); }
}

function lift(e, real) {
  if (!down.has(e.pointerId)) return;
  const now = performance.now();
  follow(now);
  down.delete(e.pointerId);
  if (down.size) return;
  if (real) sound.touched();         // 전화 등으로 끊긴 소리는 손을 뗄 때만 다시 켤 수 있다
  if (far <= radius * 0.07) {
    if (real && onPlanet) { tap(now); }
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
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (globe) wake(); });
addEventListener('pagehide', pause);
addEventListener('resize', layout);

// 확대, 화면 끌림, 길게 누르기 메뉴를 막는다
for (const n of ['gesturestart', 'touchmove', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });

speaker.addEventListener('click', () => { sound.touched(); sound.effect('tok'); say(line); });
start.addEventListener('click', () => {
  sound.unlock();
  sound.touched();
  start.classList.add('gone');
  setTimeout(() => { start.hidden = true; }, 400);
  say(0);
}, { once: true });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

open(null);
try {
  start.disabled = true;
  globe = new Globe(canvas);
  globe.onrestore = wake;
  // 다 받은 행성부터 지도에 나타난다
  await Promise.all(PLANETS.map((p, i) => globe.load(p).then(() => { drawThumb(i); map.children[i].disabled = false; })));
  start.disabled = false;
} catch (e) {
  console.error(e);
  start.hidden = map.hidden = true;
  $('fail').hidden = false;
}
