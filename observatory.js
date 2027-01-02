// 천문대: 고르는 화면(OBSERVATORY)과 손으로 해 보는 체험 여섯 가지. 화면 규칙은 scenes.js와 같다.
// icon(g, api): 560×560 단추 그림. 그림 파일이 없어서 모두 코드로 그린다.
import { drawStar, drawIce } from './scenes.js';
import { drawPal } from './friends.js';

export const OBSERVATORY = {
  id: 'observatory', name: '천문대', bg: '#1B2A66', dots: '#A9BDF5', lines: ['천문대에 왔어! 뭐부터 볼까?'],
  ring: { size: 250, label: 92, spots: [[300, 330], [683, 330], [1066, 330], [300, 672], [683, 672], [1066, 672]], title: [683, 104] },
};
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (k) => k * k * (3 - 2 * k);
const near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r, mix = (a, b, k) => a + (b - a) * k;
const toward = (from, to, dt, speed = 6) => (Math.abs(to - from) < 0.002 ? to : to + (from - to) * Math.exp(-speed * dt));
const disc = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, FULL); g.fill(); };
/** 가운데가 밝고 가장자리로 사라지는 빛. color는 'r g b' */
function glow(g, x, y, from, to, color, alpha) {
  const f = g.createRadialGradient(x, y, from, x, y, to);
  f.addColorStop(0, `rgb(${color} / ${alpha})`); f.addColorStop(1, `rgb(${color} / 0)`);
  disc(g, x, y, to, f);
}
const ball = (g, img, x, y, r) => g.drawImage(img, x - r * 1.04, y - r * 1.04, r * 2.08, r * 2.08);
/** 늘 같은 자리에 흩어 놓은 수 */
const scatter = (n, seed = 7) => Array.from({ length: n }, () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) / (1 << 24); });

// MARK: 망원경. 맨눈에는 점으로 보이는 것이 렌즈 안에서는 크게 보인다

const LENS = 200, ZOOM = 3.2, FIELD = (() => { const v = scatter(330, 41); return Array.from({ length: 110 }, (_, i) => [v[i * 3] * 1500 - 67, v[i * 3 + 1] * 900, 1.3 + v[i * 3 + 2] ** 3 * 3]); })();
const TARGETS = [
  { at: [330, 260], color: '#FFE3A1', draw: (g, api) => { const r = 150; g.drawImage(api.face('saturn'), -r, -r, 2 * r, 2 * r); } },
  { at: [720, 180], color: '#FFD9B0', draw: (g, api) => {
    for (const [x, r] of [[-165, 8], [-112, 10], [118, 9], [160, 10]]) disc(g, x, x * -0.14, r, '#FFF3D6');   // 갈릴레이가 본 달 네 개
    ball(g, api.face('jupiter'), 0, 0, 78);
  } },
  { at: [1130, 300], color: '#FFF8E0', draw: (g, api) => ball(g, api.pictures.moon, 0, 0, 165) },
  { at: [900, 600], color: '#FFE9A8', draw: (g) => { glow(g, -44, 12, 4, 110, '255 196 84', 0.7); glow(g, 66, -30, 3, 80, '110 170 255', 0.8); drawStar(g, -44, 12, 76, '#FFD257'); drawStar(g, 66, -30, 52, '#9CC8FF'); } },
  { at: [610, 440], color: '#D5CCFF', draw: (g, api) => { g.rotate(-0.5); g.scale(1, 0.5); g.drawImage(api.pictures.spiral, -185, -185, 370, 370); } },
];
function drawTube(g, x, y, r) {
  g.lineWidth = r * 0.2; g.strokeStyle = '#3A4A92'; g.beginPath(); g.arc(x, y, r * 1.07, 0, FULL); g.stroke();
  g.lineWidth = r * 0.07; g.strokeStyle = '#FFBE36'; g.beginPath(); g.arc(x, y, r * 1.0, 0, FULL); g.stroke();
  g.lineWidth = r * 0.03; g.strokeStyle = 'rgb(255 255 255 / .5)'; g.beginPath(); g.arc(x, y, r * 1.1, -2.5, -1.5); g.stroke();
}
const scope = {
  id: 'scope', name: '망원경', bg: '#0E1544', dots: '#0E1544',
  lines: ['망원경을 움직여서 반짝이는 걸 찾아봐!', '토성이다! 고리까지 보이네.', '목성이다! 옆에 작은 달이 네 개나 있어.', '달이다! 동글동글 구덩이가 보여.', '별이 두 개였어! 노란 별이랑 파란 별.', '은하다! 별이 아주아주 많이 모여 있어.', '다 찾았다! 망원경은 먼 것도 크게 보여 줘.'],
  start(api) { this.api = api; this.x = this.gx = 720; this.y = this.gy = 385; this.found = new Set(); this.seen = -1; this.since = 0; this.told = false; this.doneAt = 0; this.held = false; },
  draw(g, now, dt) {
    const hit = TARGETS.findIndex(({ at }) => near(this.gx, this.gy, ...at, 88)), [tx, ty] = hit < 0 ? [this.gx, this.gy] : TARGETS[hit].at;   // 가까이 가면 저절로 맞춰진다
    this.x = toward(this.x, tx, dt, 11); this.y = toward(this.y, ty, dt, 11);
    if (hit !== this.seen) { this.seen = hit; this.since = now; this.told = false; }
    if (hit >= 0 && !this.told && now - this.since > 380) {
      this.told = true;
      if (!this.found.has(hit)) { this.found.add(hit); if (this.found.size === TARGETS.length) this.doneAt = now; this.api.effect('star', 0.9 + this.found.size * 0.12); }
      this.api.tell(hit + 1);
    }
    if (this.doneAt && now - this.doneAt > 5500 && !this.held) { this.doneAt = 0; this.api.effect('done'); this.api.tell(6); }
    for (const [x, y, r] of FIELD) disc(g, x, y, r, 'rgb(190 205 255 / .75)');
    TARGETS.forEach(({ at: [x, y], color }, i) => {
      const beat = 0.5 + 0.5 * Math.sin(now / 420 + i * 1.7), got = this.found.has(i);
      glow(g, x, y, 2, 48 + 14 * beat, '255 236 170', got ? 0.25 : 0.55);
      drawStar(g, x, y, got ? 24 : 26 + 9 * beat, color);
    });
    g.save();
    g.beginPath(); g.arc(this.x, this.y, LENS, 0, FULL); g.clip();
    g.fillStyle = '#060A2B'; g.fillRect(this.x - LENS, this.y - LENS, 2 * LENS, 2 * LENS);
    const big = (x, y) => [this.x + (x - this.x) * ZOOM, this.y + (y - this.y) * ZOOM];
    for (const [x, y, r] of FIELD) { const [a, b] = big(x, y); if (near(a, b, this.x, this.y, LENS + 12)) disc(g, a, b, r * 1.9, '#DCE4FF'); }
    for (const t of TARGETS) { const [a, b] = big(...t.at); if (near(a, b, this.x, this.y, LENS + 190)) { g.save(); g.translate(a, b); t.draw(g, this.api); g.restore(); } }
    const f = g.createRadialGradient(this.x, this.y, LENS * 0.72, this.x, this.y, LENS); f.addColorStop(0, '#0000'); f.addColorStop(1, 'rgb(2 4 24 / .7)');
    disc(g, this.x, this.y, LENS, f);
    g.restore();
    drawTube(g, this.x, this.y, LENS);
    return true;
  },
  aim(x, y) { this.gx = clamp(x, 130, 1240); this.gy = clamp(y, 120, 690); },
  press(x, y) { this.held = true; if (near(x, y, this.x, this.y, LENS)) this.off = [this.x - x, this.y - y]; else { this.off = [0, 0]; this.aim(x, y); this.api.effect('whoosh', 1.3); } },
  drag(x, y) { this.aim(x + this.off[0], y + this.off[1]); },
  release(x, y, tapped) { this.held = false; if (tapped && this.seen >= 0 && this.told) { this.api.effect('pop'); this.api.tell(this.seen + 1); } },
  icon(g, api) {
    for (const [x, y, r] of [[90, 130, 26], [470, 110, 34], [450, 455, 24], [110, 430, 32]]) drawStar(g, x, y, r);
    disc(g, 280, 285, 165, '#060A2B'); g.drawImage(api.face('saturn'), 130, 135, 300, 300); drawTube(g, 280, 285, 165);
  },
};

