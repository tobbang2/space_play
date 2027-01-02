// 놀이 네 가지: 누구일까(무늬 보고 맞히기), 크기 놀이(맞는 자리에 넣기), 폴짝 놀이(hop.js), 별 그리기(paint.js). 틀려도 다시 하면 되고, 점수나 시간 재기는 없다.
// 화면 규칙은 scenes.js와 같다. plain: 큰 이름을 쓰지 않는다
import { drawStar } from './scenes.js';
import { HOP } from './hop.js';
import { PAINT } from './paint.js';

export const PLAY = {
  id: 'play', name: '놀이', bg: '#1D5A6A', dots: '#7CC5CC', lines: ['무슨 놀이 할까?'],
  ring: { size: 292, label: 92, spots: [[196, 480], [520, 480], [846, 480], [1170, 480]], title: [683, 150] },
};
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (k) => k * k * (3 - 2 * k);
const near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r;
const shuffle = (list) => { const v = [...list]; for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return v; };
function burst(sparks, x, y, r, now) {
  for (let i = 0; i < 22; i++) { const a = i / 22 * FULL, v = 90 + Math.random() * 150; sparks.push({ x: x + r * Math.cos(a), y: y + r * Math.sin(a), vx: v * Math.cos(a), vy: v * Math.sin(a), r: 18 + Math.random() * 24, t: now, life: 700 + Math.random() * 500, color: ['#FFE27A', '#FFB3C7', '#FFE27A', '#A8E6FF', '#FFE27A', '#C9F5B8', '#FFE27A', '#E3C8FF'][i % 8], kind: i }); }
}
function drawSparks(g, sparks, now) {
  for (const s of sparks) { const k = (now - s.t) / s.life; g.globalAlpha = 1 - k * k; drawStar(g, s.x + s.vx * k, s.y + s.vy * k, s.r, s.color, s.kind); }
  g.globalAlpha = 1;
  return sparks.filter((s) => now - s.t < s.life);
}

// MARK: 누구일까. 크게 본 무늬가 어느 행성인지 셋 중에서 고른다

