// 폴짝 놀이: 똑같이 뛰어도 달에서는 높이 오래, 목성에서는 낮게 잠깐. 높이와 시간은 진짜 중력의 비율 그대로다.
// 목성은 사실 디딜 땅이 없는 가스 행성이다. 구름 위에 설 수 있다고 치고 논다.
import { drawPal } from './friends.js';
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const TOP = 610, HIGH = 62, LONG = 640;     // 땅의 높이, 지구에서 뛰는 높이와 시간
// [id, 가운데 x, 반지름, 중력(지구가 1)]
const LANDS = [['moon', 240, 105, 0.165], ['earth', 610, 130, 1], ['jupiter', 985, 160, 2.53]];
export const HOP = {
  id: 'hop', name: '폴짝 놀이', bg: '#2A2F7A', dots: '#A9B4F5', plain: true,
  lines: ['콕 누르면 폴짝! 누가 제일 높이 뛸까?', '달에서는 둥실둥실, 아주 높이 올라가!', '지구에서는 폴짝!', '목성에서는 몸이 무거워서 콩!'],
  start(api) { this.api = api; this.pals = LANDS.map(() => ({ at: -1e9, landed: -1e9, up: false })); this.pressed = -1; },
  draw(g, now) {
    let high = 0;
    LANDS.forEach(([id, x, r, pull], i) => {
      const p = this.pals[i], w = r * 1.04, long = LONG / pull;
      g.drawImage(id === 'moon' ? this.api.pictures.moon : this.api.face(id), x - w, TOP + r - w, 2 * w, 2 * w);
      const k = (now - p.at) / long;
      if (p.up && k >= 1) { p.up = false; p.landed = now; this.api.effect(id === 'jupiter' ? 'hit' : 'tok'); }
      high = p.up ? 4 * k * (1 - k) * HIGH / pull : 0;
      const bump = clamp((now - p.landed) / 320), sink = p.up ? 1 + 0.1 * (1 - clamp(k * 4)) : this.pressed === i ? 0.72 : 1 - Math.sin(bump * Math.PI) * (id === 'jupiter' ? 0.34 : 0.16) * (bump < 1);
      g.fillStyle = `rgb(10 14 50 / ${0.35 - 0.25 * clamp(high / 300)})`; g.beginPath(); g.ellipse(x, TOP + 6, 46 - 14 * clamp(high / 300), 9, 0, 0, FULL); g.fill();
      g.save(); g.translate(x, TOP + 8 - high); g.rotate(p.up && id === 'moon' ? 0.16 * Math.sin((now - p.at) / 500) : 0);
      drawPal(g, 76, { t: now + i * 900, squash: sink, joy: p.up, arms: p.up ? 0.75 + 0.25 * Math.sin(now / 110) : 0 }); g.restore();
    });
    return true;
  },
  /** 땅이나 외계인, 그 위의 빈 곳까지 세로로 넓게 잡는다 */
  at(x, y) { return y < 130 || y > 930 ? -1 : LANDS.findIndex(([, a, r]) => Math.abs(x - a) < Math.max(r, 130) + 25); },
  press(x, y) { const i = this.at(x, y); this.pressed = i >= 0 && !this.pals[i].up ? i : -1; },
  drag() {},
  release(x, y, tapped, real) {
    const i = this.pressed; this.pressed = -1;
    if (!real || i < 0 || this.at(x, y) !== i) return;
    this.pals[i].up = true; this.pals[i].at = performance.now();
    this.api.effect('hop', [0.8, 1.1, 1.5][i]); this.api.tell(1 + i);
  },
};