// MARK: 태양. 바로 보지 않고 태양 안경으로 본다. 흑점은 밀면 같이 돌고, 불꽃 고리가 솟는다

const SPOTS = [[-0.35, 0.28, 0.1], [-0.17, 0.2, 0.06], [0.5, -0.3, 0.085], [1.5, 0.22, 0.1], [2.5, -0.2, 0.09], [3.6, 0.3, 0.08], [4.5, -0.26, 0.1]];   // 경도, 위도, 크기
function drawSpots(g, x, y, r, turn) {
  for (const [lon, lat, size] of SPOTS) {
    const a = lon + turn, c = Math.cos(a); if (c < 0.12) continue;
    const px = x + r * Math.cos(lat) * Math.sin(a), py = y - r * Math.sin(lat);
    for (const [k, color] of [[1, 'rgb(150 52 12 / .6)'], [0.58, '#3B1208']]) { g.fillStyle = color; g.beginPath(); g.ellipse(px, py, r * size * k * c, r * size * k * 0.85, 0, 0, FULL); g.fill(); }
  }
}
/** 태양 가장자리에서 솟는 불꽃 고리 */
function drawLoops(g, x, y, r, k, now) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  [[-0.7, 0.34, 1], [0.75, 0.25, 0.72], [2.75, 0.3, 0.85]].forEach(([at, wide, tall], i) => {
    const up = r * (1 + 0.52 * tall * k * (1 + 0.07 * Math.sin(now / 500 + i * 2)));
    const P = (a, d) => [d * Math.cos(a), d * Math.sin(a)];
    for (const [w, color] of [[0.13, 'rgb(255 84 40 / .55)'], [0.065, '#FF9A3D'], [0.022, '#FFF0B8']]) {
      g.strokeStyle = color; g.lineWidth = r * w; g.beginPath(); g.moveTo(...P(at - wide / 2, r * 0.97)); g.bezierCurveTo(...P(at - wide * 0.8, up), ...P(at + wide * 0.8, up), ...P(at + wide / 2, r * 0.97)); g.stroke();
    }
  });
  g.restore();
}
const sunny = {
  id: 'sunny', name: '태양', bg: '#7A2E3E', dots: '#F0A08A',
  lines: ['태양은 너무 밝아서 눈으로 바로 보면 안 돼!', '특별한 안경으로 보니까 까만 점이 있네. 흑점이야!', '화르르! 불꽃이 고리처럼 솟아올랐어.'],
  start(api) { this.api = api; this.sun = api.close('sun'); this.at = 0; this.card = this.fire = 0; this.turn = 0; this.speed = 0; this.held = false; },
  draw(g, now, dt) {
    const x = 770, y = 385, r = 262;
    this.card = toward(this.card, this.at ? 1 : 0, dt, 5); this.fire = toward(this.fire, this.at === 2 ? 1 : 0, dt, 3);
    if (!this.held) { this.turn += (0.05 + this.speed) * dt; this.speed *= Math.exp(-1.6 * dt); }
    const bare = 1 - this.card;
    glow(g, x, y, r * 0.8, r * (1.5 + 0.05 * Math.sin(now / 600)), '255 190 80', 0.55);
    if (this.fire > 0) drawLoops(g, x, y, r, this.fire, now);
    ball(g, this.sun, x, y, r);
    if (bare > 0) {                    // 맨눈: 눈이 부셔서 아무것도 안 보인다
      g.save(); g.globalAlpha = bare; g.translate(x, y); g.rotate(now / 9000);
      g.fillStyle = 'rgb(255 236 160 / .5)';
      for (let i = 0; i < 14; i++) { g.rotate(FULL / 14); const l = r * (1.42 + 0.1 * Math.sin(now / 380 + i * 2)); g.beginPath(); g.moveTo(-26, -r * 0.9); g.lineTo(0, -l); g.lineTo(26, -r * 0.9); g.fill(); }
      const f = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.25); f.addColorStop(0, '#FFFFFF'); f.addColorStop(0.72, 'rgb(255 250 214 / .96)'); f.addColorStop(1, 'rgb(255 226 130 / 0)');
      disc(g, 0, 0, r * 1.25, f); g.restore();
    }
    if (this.card > 0) {
      g.save(); g.beginPath(); g.arc(x, y, r, 0, FULL); g.clip(); g.globalAlpha = this.card; g.globalCompositeOperation = 'multiply'; disc(g, x, y, r, '#FFA552'); g.globalCompositeOperation = 'source-over'; drawSpots(g, x, y, r, this.turn); g.restore();
      const drop = (1 - ease(this.card)) * -1000, hole = 352;           // 가운데에 창이 난 종이 안경
      g.save(); g.translate(x, y + drop);
      g.beginPath(); g.roundRect(-392, -372, 784, 744, 130); g.arc(0, 0, hole, 0, FULL, true); g.fillStyle = '#3557B0'; g.fill();
      g.lineWidth = 14; g.strokeStyle = '#FFBE36'; g.beginPath(); g.arc(0, 0, hole, 0, FULL); g.stroke();
      for (const [a, b, s] of [[-318, -296, 40], [318, 296, 40], [318, -296, 28], [-318, 296, 28]]) drawStar(g, a, b, s);
      g.restore();
    }
    return true;
  },
  press() { this.speed = 0; },
  drag(x, y, dx, dy, dt) { this.held = true; this.turn += dx / 262; this.speed = clamp(dx / 262 / Math.max(0.008, dt), -4, 4); },
  release(x, y, tapped) { this.held = false; if (!tapped) return; this.at = (this.at + 1) % 3; this.api.effect(['pop', 'twinkle', 'whoosh'][this.at]); this.api.tell(this.at); },
  icon(g, api) { g.fillStyle = '#7A2E3E'; g.fillRect(0, 0, 560, 560); glow(g, 280, 280, 140, 270, '255 190 80', 0.7); drawLoops(g, 280, 280, 165, 1, 0); ball(g, api.pictures.sun, 280, 280, 165); drawSpots(g, 280, 280, 165, 0.1); },
};