// [id, 이름, 맞혔을 때의 말, 크게 볼 곳 x, y(-1..1), 배율]
const FACES = [
  ['mercury', '수성', '울퉁불퉁 수성이야.', 0.1, 0.1, 2.3], ['venus', '금성', '노란 구름 금성이야.', 0, 0, 2.2],
  ['earth', '지구', '파란 바다 지구야.', 0.05, 0, 2], ['mars', '화성', '빨간 화성이야.', 0, 0.1, 2.2],
  ['jupiter', '목성', '줄무늬 목성이야.', 0.34, 0.33, 2.5], ['saturn', '토성', '고리를 두른 토성이야.', 0.3, -0.1, 2.2],
  ['uranus', '천왕성', '하늘색 천왕성이야.', 0.05, 0, 2.7], ['neptune', '해왕성', '파란 해왕성이야.', 0, 0, 2.1],
];
const ALIKE = [['venus', 'saturn'], ['venus', 'jupiter'], ['uranus', 'neptune'], ['earth', 'neptune']];   // 무늬만 보면 헷갈려서 같이 안 나온다
const BIG = [683, 272, 212], SEATS = [[300, 672], [683, 672], [1066, 672]], SEAT = 134;
const whois = {
  id: 'whois', name: '누구일까', bg: '#1D6A6A', dots: '#6CC7C2', plain: true,
  lines: ['이 무늬는 누구일까?', ...FACES.map(([, , yes]) => '찾았다! ' + yes), ...FACES.map(([, name]) => `얘는 ${name}! 무늬가 다르지?`)],
  start(api) { this.api = api; this.deck = []; this.sparks = []; this.deal(); },
  deal() {
    if (!this.deck.length) { this.deck = shuffle(FACES.keys()); if (this.deck[0] === this.answer) this.deck.reverse(); }
    this.answer = this.deck.shift();
    const me = FACES[this.answer][0], others = shuffle(FACES.keys()).filter((i) => i !== this.answer && !ALIKE.some((p) => p.includes(me) && p.includes(FACES[i][0])));
    this.seats = shuffle([this.answer, ...others.slice(0, 2)]);
    this.big = this.api.close(me);
    this.dealtAt = performance.now(); this.foundAt = 0; this.tried = [0, 0, 0]; this.pressed = -1;
  },
  draw(g, now) {
    const [bx, by, br] = BIG, [id, , , fx, fy, zoom] = FACES[this.answer];
    if (this.foundAt && now - this.foundAt > 4600) { this.deal(); this.api.tell(0); return true; }
    const open = ease(clamp((now - this.dealtAt) / 350)), out = this.foundAt ? ease(clamp((now - this.foundAt) / 900)) : 0;
    g.save(); g.translate(bx, by); g.scale(0.8 + 0.2 * open, 0.8 + 0.2 * open);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, br, 0, FULL); g.fill();
    g.beginPath(); g.arc(0, 0, br - 16, 0, FULL); g.clip(); g.fillStyle = '#123F48'; g.fill();
    const z = zoom + (0.93 - zoom) * out, h = (br - 16) * z, k = 1 - out;        // 맞히면 멀어지며 온 얼굴이 보인다
    g.drawImage(this.big, -h - fx * h * k, -h - fy * h * k, 2 * h, 2 * h);
    g.restore();
    let busy = open < 1;
    this.seats.forEach((f, i) => {
      const [x, y] = SEATS[i], right = f === this.answer, since = now - this.tried[i], shake = this.tried[i] && since < 500 ? Math.sin(since / 500 * 6 * Math.PI) * (1 - since / 500) * 16 : 0;
      const beat = right && this.foundAt ? 1 + 0.09 * Math.sin(clamp((now - this.foundAt) / 900) * 2 * Math.PI) : this.pressed === i ? 0.94 : open;
      if (shake) busy = true;
      g.save(); g.translate(x + shake, y); g.scale(beat, beat);
      g.globalAlpha = (this.foundAt && !right) || this.tried[i] ? 0.45 : 1;
      g.fillStyle = right && this.foundAt ? '#fff' : '#2E8583'; g.beginPath(); g.arc(0, 0, SEAT, 0, FULL); g.fill();
      const w = FACES[f][0] === 'saturn' ? 128 : FACES[f][0] === 'uranus' ? 140 : 104;
      g.drawImage(this.api.face(FACES[f][0]), -w, -w, 2 * w, 2 * w);
      g.restore();
    });
    this.sparks = drawSparks(g, this.sparks, now);
    return busy || !!this.foundAt || this.sparks.length > 0;
  },
  at(x, y) { return SEATS.findIndex(([a, b]) => near(x, y, a, b, SEAT + 14)); },
  press(x, y) { this.pressed = this.foundAt ? -1 : this.at(x, y); },
  drag() {},
  release(x, y, tapped, real) {
    const i = this.pressed; this.pressed = -1;
    if (!real) return;
    if (this.foundAt) { if (performance.now() - this.foundAt > 1500) { this.deal(); this.api.effect('pop'); this.api.tell(0); } return; }
    if (i < 0 || this.at(x, y) !== i || (this.tried[i] && performance.now() - this.tried[i] < 500)) return;   // 조금 미끄러져도 같은 동그라미면 누른 것이다
    const f = this.seats[i], now = performance.now();
    if (f === this.answer) { this.foundAt = now; burst(this.sparks, BIG[0], BIG[1], BIG[2], now); this.api.effect('done'); this.api.tell(1 + f); }
    else { this.tried[i] = now; this.api.effect('tok'); this.api.tell(1 + FACES.length + f); }
  },
};

// MARK: 크기 놀이. 끌어다 넣는다. 톡 누르면 맞는 자리가 반짝이고, 한 번 더 누르면 스스로 들어간다

