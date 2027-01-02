// 내 별 그리기: 손가락이 지나간 길에 별이 생기고 소리가 난다. 높은 곳은 높은 소리. 손을 떼면 방금 그린 별들이 노래한다.
import { drawStar } from './scenes.js';
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const NOTES = [0.5, 0.5625, 0.625, 0.75, 0.8333, 1, 1.125, 1.25, 1.5, 1.6667, 2], COLORS = ['#FFE27A', '#FFB3C7', '#A8E6FF', '#C9F5B8', '#E3C8FF'];
const GAP = 74, MOST = 160, WIND = [1262, 100, 72], note = (y) => NOTES[Math.round(clamp((860 - y) / 760) * (NOTES.length - 1))];
export const PAINT = {
  id: 'paint', name: '별 그리기', bg: '#1B2160', dots: '#5E6CC0', plain: true, strokes: [], gone: [],
  lines: ['손가락으로 쓱쓱, 별을 그려 볼까?', '우와, 나만의 별자리다!', '후~ 별들이 날아갔어. 또 그려 볼까?'],
  start(api) { this.api = api; this.now = null; this.song = null; this.gone = []; this.windy = false; this.praised = this.strokes.length > 0; },   // 나갔다 와도 그린 별은 남아 있다
  draw(g, now) {
    if (this.song && now >= this.song.next) {
      const { list, i } = this.song, s = list[i];
      if (!s) this.song = null; else { s.hit = now; this.api.effect('star', note(s.y)); this.song.i++; this.song.next = now + 230; }
    }
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#8FA4F2';
    for (const { stars } of this.strokes) { g.beginPath(); stars.forEach((s, i) => (i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y))); g.stroke(); }
    for (const { stars, color } of this.strokes) for (const s of stars) {
      const age = clamp((now - s.t) / 260), hit = clamp((now - s.hit) / 420);
      drawStar(g, s.x, s.y, (32 + 3.5 * Math.sin(now / 420 + s.x)) * (0.3 + 0.7 * age) * (1 + 0.85 * Math.sin(hit * Math.PI)), color, s.kind);
    }
    this.gone = this.gone.filter((s) => now - s.t < 1300);
    for (const s of this.gone) { const k = (now - s.t) / 1300; g.globalAlpha = 1 - k; drawStar(g, s.x - s.vx * k * k, s.y + s.vy * Math.sin(k * 4), 32 * (1 - 0.5 * k), s.color, s.kind); }
    g.globalAlpha = 1;
    if (this.strokes.length) {         // 바람 단추: 모두 날려 보낸다
      const [x, y, r] = WIND;
      g.save(); g.translate(x, y); if (this.windy) g.scale(0.92, 0.92);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, FULL); g.fill();
      g.strokeStyle = '#22357F'; g.lineWidth = 8;
      for (const p of ['M-38 -14H14a13 13 0 1 0 -13 -13', 'M-38 6H32a14 14 0 1 1 -14 14', 'M-38 26H-4']) g.stroke(new Path2D(p));
      g.restore();
    }
    return this.strokes.length > 0 || this.gone.length > 0;
  },
  add(x, y) {
    const now = performance.now(), stroke = this.now;
    stroke.stars.push({ x, y, t: now, hit: -1e9, kind: stroke.made++ }); this.api.effect('star', note(y));
    let n = this.strokes.reduce((a, s) => a + s.stars.length, 0);
    while (n-- > MOST) { const old = this.strokes[0]; old.stars.shift(); if (!old.stars.length) this.strokes.shift(); }
  },
  press(x, y) {
    this.song = null; this.now = null;
    this.windy = this.strokes.length > 0 && Math.hypot(x - WIND[0], y - WIND[1]) < WIND[2] + 16;
    if (this.windy) return;
    const old = this.strokes.find(({ stars }) => stars.some((s) => Math.hypot(s.x - x, s.y - y) < 46));
    this.old = old;                    // 그려 둔 별을 톡 누르면 그 별자리가 다시 노래한다
    if (!old) this.begin(x, y);
  },
  begin(x, y) { this.now = { stars: [], made: 0, color: COLORS[(this.count = (this.count ?? -1) + 1) % COLORS.length] }; this.strokes.push(this.now); this.add(x, y); },
  drag(x, y) {
    if (this.windy) return;
    if (!this.now) { this.old = null; this.begin(x, y); return; }
    for (let i = 0; i < 12; i++) {     // 빨리 그어도 별 사이가 고르다
      const last = this.now.stars.at(-1), d = Math.hypot(x - last.x, y - last.y);
      if (d < GAP) break;
      this.add(last.x + (x - last.x) * GAP / d, last.y + (y - last.y) * GAP / d);
    }
  },
  release(x, y, tapped, real) {
    const now = performance.now();
    if (this.windy) {
      this.windy = false;
      if (!real || Math.hypot(x - WIND[0], y - WIND[1]) > WIND[2] + 30) return;
      this.gone = this.strokes.flatMap(({ stars, color }) => stars.map((s) => ({ x: s.x, y: s.y, color, kind: s.kind, t: now, vx: 900 + Math.random() * 900, vy: 40 + Math.random() * 120 })));
      this.strokes = []; this.api.effect('blow'); this.api.tell(2); return;
    }
    const stroke = this.now ?? this.old; this.now = this.old = null;
    if (!stroke || !real) return;
    if (stroke.stars.length > 2) { this.song = { list: stroke.stars.slice(0, 24), i: 0, next: now + 450 }; if (!this.praised) { this.praised = true; this.api.tell(1); } }
    else if (tapped) stroke.stars.forEach((s) => { s.hit = now; });
  },
};