// MARK: 일식. 달을 끌어 태양을 가리면 낮이 밤처럼 깜깜해지고 코로나가 보인다

const DAY = [720, 330, 172];
function drawCorona(g, x, y, r, k, now) {
  g.save(); g.globalAlpha = k; g.translate(x, y);
  glow(g, 0, 0, r * 0.95, r * 2.3, '225 236 255', 0.75);
  g.fillStyle = 'rgb(240 246 255 / .34)';
  for (let i = 0; i < 18; i++) { g.save(); g.rotate(i / 18 * FULL + 0.06 * Math.sin(now / 1900 + i)); g.beginPath(); g.moveTo(-r * 0.2, -r * 0.9); g.quadraticCurveTo(-r * 0.03, -r * 1.3, 0, -r * (1.6 + 0.4 * Math.sin(i * 2.4))); g.quadraticCurveTo(r * 0.03, -r * 1.3, r * 0.2, -r * 0.9); g.fill(); g.restore(); }
  g.restore();
}
const eclipse = {
  id: 'eclipse', name: '일식', bg: '#2C6FB3', dots: '#2C6FB3',
  lines: ['달을 끌어서 태양을 가려 볼까?', '낮인데 깜깜해졌다! 달이 태양을 가린 일식이야.', '다시 환해졌네! 달이 지나갔어.'],
  start(api) { this.api = api; this.x = 1120; this.y = 480; this.full = 0; this.dark = false; this.pass = 0; this.held = false; },
  draw(g, now, dt) {
    const [sx, sy, r] = DAY, [x0, y0, x1, y1] = this.api.view();
    if (this.pass) {                   // 톡 누르면 달이 저 혼자 지나간다. 가운데에서는 천천히
      const k = clamp((now - this.pass) / 7000), u = 2 * k - 1; this.x = sx + 430 * (0.25 * u + 0.75 * u ** 3) * (this.from < sx ? 1 : -1); this.y = sy;
      if (k === 1) this.pass = 0;
    } else if (!this.held && near(this.x, this.y, sx, sy, 60)) { this.x = toward(this.x, sx, dt, 8); this.y = toward(this.y, sy, dt, 8); }
    const d = Math.hypot(this.x - sx, this.y - sy), cover = clamp(1 - d / (2 * r)), total = d < 16;
    if (total !== this.dark) { if (total) { this.dark = true; this.api.effect('done'); this.api.tell(1); } else if (d > 110) { this.dark = false; this.api.effect('twinkle'); this.api.tell(2); } }
    this.full = toward(this.full, total ? 1 : 0, dt, 5);
    const night = clamp(0.45 * cover ** 2 + 0.5 * this.full);
    g.fillStyle = `rgb(10 14 52 / ${night})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    if (this.full > 0) { g.globalAlpha = this.full; for (const [a, b, s] of [[250, 250, 30], [420, 110, 22], [1010, 120, 28], [1210, 260, 34], [1130, 560, 22], [330, 520, 26]]) drawStar(g, a, b, s, '#FFF6DC'); g.globalAlpha = 1; }
    if (this.full < 1) glow(g, sx, sy, r * 0.8, r * 2.1, '255 226 130', 0.75 * (1 - this.full) * (1 - 0.6 * cover));
    if (this.full > 0) drawCorona(g, sx, sy, r, this.full, now);
    ball(g, this.api.pictures.sun, sx, sy, r);
    ball(g, this.api.pictures.moon, this.x, this.y, r * 1.03);
    disc(g, this.x, this.y, r * 1.035, `rgb(13 16 48 / ${0.25 + 0.72 * clamp(cover * 1.6)})`);   // 태양 앞의 달은 우리 쪽이 그늘이다
    g.fillStyle = '#1D5A4E'; g.beginPath(); g.ellipse(683, 1190, Math.max(1100, x1 - x0), 440, 0, 0, FULL); g.fill();
    g.fillStyle = `rgb(8 14 50 / ${night * 0.75})`; g.fill();
    g.save(); g.translate(1010, 792); drawPal(g, 78, { t: now, joy: this.dark, arms: this.dark ? 1 : 0 }); g.restore();
    return true;
  },
  press(x, y) { if (near(x, y, this.x, this.y, 210)) { this.pass = 0; this.held = true; this.off = [this.x - x, this.y - y]; } },
  drag(x, y) { if (this.held) { this.x = clamp(x + this.off[0], 120, 1246); this.y = clamp(y + this.off[1], 120, 640); } },
  release(x, y, tapped) { this.held = false; if (tapped && !this.pass) { this.pass = performance.now(); this.from = this.x > DAY[0] ? 1e4 : 0; this.api.effect('whoosh'); } },
  icon(g) { g.fillStyle = '#131A4E'; g.fillRect(0, 0, 560, 560); drawCorona(g, 280, 280, 140, 1, 0); disc(g, 280, 280, 146, '#FFF3C4'); disc(g, 280, 280, 138, '#0B0F33'); drawStar(g, 90, 130, 30); drawStar(g, 470, 440, 34); },
};

// MARK: 별의 일생. 구름 → 아기 별 → 크고 파란 별 → 빨갛고 더 큰 별 → 초신성 → 다시 구름

// 단계마다 [별 반지름, 별 색, 구름이 퍼진 정도, 구름 진하기]
const LIFE = [[0, [255, 210, 170], 330, 1], [58, [255, 226, 150], 190, 0.45], [135, [150, 196, 255], 420, 0.12], [268, [255, 110, 70], 560, 0], [26, [225, 240, 255], 330, 0.9], [0, [225, 240, 255], 390, 1]];
const PUFFS = (() => { const v = scatter(240, 19); return Array.from({ length: 60 }, (_, i) => [v[i * 4] * FULL, 0.12 + 0.95 * Math.sqrt(v[i * 4 + 1]), 90 + 110 * v[i * 4 + 2], Math.floor(v[i * 4 + 3] * 3)]); })();
let puffs;
const makePuffs = () => ['235 110 170', '130 110 240', '90 190 225'].map((c) => { const v = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }); glow(v.getContext('2d'), 64, 64, 0, 64, c, 0.17); return v; });
function drawCloud(g, x, y, wide, alpha, turn) {
  puffs ??= makePuffs();
  g.save(); g.globalAlpha = alpha; g.globalCompositeOperation = 'lighter';
  for (const [a, d, r, c] of PUFFS) { const b = a + turn * (1.5 - d), s = r * clamp(wide / 330, 0.5, 1.4); g.drawImage(puffs[c], x + wide * d * Math.cos(b) - s, y + wide * d * 0.78 * Math.sin(b) - s, 2 * s, 2 * s); }
  g.restore();
}
function drawSphere(g, x, y, r, [a, b, c]) {
  glow(g, x, y, r * 0.8, r * 1.75, `${a} ${b} ${c}`, 0.6);
  const f = g.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.05, x, y, r);
  f.addColorStop(0, '#FFFDF2'); f.addColorStop(0.55, `rgb(${a} ${b} ${c})`); f.addColorStop(1, `rgb(${a * 0.82 | 0} ${b * 0.72 | 0} ${c * 0.78 | 0})`);
  disc(g, x, y, r, f);
}
const starlife = {
  id: 'starlife', name: '별의 일생', bg: '#1C1448', dots: '#B7A3F0',
  lines: ['우주 구름을 쓱쓱 모아서 별을 만들어 볼까?', '반짝! 아기 별이 태어났어.', '무럭무럭 자라서 크고 파란 별이 됐네!', '나이가 들면 빨갛고 아주아주 커져.', '펑! 별이 터졌어. 초신성이야!', '별 가루가 다시 구름이 됐네. 또 별이 태어날 거야!'],
  start(api) { this.api = api; this.at = 0; [this.r, , this.wide, this.thick] = LIFE[0]; this.color = [...LIFE[0][1]]; this.rub = 0; this.boomAt = -1e9; this.stepAt = -1e9; },
  draw(g, now, dt) {
    const x = 760, y = 385, [r, color, wide, thick] = LIFE[this.at], t = now - this.boomAt, boom = clamp(t / 1500);
    const pace = this.at === 4 ? 9 : 2.2;
    this.r = toward(this.r, r, dt, pace); this.color = this.color.map((c, i) => toward(c, color[i], dt, pace));
    this.wide = toward(this.wide, wide * (this.at ? 1 : 1 - 0.55 * this.rub), dt, this.at === 4 ? 2.4 : 2.5); this.thick = toward(this.thick, thick, dt, 2.5);
    if (this.thick > 0) drawCloud(g, x, y, this.wide, this.thick, now / 7000 + this.rub * 2.5);
    if (this.at === 0 && this.rub > 0) glow(g, x, y, 2, 40 + 130 * this.rub, '255 236 180', 0.8 * this.rub);
    if (this.r > 1) { const beat = 1 + 0.025 * Math.sin(now / (this.at === 3 ? 700 : 330)); drawSphere(g, x, y, this.r * beat, this.color); }
    if (this.at === 1) { g.globalAlpha = 0.85; drawStar(g, x, y, 150 + 14 * Math.sin(now / 300), '#FFE27A', 3); g.globalAlpha = 1; }
    if (boom < 1) {                    // 번쩍이지 않고 부드럽게 퍼진다
      const k = 1 - (1 - boom) ** 3, a = 1 - boom;
      glow(g, x, y, 10, 260 + 420 * k, '255 236 190', 0.85 * a);
      g.strokeStyle = `rgb(160 205 255 / ${0.8 * a})`; g.lineWidth = 34 * a + 4; g.beginPath(); g.arc(x, y, 120 + 400 * k, 0, FULL); g.stroke();
      g.globalAlpha = a; for (let i = 0; i < 26; i++) { const b = i * 2.4, d = (200 + (i * 67) % 320) * k; drawStar(g, x + d * Math.cos(b), y + d * Math.sin(b), 22 + (i * 13) % 24, i % 3 ? '#FFE27A' : '#FFB3C7', i); } g.globalAlpha = 1;
    }
    return true;
  },
  step() {
    const now = performance.now(); if (now - this.stepAt < 900) return;
    this.stepAt = now; this.at = (this.at + 1) % 6; this.rub = 0;
    if (this.at === 4) this.boomAt = now;
    this.api.effect(['pop', 'star', 'twinkle', 'blow', 'launch', 'whoosh'][this.at]); this.api.tell(this.at);
  },
  press() {},
  drag(x, y, dx, dy) { if (this.at) return; this.rub = clamp(this.rub + Math.hypot(dx, dy) / 1500); if (this.rub === 1) this.step(); },
  release(x, y, tapped) { if (!tapped) return; if (this.at === 0 && this.rub < 0.6) { this.rub = clamp(this.rub + 0.34); this.api.effect('tok', 1 + this.rub); } else this.step(); },   // 구름은 몇 번 눌러도 모인다
  icon(g) { g.fillStyle = '#1C1448'; g.fillRect(0, 0, 560, 560); drawCloud(g, 280, 280, 230, 1, 0); drawSphere(g, 280, 280, 78, LIFE[1][1]); drawStar(g, 280, 280, 190, '#FFE27A', 3); },
};

// MARK: 블랙홀. 가까이 간 것은 빙글빙글 돌며 들어간다

const HOLE = [760, 385], THINGS = [['star', 300, 250, '#FFE27A'], ['ice', 470, 590], ['star', 1180, 200, '#A8E6FF'], ['rock', 1160, 560], ['star', 470, 110, '#FFB3C7'], ['rock', 260, 480]];
/** 둘레에서 도는 뜨거운 빛의 고리. 앞쪽 반은 구멍을 가리고, 뒤쪽은 빛이 휘어 위로 넘어와 보인다 */
function drawHole(g, x, y, r, now, fed = 0) {
  const ring = (from, to) => {
    for (let i = 0; i < 9; i++) {
      const k = i / 8, w = r * (1.45 + 1.35 * k);
      g.strokeStyle = `rgb(255 ${Math.round(232 - 130 * k)} ${Math.round(170 - 130 * k)} / ${(0.9 - 0.68 * k) * (1 + 0.3 * fed)})`; g.lineWidth = r * 0.17;
      g.beginPath(); g.ellipse(0, 0, w, w * 0.25, 0, from, to); g.stroke();
      g.strokeStyle = `rgb(255 250 225 / ${0.5 * (1 - k)})`; g.lineWidth = r * 0.04; g.setLineDash([r * 0.5, r * 0.8]); g.lineDashOffset = -now / (9 + 9 * k);
      g.beginPath(); g.ellipse(0, 0, w, w * 0.25, 0, from, to); g.stroke(); g.setLineDash([]);
    }
  };
  g.save(); g.translate(x, y); g.rotate(-0.16); g.lineCap = 'butt';
  glow(g, 0, 0, r, r * 3.1, '255 150 70', 0.35 + 0.25 * fed);
  ring(Math.PI, FULL);
  for (const [w, c] of [[0.34, 'rgb(255 140 60 / .45)'], [0.17, 'rgb(255 196 110 / .85)'], [0.06, '#FFF6DC']]) { g.strokeStyle = c; g.lineWidth = r * w; g.beginPath(); g.arc(0, 0, r * 1.12, 0, FULL); g.stroke(); }
  disc(g, 0, 0, r * 1.04, '#03030C');
  ring(0, Math.PI);
  g.restore();
}
function drawThing(g, kind, color, s) {
  if (kind === 'star') { glow(g, 0, 0, 4, 74 * s, '255 240 190', 0.45); drawStar(g, 0, 0, 58 * s, color); }
  else if (kind === 'ice') drawIce(g, 38 * s);
  else { g.fillStyle = '#A58C86'; g.beginPath(); [1, 0.86, 1.05, 0.9, 1.02, 0.84, 1, 0.93].forEach((k, i) => g.lineTo(44 * s * k * Math.cos(i / 8 * FULL), 40 * s * k * Math.sin(i / 8 * FULL))); g.closePath(); g.fill(); for (const [a, b, r] of [[-12, -8, 10], [14, 10, 8], [6, -18, 5]]) disc(g, a * s, b * s, r * s, '#7B645F'); }
}
const blackhole = {
  id: 'blackhole', name: '블랙홀', bg: '#120C30', dots: '#8C7CD0',
  lines: ['깜깜한 블랙홀이야. 별을 가까이 가져가 볼까?', '쏘옥! 블랙홀이 꿀꺽 삼켰어.', '한번 들어가면 빛도 못 나와. 그래서 까매!', '블랙홀은 아주아주 멀리 있어. 우리는 안전해!'],
  start(api) { this.api = api; this.held = null; this.fed = 0; this.ate = 0; this.deal(-1e9); },
  deal(now) { this.things = THINGS.map(([kind, x, y, color]) => ({ kind, x, y, hx: x, hy: y, color, fall: 0, born: now, gone: false })); this.emptyAt = 0; },
  fall(t) { t.fall = performance.now(); t.a = Math.atan2(t.y - HOLE[1], t.x - HOLE[0]); t.d = Math.hypot(t.x - HOLE[0], t.y - HOLE[1]); this.api.effect('whoosh'); },
  draw(g, now, dt) {
    this.fed = toward(this.fed, 0, dt, 2);
    if (this.emptyAt && now - this.emptyAt > 7000) { this.deal(now); this.api.effect('twinkle'); this.api.tell(0); }
    drawHole(g, ...HOLE, 112, now, this.fed);
    for (const t of this.things) {
      if (t.gone) continue;
      let size = ease(clamp((now - t.born) / 600)), turn = 0;
      if (t.fall) {
        const k = clamp((now - t.fall) / 2100), d = t.d * (1 - k ** 1.7), a = t.a + 7.5 * k ** 1.6; turn = k * 9;
        t.x = HOLE[0] + d * Math.cos(a); t.y = HOLE[1] + d * mix(1, 0.6, k) * Math.sin(a); size *= 1 - 0.92 * k ** 2.2;
        if (k === 1) {
          t.gone = true; this.fed = 1; this.ate++; this.api.effect('pop', 0.7);
          const last = this.things.every((q) => q.gone); if (last) { this.emptyAt = now; this.api.effect('done'); }
          this.api.tell(last ? 3 : this.ate % 2 ? 1 : 2);
        }
      } else if (t !== this.held) { t.x = toward(t.x, t.hx, dt, 4); t.y = toward(t.y, t.hy, dt, 4); }
      g.save(); g.translate(t.x, t.y + (t.fall || t === this.held ? 0 : 7 * Math.sin(now / 700 + t.hx))); g.rotate(turn); drawThing(g, t.kind, t.color, size * (t === this.held ? 1.2 : 1)); g.restore();
    }
    return true;
  },
  press(x, y) { const [d, t] = this.things.filter((t) => !t.gone && !t.fall).map((t) => [Math.hypot(x - t.x, y - t.y), t]).sort((a, b) => a[0] - b[0])[0] ?? [1e9]; this.held = d < 100 ? t : null; if (this.held) { this.off = [t.x - x, t.y - y]; this.api.effect('tok'); } },
  drag(x, y) { const t = this.held; if (!t) return; t.x = x + this.off[0]; t.y = y + this.off[1]; if (near(t.x, t.y, ...HOLE, 245)) { this.held = null; this.fall(t); } },
  release(x, y, tapped) {
    const t = this.held; this.held = null;
    if (t && tapped) return this.fall(t);
    if (t) { t.hx = clamp(t.x, 80, 1286); t.hy = clamp(t.y, 80, 680); return; }
    if (tapped && near(x, y, ...HOLE, 260)) { if (this.emptyAt) { this.deal(performance.now()); this.api.effect('twinkle'); this.api.tell(0); } else { this.fed = 1; this.api.effect('pop'); this.api.tell(2); } }
  },
  icon(g) { g.fillStyle = '#120C30'; g.fillRect(0, 0, 560, 560); drawStar(g, 110, 120, 30); drawStar(g, 455, 440, 26, '#A8E6FF'); drawHole(g, 280, 280, 92, 0); },
};

// MARK: 우주인. 우주 정거장 안에서는 민 대로 둥둥 떠간다

/** 우주인. 배 가운데가 0,0이고 키는 s의 두 배쯤 */
function drawAstronaut(g, s, now, joy) {
  g.save(); g.scale(s / 100, s / 100); g.lineCap = g.lineJoin = 'round';
  const sway = Math.sin(now / 600) * 7;
  g.fillStyle = '#AEB7DB'; g.beginPath(); g.roundRect(-56, -32, 112, 92, 22); g.fill();                     // 등에 멘 가방
  for (const k of [-1, 1]) {
    g.strokeStyle = '#E3E7F6'; g.lineWidth = 35; g.beginPath(); g.moveTo(k * 20, 56); g.lineTo(k * (29 + sway * 0.4), 96); g.stroke();
    g.strokeStyle = '#FF8468'; g.lineWidth = 36; g.beginPath(); g.moveTo(k * (29 + sway * 0.4), 103); g.lineTo(k * (33 + sway * 0.4), 105); g.stroke();
    const up = joy ? -52 : -6 + sway * k; g.strokeStyle = '#E3E7F6'; g.lineWidth = 30; g.beginPath(); g.moveTo(k * 42, -6); g.quadraticCurveTo(k * 72, 2, k * 84, up); g.stroke();
    disc(g, k * 86, up - 4, 18, '#FF8468');
  }
  g.fillStyle = '#FAFBFF'; g.beginPath(); g.roundRect(-46, -28, 92, 98, 32); g.fill();
  g.fillStyle = '#C9D2F2'; g.beginPath(); g.roundRect(-25, 8, 50, 32, 9); g.fill();
  disc(g, -12, 24, 6, '#FF8468'); disc(g, 2, 24, 6, '#FFC94F'); disc(g, 15, 24, 4, '#4FA98C');
  disc(g, 0, -66, 58, '#FAFBFF'); g.fillStyle = '#FFC94F'; g.beginPath(); g.roundRect(-48, -106, 96, 82, 38); g.fill();
  g.save(); g.beginPath(); g.roundRect(-42, -100, 84, 70, 32); g.clip();
  g.fillStyle = '#FFE0C7'; g.fillRect(-60, -110, 120, 90); g.fillStyle = '#5B3A32'; g.beginPath(); g.ellipse(0, -103, 48, 21, 0, 0, FULL); g.fill();
  for (const k of [-1, 1]) { disc(g, k * 27, -54, 8, 'rgb(255 138 140 / .6)'); g.fillStyle = g.strokeStyle = '#2B2340'; g.lineWidth = 5; if (joy) { g.beginPath(); g.arc(k * 16, -64, 7, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); } else disc(g, k * 16, -66, 6, '#2B2340'); }
  g.strokeStyle = '#A3473F'; g.lineWidth = 4.5; g.beginPath(); g.arc(0, -56, 9, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke();
  g.fillStyle = 'rgb(255 255 255 / .35)'; g.beginPath(); g.ellipse(-24, -86, 13, 6, -0.6, 0, FULL); g.fill();
  g.restore(); g.restore();
}
const FLOATING = {
  water: (g, now) => { const w = 5 * Math.sin(now / 260); const f = g.createRadialGradient(-16, -18, 4, 0, 0, 54); f.addColorStop(0, '#F2FCFF'); f.addColorStop(0.5, 'rgb(150 215 250 / .85)'); f.addColorStop(1, 'rgb(70 150 225 / .9)'); g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, 46 + w, 46 - w, 0.5, 0, FULL); g.fill(); disc(g, -17, -19, 8, '#fff'); },
  banana: (g) => { g.lineCap = 'round'; g.fillStyle = '#FFD84D'; g.beginPath(); g.moveTo(-58, -24); g.quadraticCurveTo(-6, 62, 62, -22); g.quadraticCurveTo(66, -32, 56, -30); g.quadraticCurveTo(0, 14, -48, -33); g.quadraticCurveTo(-58, -36, -58, -24); g.fill(); g.strokeStyle = '#E8B22E'; g.lineWidth = 5; g.beginPath(); g.moveTo(-46, -20); g.quadraticCurveTo(0, 36, 52, -20); g.stroke(); g.strokeStyle = '#7A5230'; g.lineWidth = 11; g.beginPath(); g.moveTo(-54, -32); g.lineTo(-61, -44); g.stroke(); },
  brush: (g) => { g.fillStyle = '#7FD1C0'; g.beginPath(); g.roundRect(-70, -9, 140, 18, 9); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(28, -31, 38, 24, 5); g.fill(); g.fillStyle = '#9CC8FF'; g.fillRect(40, -31, 13, 24); },
};
const astronaut = {
  id: 'astronaut', name: '우주인', bg: '#3A4A86', dots: '#3A4A86',
  lines: ['우주에서는 몸이 둥둥 떠! 우주인을 밀어 볼까?', '빙글빙글! 우주에는 위도 아래도 없어.', '물도 흐르지 않고 동글동글 떠다녀!', '이것도 둥둥! 꼭 잡지 않으면 떠내려가.'],
  start(api) {
    this.api = api; this.held = null; this.bump = 0;
    const T = (kind, x, y, r, vx, vy, spin) => ({ kind, x, y, r, vx, vy, a: 0, spin, joy: 0 });
    this.things = [T('brush', 300, 560, 70, 16, -12, 0.25), T('banana', 1130, 210, 66, -18, 12, -0.3), T('water', 380, 250, 52, 15, 11, 0), T('man', 800, 400, 130, -10, 7, 0.12)];
  },
  draw(g, now, dt) {
    const [x0, y0, x1, y1] = this.api.view();
    g.fillStyle = '#33417A'; for (let x = Math.floor(x0 / 228) * 228; x < x1; x += 228) { g.beginPath(); g.roundRect(x + 10, y0 - 30, 208, y1 - y0 + 60, 26); g.fill(); }   // 벽
    disc(g, 740, 350, 292, '#C5CDEB'); disc(g, 740, 350, 252, '#0B1038');
    for (let i = 0; i < 12; i++) disc(g, 740 + 272 * Math.cos(i / 12 * FULL), 350 + 272 * Math.sin(i / 12 * FULL), 7, '#8C97C4');
    g.save(); g.beginPath(); g.arc(740, 350, 250, 0, FULL); g.clip();
    for (const [x, y, r] of FIELD) disc(g, x, y, r, '#DCE4FF');
    ball(g, this.api.face('earth'), 800, 560, 260); glow(g, 800, 560, 252, 285, '140 200 255', 0.5); g.restore();
    for (const t of this.things) {
      if (t !== this.held) {
        t.x += t.vx * dt; t.y += t.vy * dt; t.a += t.spin * dt;
        const v = Math.hypot(t.vx, t.vy), slow = Math.exp(-(v > 60 ? 0.45 : 0) * dt); t.vx *= slow; t.vy *= slow; if (Math.abs(t.spin) > 0.3) t.spin *= Math.exp(-0.5 * dt);   // 느리게는 영영 떠다닌다
        for (const [p, q, a, b] of [['x', 'vx', 40, 1326], ['y', 'vy', 30, 780]]) {
          const low = a + t.r, high = b - t.r;
          if (t[p] < low || t[p] > high) { const hard = Math.abs(t[q]); t[p] = clamp(t[p], low, high); t[q] = (t[p] === low ? 1 : -1) * Math.max(10, hard * 0.85); if (hard > 90 && now - this.bump > 150) { this.bump = now; this.api.effect('tok', 0.8); } }
        }
      }
      g.save(); g.translate(t.x, t.y); g.rotate(t.a);
      if (t.kind === 'man') drawAstronaut(g, 118, now, now < t.joy); else { g.scale(1.25, 1.25); FLOATING[t.kind](g, now); }
      g.restore();
    }
    return true;
  },
  press(x, y) {
    const [d, t] = this.things.map((t) => [Math.hypot(x - t.x, y - t.y) - t.r, t]).sort((a, b) => a[0] - b[0])[0];
    this.held = d < 30 ? t : null; if (t && this.held) { this.off = [t.x - x, t.y - y]; t.vx = t.vy = 0; this.last = performance.now(); }
  },
  drag(x, y, dx, dy, dt) { const t = this.held; if (!t) return; t.x = clamp(x + this.off[0], 40, 1326); t.y = clamp(y + this.off[1], 40, 780); dt = Math.max(0.008, dt); t.vx = clamp(t.vx * 0.5 + dx / dt * 0.5, -900, 900); t.vy = clamp(t.vy * 0.5 + dy / dt * 0.5, -900, 900); this.last = performance.now(); },
  release(x, y, tapped, real) {
    const t = this.held; this.held = null; if (!t || !real) return;
    if (performance.now() - this.last > 120 && !tapped) t.vx = t.vy = 0;
    if (tapped) { const a = Math.random() * FULL; t.vx = 70 * Math.cos(a); t.vy = 70 * Math.sin(a); }
    if (Math.hypot(t.vx, t.vy) < 12) { t.vx = 14; t.vy = -9; }
    t.spin = tapped ? 6 : clamp(t.vx / 190, -3, 3); t.joy = performance.now() + 3000;
    this.api.effect(tapped ? 'hop' : 'whoosh'); this.api.tell(t.kind === 'man' ? 1 : t.kind === 'water' ? 2 : 3);
  },
  icon(g, api) { g.fillStyle = '#3A4A86'; g.fillRect(0, 0, 560, 560); disc(g, 280, 280, 235, '#0B1038'); g.save(); g.beginPath(); g.arc(280, 280, 235, 0, FULL); g.clip(); ball(g, api.face('earth'), 380, 520, 230); g.restore(); g.translate(270, 290); g.rotate(-0.25); drawAstronaut(g, 165, 0, true); },
};

export const SIGHTS = [scope, sunny, eclipse, starlife, blackhole, astronaut];