// 작은 것부터 [id, 반지름]. 진짜 크기 차례와 같다(크기 차이는 줄였다)
const SETS = [[['mars', 50], ['earth', 85], ['saturn', 104], ['jupiter', 165]], [['mercury', 46], ['venus', 84], ['neptune', 124], ['jupiter', 165]]];
const RIM = 2.312, wide = (id, r) => (id === 'saturn' ? r * 2.16 : r), FLOOR = 466, HOLE = 638;
const sizes = {
  id: 'sizes', name: '크기 놀이', bg: '#C9E8EA', dots: '#FFFFFF', plain: true, ink: '#17404A',
  lines: ['누가 어디에 쏙 들어갈까?', '우와, 모두 쏙 들어갔다!', '쏙! 딱 맞는다.', '너무 커서 안 들어가네.', '헐렁헐렁! 자리가 너무 크네.'],
  start(api) { this.api = api; this.round = 0; this.sparks = []; this.deal(); },
  deal() {
    const set = SETS[this.round++ % 2], line = (list, from, to) => { let x = from; const gap = (to - from - list.reduce((a, p) => a + 2 * wide(p.id, p.r), 0)) / (list.length - 1); return list.map((p) => { const w = wide(p.id, p.r), at = x + w; x += 2 * w + gap; return at; }); };
    this.balls = set.map(([id, r]) => ({ id, r }));
    const holes = line(this.balls, 60, 1290);
    this.balls.forEach((b, i) => { b.hole = holes[i]; });
    let mixed; do mixed = shuffle(this.balls); while (mixed.every((b, i) => b === this.balls[i]));   // 자리와 같은 차례로는 안 놓는다
    line(mixed, 190, 1330).forEach((x, i) => { const b = mixed[i]; b.home = [x, 240]; b.x = x; b.y = -200; b.in = false; b.hopAt = b.lureAt = b.wrongAt = -1e9; b.asked = false; });
    this.grab = null; this.doneAt = 0;
  },
  draw(g, now, dt) {
    if (this.doneAt && now - this.doneAt > 5200) { this.deal(); this.api.tell(0); return true; }
    const [x0, , x1, y1] = this.api.view();
    g.fillStyle = '#8CC5CB'; g.fillRect(x0, FLOOR, x1 - x0, y1 - FLOOR);
    let busy = false;
    for (const b of this.balls) {
      const lure = clamp(1 - (now - b.lureAt) / 2400), glow = lure > 0 ? 0.5 + 0.5 * Math.sin(now / 130) : 0;
      if (lure) busy = true;
      const shape = (more) => {
        g.beginPath(); g.arc(b.hole, HOLE, b.r + more, 0, FULL); g.fill();
        if (b.id === 'saturn') { g.beginPath(); g.ellipse(b.hole, HOLE, b.r * RIM + more, b.r * RIM * 0.28 + more, -22.4 * Math.PI / 180, 0, FULL); g.fill(); }
      };
      if (lure) { g.fillStyle = `rgb(255 226 122 / ${0.9 * glow * Math.min(1, lure * 4)})`; shape(24); }
      g.fillStyle = '#1E5B66'; shape(9);
    }
    // 들어간 것을 먼저, 들고 있는 것을 맨 나중에
    for (const b of [...this.balls].sort((a, c) => (c.in - a.in) || ((a === this.grab) - (c === this.grab)))) {
      if (b !== this.grab) {
        const [tx, ty] = b.in ? [b.hole, HOLE] : b.home, k = 1 - Math.exp(-(b.in ? 13 : 9) * dt);
        b.x += (tx - b.x) * k; b.y += (ty - b.y) * k;
        if (Math.hypot(tx - b.x, ty - b.y) > 0.4) busy = true; else { b.x = tx; b.y = ty; }
      }
      const hop = clamp((now - b.hopAt) / 450), no = clamp((now - b.wrongAt) / 500), cheer = this.doneAt ? clamp((now - this.doneAt - 250 - this.balls.indexOf(b) * 170) / 500) : 0;
      if (hop < 1 || no < 1) busy = true;
      const size = b.r * 1.04 * (b.id === 'saturn' ? RIM : 1) * (b === this.grab ? 1.05 : 1), up = Math.sin(hop * Math.PI) * 34 * (hop < 1) + Math.sin(cheer * Math.PI) * 26;
      g.drawImage(this.api.face(b.id), b.x - size + Math.sin(no * 6 * Math.PI) * (1 - no) * 14, b.y - size - up, 2 * size, 2 * size);
    }
    this.sparks = drawSparks(g, this.sparks, now);
    return busy || !!this.grab || !!this.doneAt || this.sparks.length > 0;
  },
  press(x, y) {
    if (this.doneAt) return;
    const [d, b] = this.balls.filter((b) => !b.in).map((b) => [Math.hypot(x - b.x, y - b.y) / Math.max(b.r + 12, 80), b]).sort((a, c) => a[0] - c[0])[0] ?? [9];
    if (d > 1) return;
    this.grab = b; this.off = [b.x - x, b.y - y];
  },
  drag(x, y) { if (this.grab) { this.grab.x = x + this.off[0]; this.grab.y = y + this.off[1]; } },
  put(b, now) {
    b.in = true; b.lureAt = -1e9; burst(this.sparks, b.hole, HOLE, b.r, now);
    if (this.balls.every((q) => q.in)) { this.doneAt = now; this.api.effect('done'); this.api.tell(1); } else { this.api.effect('pop', 1.35 - b.r / 260); this.api.tell(2); }
  },
  release(x, y, tapped, real) {
    const b = this.grab, now = performance.now(); this.grab = null;
    if (!real) return;
    if (this.doneAt) { if (now - this.doneAt > 1800) { this.deal(); this.api.effect('pop'); this.api.tell(0); } return; }
    if (!b) return;
    if (tapped) { if (b.asked) this.put(b, now); else { b.asked = true; b.hopAt = b.lureAt = now; this.api.effect('tok'); } return; }
    // 끌어다 놓은 곳에서 가장 가까운 빈자리
    const [d, hole] = this.balls.filter((q) => !q.in).map((q) => [Math.hypot(b.x - q.hole, b.y - HOLE) - q.r, q]).sort((a, c) => a[0] - c[0])[0];
    if (d > 60) return;
    if (hole === b) this.put(b, now);
    else { b.wrongAt = b.lureAt = now; b.asked = true; this.api.effect('tok'); this.api.tell(b.r > hole.r ? 3 : 4); }
  },
};

export const GAMES = [whois, sizes, HOP, PAINT];
