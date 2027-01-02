// 우주고양이. 어느 장소에나 따라다니고, 누르면 요술봉에서 무언가 나온다. 말하는 동안 입을 움직이고, 새로운 일이 생기면 같이 기뻐한다.
import { drawStar } from './scenes.js';

// 첫 줄은 인사, 나머지는 요술봉에서 나오는 것(MAGIC)과 차례가 같다
export const CAT = { id: 'cat', lines: ['야옹! 나는 우주고양이야.', '반짝반짝 별이 나왔다!', '하트가 퐁퐁! 사랑해.', '꽃이 활짝 피었네!', '물고기다! 냠냠, 맛있겠다.', '비눗방울이 둥둥!'] };
// 장소마다 비어 있는 자리 [가운데 x, y, 크기] (시안 1366×1024 기준). 로켓 여행에는 없다
const SPOTS = { map: [290, 810, 184], room: [1254, 872, 232], other: [1262, 704, 204], whois: [1232, 210, 260], sizes: [1034, 930, 170], hop: [1232, 180, 250], paint: [1262, 108, 190], goodnight: [1190, 262, 240], trip: null };

const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const oval = (g, x, y, a, b, color, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, a, b, turn, 0, FULL); g.fill(); };
const WAND = [0.267, -0.223];          // 요술봉 끝의 별 (가운데가 0,0, 너비가 1)

// 그림은 표정마다 한 장이고 자리가 똑같다 (tools/make_cat.mjs, use_cat.mjs). 오른쪽에 있을 때는 뒤집어서 요술봉이 화면 가운데를 본다
const FACES = Object.fromEntries(['idle', 'blink', 'talk', 'joy', 'sleep'].map((n) => [n, Object.assign(new Image(), { src: `media/cat-${n}.webp` })]));

// 요술봉에서 나오는 것. 가운데가 0,0이고 반지름은 r쯤
const PINKS = ['#FF9DB8', '#FFC94F', '#A8E6FF', '#E3C8FF', '#FFB08A'];
export const MAGIC = [
  (g, r, i) => drawStar(g, 0, 0, r * 1.25, ['#FFE27A', '#FFFFFF', '#FFB3C7', '#A8E6FF', '#C9F5B8', '#E3C8FF', '#FFD9B0'][i % 7], i),
  (g, r, i) => { g.fillStyle = ['#FF6F91', '#FF9DB8', '#FF8468'][i % 3]; g.beginPath(); g.moveTo(0, r * 0.85); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.75, -r * 1.15, 0, -r * 0.4); g.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.85); g.fill(); },
  (g, r, i) => { for (let k = 0; k < 5; k++) { const a = k / 5 * FULL; oval(g, r * 0.58 * Math.cos(a), r * 0.58 * Math.sin(a), r * 0.47, r * 0.36, PINKS[i % 5], a); } oval(g, 0, 0, r * 0.32, r * 0.32, i % 5 === 1 ? '#FF8468' : '#FFF0A8'); },
  (g, r, i) => { const c = ['#FF9A5A', '#7FD1E8', '#FFD257'][i % 3]; g.fillStyle = c; g.beginPath(); g.moveTo(r * 0.5, 0); g.lineTo(r * 1.25, -r * 0.55); g.lineTo(r * 1.25, r * 0.55); g.fill(); oval(g, -r * 0.1, 0, r * 0.85, r * 0.52, c); oval(g, 0, r * 0.1, r * 0.3, r * 0.17, 'rgb(255 255 255 / .5)'); oval(g, -r * 0.5, -r * 0.1, r * 0.13, r * 0.13, '#2D2350'); },
  (g, r) => { const f = g.createRadialGradient(0, 0, r * 0.5, 0, 0, r); f.addColorStop(0, 'rgb(190 230 255 / .08)'); f.addColorStop(0.8, 'rgb(200 180 255 / .3)'); f.addColorStop(1, 'rgb(160 240 255 / .85)'); oval(g, 0, 0, r, r, f); oval(g, -r * 0.38, -r * 0.42, r * 0.2, r * 0.13, 'rgb(255 255 255 / .9)', -0.7); },
];

