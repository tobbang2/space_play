import { Saturn, ROLL } from './saturn.js';
import { Sound } from './sound.js';

// 자리는 시안의 토성 화면(1366×1024) 기준
const LINES = ['토성은 커다란 고리를 둘렀어.', '고리는 얼음이랑 돌 조각이 모인 거야!', '토성도 빙글빙글 아주 빨리 돌아.'];
const CENTER = [792, 412], RADIUS = 215, NOTCH = 40 * Math.PI / 180;
const $ = (id) => document.getElementById(id);
const sky = $('sky'), canvas = $('saturn'), hint = $('hint'), nameView = $('name'), lineView = $('line'), speaker = $('speaker'), start = $('start');
const cosR = Math.cos(ROLL), sinR = Math.sin(ROLL);

const sound = new Sound();
const pictures = LINES.map((text, i) => Object.assign(new Image(), { src: `media/line${i}.png`, alt: text }));
let saturn, middle = [0, 0], radius = 1;
let line = 0, speed = 0, notch = 0, turned = 0, toldTurning = false;
let frame = 0, last = 0;

// MARK: 자리 잡기

function layout() {
  const w = innerWidth, h = innerHeight, s = Math.min(w / 1366, h / 1024), left = (w - 1366 * s) / 2, dpr = Math.min(devicePixelRatio || 1, 2);
  middle = [left + CENTER[0] * s, h / 2 - (512 - CENTER[1]) * s];
  radius = RADIUS * s;
  for (const c of [sky, canvas]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  drawSky(w, h, dpr);
  if (saturn) { saturn.center = [middle[0] * dpr, canvas.height - middle[1] * dpr]; saturn.radius = radius * dpr; saturn.draw(performance.now()); }

  Object.assign(hint.style, { width: 250 * s + 'px', height: 80 * s + 'px', transform: `translate(${middle[0] + (18 - 125) * s}px, ${middle[1] + (134 - 40) * s}px) rotate(${-ROLL}rad)` });
  Object.assign(speaker.style, { width: 120 * s + 'px', height: 120 * s + 'px', left: left + 60 * s + 'px', top: h - 140 * s + 'px' });
  const place = (v, x, up) => { v.style.width = v.naturalWidth / 2 * s + 'px'; v.style.transform = `translate(${left + x * s}px, ${h - up * s}px) translateY(-50%)`; };
  place(nameView, 80, 282);
  place(lineView, 206, 80);
}

function drawSky(w, h, dpr) {
  const g = sky.getContext('2d');
  let seed = 77;
  const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / (1 << 24); };
  g.scale(dpr, dpr);
  g.fillStyle = 'rgb(158 128 217 / .85)';
  for (let i = 0; i < 60; i++) { const x = next() * w, y = next() * h, r = 1.4 + next() ** 3 * 4.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
}

// MARK: 말

function show(i) {
  line = i;
  lineView.src = pictures[i].src;
  lineView.alt = LINES[i];
  lineView.decode().then(layout, () => {});
}
function tell(i) { if (i !== line) show(i); sound.say(LINES[i]); }

// MARK: 돌리기와 톡 누르기
// 화면 어디를 밀어도 돌고, 토성을 톡 누르면 얼음이 튄다. 손바닥이 같이 닿아도 가장 많이 움직인 손가락을 따른다.

const down = new Map();              // 손가락 -> 마지막 자리와 이번 프레임에 움직인 양
let far = 0, onSaturn = false, trail = [];

function near(x, y) {
  const dx = x - middle[0], dy = y - middle[1];
  return Math.hypot(dx, dy) < radius * 1.1 || Math.hypot((dx * cosR - dy * sinR) / (radius * 2.5), (dx * sinR + dy * cosR) / (radius * 0.95)) < 1;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  if (e.isPrimary) down.clear();     // 놓친 손가락이 있으면 잊는다
  if (!down.size) { far = 0; trail = []; onSaturn = false; speed = 0; turned = 0; toldTurning = false; sound.touched(); }
  onSaturn ||= near(e.clientX, e.clientY);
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
    const along = f.dx * cosR - f.dy * sinR;   // 토성이 기운 방향으로 민 만큼
    if (Math.abs(along) > Math.abs(best)) best = along;
    step = Math.max(step, Math.hypot(f.dx, f.dy));
    f.dx = f.dy = 0;
  }
  if (!step) return;
  far += step;
  if (far <= radius * 0.07) return;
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
    if (real && onSaturn) { saturn.scatter(now); sound.effect('ice'); tell(1); }
  } else if (real) {
    const recent = trail.filter((s) => now - s.t < 90);
    const time = Math.max(0.03, (now - (recent[0]?.t ?? now)) / 1000);
    speed = Math.max(-9, Math.min(9, recent.reduce((n, s) => n + s.a, 0) / time));
  }
  wake();
}

function spin(a) {
  saturn.angle += a;
  const k = Math.floor(saturn.angle / NOTCH);
  if (k !== notch) { notch = k; sound.effect('tok'); }
}

// MARK: 움직일 때만 그린다

function wake() { if (!frame) { last = 0; frame = requestAnimationFrame(tick); } }
function tick() {
  const now = performance.now(), dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  follow(now);
  if (!down.size && speed) {
    spin(speed * dt);
    speed *= Math.exp(-1.7 * dt);
    if (Math.abs(speed) < 0.03) speed = 0;
  }
  saturn.draw(now);
  frame = down.size || speed || saturn.ice.length ? requestAnimationFrame(tick) : 0;
}

// MARK: 켜고 끄기

function pause() { speed = 0; down.clear(); sound.stopAll(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (saturn) wake(); });
addEventListener('pagehide', pause);
addEventListener('resize', layout);

// 확대, 화면 끌림, 길게 누르기 메뉴를 막는다
for (const n of ['gesturestart', 'touchmove', 'dblclick', 'contextmenu']) document.addEventListener(n, (e) => e.preventDefault(), { passive: false });

speaker.addEventListener('click', () => { sound.touched(); sound.effect('tok'); sound.say(LINES[line]); });
start.addEventListener('click', () => {
  sound.unlock();
  sound.touched();
  start.classList.add('gone');
  setTimeout(() => { start.hidden = true; }, 400);
  sound.say(LINES[0]);
}, { once: true });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

nameView.decode().then(layout, () => {});
show(0);
layout();
try {
  start.disabled = true;
  saturn = new Saturn(canvas);
  saturn.onrestore = wake;
  await saturn.load();
  layout();
  start.disabled = false;
} catch (e) {
  console.error(e);
  start.hidden = hint.hidden = canvas.hidden = true;
  $('fail').hidden = false;
}