/** 고양이를 움직이게 한다. api: effect(효과음, 높이), tell(CAT의 몇 번째 말), touched(), talking(), calm() */
export function buildCat(view, magic, api) {
  const picture = view.firstElementChild, g = picture.getContext('2d'), m = magic.getContext('2d');
  let scale = 1, left = 0, dpr = 1, spot = null, asleep = false, joyUntil = 0, waveAt = -1e9, next = -1, bits = [], frame = 0, timer = 0, hold = null;
  const visible = () => spot && !view.hidden;
  let face = 'idle', old = 'idle', turnedAt = -1e9;
  function paint(now) {
    const n = picture.width, still = api.calm(), w = (now - waveAt) / 700, wave = w < 1 && !still ? Math.sin(w * 2 * FULL) * (1 - w) : 0;
    const want = asleep ? 'sleep' : now < joyUntil || hold?.moved ? 'joy' : api.talking() ? (Math.sin(now / 83) + Math.sin(now / 47) > -0.2 ? 'talk' : 'idle') : now % 4300 < 140 ? 'blink' : 'idle';
    if (want !== face && now - turnedAt > 90) { old = face; face = want; turnedAt = now; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.imageSmoothingQuality = 'high';
    g.translate(n / 2, n / 2); if (spot[0] > 683) g.scale(-1, 1);
    g.rotate((still ? 0 : 0.035 * Math.sin(now / 1100)) + 0.14 * wave); g.scale(0.96 + 0.04 * wave, 0.96 - 0.04 * wave);
    const k = clamp((now - turnedAt) / 110), put = (name) => FACES[name].naturalWidth && g.drawImage(FACES[name], -n / 2, -n / 2, n, n);
    if (k < 1) put(old); g.globalAlpha = k; put(face); g.globalAlpha = 1;
    if (!asleep) {                     // 요술봉의 별은 은은하게 숨 쉬고, 휘두르면 환해진다
      const r = n * (0.1 + 0.015 * Math.sin(now / 500) + 0.1 * Math.max(0, 1 - Math.max(0, w))), f = g.createRadialGradient(WAND[0] * n, WAND[1] * n, 0, WAND[0] * n, WAND[1] * n, r);
      f.addColorStop(0, 'rgb(255 240 190 / .6)'); f.addColorStop(1, 'rgb(255 226 150 / 0)'); oval(g, WAND[0] * n, WAND[1] * n, r, r, f);
    }
  }
  function paintBits(now) {
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, magic.width, magic.height);
    bits = bits.filter((b) => now - b.t < b.life);
    for (const b of bits) {
      const s = (now - b.t) / 1000; if (s < 0) continue;
      const k = (now - b.t) / b.life, far = (1 - Math.exp(-1.7 * s)) / 1.7, size = b.r * Math.min(1, s * 4) * scale * dpr;
      m.setTransform(1, 0, 0, 1, (b.x + b.vx * far + 12 * Math.sin(s * 3 + b.i)) * dpr, (b.y + b.vy * far + b.fall * s * s) * dpr);
      m.rotate(b.turn * Math.sin(s * 2 + b.i)); if (b.kind === 3 && b.vx > 0) m.scale(-1, 1); m.globalAlpha = 1 - clamp(k * 3 - 2);   // 물고기는 가는 쪽을 본다
      MAGIC[b.kind](m, size, b.i);
    }
    m.globalAlpha = 1;
    magic.hidden = !bits.length;
  }
  // 가만히 있을 때는 1초에 20번쯤만 그려서 배터리를 아낀다
  function tick() {
    frame = 0; if (!visible()) { if (bits.length) { bits = []; paintBits(0); } return; }
    const now = performance.now(), busy = bits.length || hold || now - waveAt < 700 || now - turnedAt < 110;
    paint(now); if (bits.length) paintBits(now);
    if (busy) frame = requestAnimationFrame(tick);
    else if (!api.calm() || now < joyUntil || api.talking()) timer = setTimeout(() => { frame = requestAnimationFrame(tick); }, 45);
  }
  function wake() { clearTimeout(timer); if (!frame) frame = requestAnimationFrame(tick); }
  function cast() {
    if (asleep) return;
    const now = performance.now(); if (now - waveAt < 600) return;
    api.touched(); waveAt = now; joyUntil = now + 2600;
    const kind = next; next = (next + 1) % MAGIC.length;
    if (kind < 0) { api.effect('meow'); api.tell(0); return wake(); }   // 처음에는 인사
    const b = view.getBoundingClientRect(), x = b.left + b.width * (0.5 + WAND[0] * 0.96 * (spot[0] > 683 ? -1 : 1)), y = b.top + b.height * (0.5 + WAND[1] * 0.96), cx = innerWidth / 2 - x, cy = innerHeight * 0.4 - y, aim = Math.atan2(cy, cx);
    for (let i = 0; i < 26; i++) {      // 화면 가운데 쪽으로 부채꼴로 퍼진다
      const a = aim + (Math.random() - 0.5) * 1.5, v = (350 + Math.random() * 1300) * scale;
      bits.push({ kind, i, x, y, vx: v * Math.cos(a), vy: v * Math.sin(a), fall: (kind === 4 ? -14 : 16) * scale, r: 22 + Math.random() * 26, turn: 0.5, t: now + i * 22, life: 2600 + Math.random() * 900 });
    }
    if (bits.length > 80) bits = bits.slice(-80);
    api.effect('meow', 1 + 0.08 * kind); setTimeout(() => api.effect('twinkle'), 180); api.tell(kind + 1); wake();
  }
  view.addEventListener('pointerdown', (e) => { if (e.button > 0 || hold || asleep) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { view.setPointerCapture(e.pointerId); } catch {} wake(); });
  view.addEventListener('pointermove', (e) => {       // 안고 다닐 수도 있다
    if (hold?.id !== e.pointerId) return;
    const dx = e.clientX - hold.x, dy = e.clientY - hold.y; if (!hold.moved && Math.hypot(dx, dy) < 14) return;
    if (!hold.moved) { hold.moved = true; api.touched(); api.effect('meow', 1.15); }
    view.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const drop = (e, real) => {
    if (hold?.id !== e.pointerId) return;
    const { moved } = hold, from = view.style.transform; hold = null; view.style.transform = '';
    if (moved) view.animate([{ transform: from }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3, 0, .2, 1)' }); else if (real) cast();
    wake();
  };
  view.addEventListener('pointerup', (e) => drop(e, true)); view.addEventListener('pointercancel', (e) => drop(e, false));
  view.addEventListener('click', (e) => { if (!e.detail) cast(); });   // 자판으로 고를 때
  for (const i of Object.values(FACES)) i.addEventListener('load', wake);
  return {
    wake,
    /** 새로운 일이 생기면 같이 기뻐한다 */
    cheer() { joyUntil = performance.now() + 1800; wake(); },
    /** id: 장소 이름, room: 고르는 화면인가 */
    place(id, room, s, sleep) {
      spot = id in SPOTS ? SPOTS[id] : SPOTS[room ? 'room' : 'other']; asleep = sleep; view.hidden = !spot; view.disabled = sleep; view.classList.toggle('sleeping', sleep);
      if (!spot) return wake();
      scale = s; left = (innerWidth - 1366 * s) / 2; dpr = Math.min(devicePixelRatio || 1, 2);
      const [x, y, d] = spot, n = Math.round(d * s * dpr), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
      Object.assign(view.style, { width: d * s + 'px', height: d * s + 'px', left: left + (x - d / 2) * s + 'px', top: innerHeight / 2 + (y - 512 - d / 2) * s + 'px' });
      if (picture.width !== n) picture.width = picture.height = n;
      if (magic.width !== w || magic.height !== h) { magic.width = w; magic.height = h; }
      paint(performance.now()); wake();
    },
    clear() { bits = []; paintBits(0); hold = null; view.style.transform = ''; },
  };
}
