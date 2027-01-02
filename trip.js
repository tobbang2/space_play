// 로켓 타고 가기: 셋, 둘, 하나, 발사! 날아가는 동안 손가락을 따라다니며 별을 모으고, 행성이 커지면 도착한다.
import { drawStar, starGlow } from './scenes.js';
const PRIZES = ['#FFE27A', '#FFB3C7', '#A8E6FF', '#FFE27A', '#C9F5B8', '#E3C8FF', '#FFD9B0'];   // 모으는 별의 색
import { drawRocket } from './friends.js';
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (k) => k * k * (3 - 2 * k);
const COUNT = 1150, LIFT = 3 * COUNT, CRUISE = LIFT + 1500, NEAR = CRUISE + 6500, LAND = NEAR + 1900;   // 시작한 때부터(1/1000초)
const RATES = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

export const TRIP = {
  id: 'trip', name: '로켓', bg: '#141A4F', dots: '#8FA2EE', plain: true, to: null,
  lines: ['셋!', '둘!', '하나!', '발사!', '별을 모으며 슝슝 날아가자!', '로켓을 타고 어디로 갈까?'],
  start(api) {
    this.api = api; this.t0 = performance.now(); this.told = 0; this.x = this.aim = 683; this.y = 600; this.aimY = 560; this.left = false;
    this.streaks = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), v: 0.5 + Math.random() }));
    this.stars = []; this.sparks = []; this.got = 0; this.born = 0; this.made = 0;
  },
  draw(g, now, dt) {
    const t = now - this.t0, [x0, y0, x1, y1] = this.api.view(), w = x1 - x0, h = y1 - y0;
    const step = t < LIFT ? Math.floor(t / COUNT) : t < CRUISE ? 3 : 4;
    if (step > this.told) { this.told = step; this.api.tell(step); if (step < 3) this.api.effect('tok'); else if (step === 3) this.api.effect('launch'); }
    const fast = clamp((t - LIFT) / 1300), slow = clamp((t - NEAR) / 1700), speed = ease(fast) * (1 - 0.85 * ease(slow));
    // 지나가는 별빛
    g.lineCap = 'round'; g.strokeStyle = 'rgb(200 214 255 / .55)';
    for (const s of this.streaks) {
      s.y += s.v * speed * dt * 1.1; if (s.y > 1.1) { s.y = -0.1; s.x = Math.random(); }
      g.lineWidth = 2 + 3 * s.v; g.beginPath(); g.moveTo(x0 + s.x * w, y0 + s.y * h); g.lineTo(x0 + s.x * w, y0 + s.y * h - 1 - 90 * s.v * speed); g.stroke();
    }
    // 떠나는 땅
    const gone = clamp((t - LIFT) / 1500) ** 2;
    if (gone < 1) { g.fillStyle = '#3B4A9C'; g.beginPath(); g.ellipse(683, 1010 + 700 * gone, Math.max(1100, w * 0.75), 250, 0, 0, FULL); g.fill(); g.fillStyle = '#5566BE'; g.beginPath(); g.ellipse(683, 806 + 700 * gone, 190, 34, 0, 0, FULL); g.fill(); }
    // 다가오는 행성
    if (t > NEAR - 600) {
      const k = clamp((t - NEAR + 600) / 2500), r = 40 + 330 * k * k;
      g.globalAlpha = clamp(k * 5); g.drawImage(this.api.face(this.to.id), 683 - r, 250 - r, 2 * r, 2 * r); g.globalAlpha = 1;
    }
    // 모을 별
    if (t > CRUISE - 300 && t < NEAR - 900 && now - this.born > 520) { this.born = now; this.stars.push({ x: 180 + Math.random() * 1006, y: y0 - 60, v: 270 + Math.random() * 130, color: PRIZES[this.made % PRIZES.length], kind: this.made++ }); }
    for (const s of this.stars) {
      s.y += s.v * dt;
      starGlow(g, s.x, s.y, 84, 0.5);
      drawStar(g, s.x, s.y, 46 + 5 * Math.sin(now / 160 + s.x), s.color, s.kind);
      if (Math.hypot(s.x - this.x, s.y - this.y + 30) < 130) this.take(s, now);
    }
    this.stars = this.stars.filter((s) => !s.got && s.y < y1 + 80);
    this.sparks = this.sparks.filter((s) => now - s.t < 700);
    for (const s of this.sparks) { const k = (now - s.t) / 700; g.globalAlpha = 1 - k; drawStar(g, s.x + s.vx * k, s.y + s.vy * k, 24, s.color, 1); }
    g.globalAlpha = 1;
    // 로켓
    const flying = t > CRUISE - 700 && t < NEAR, pull = 1 - Math.exp(-6 * dt);
    if (flying) { this.x += (this.aim - this.x) * pull; this.y += (this.aimY - this.y) * pull; }
    else if (t >= NEAR) { this.x += (683 - this.x) * pull * 0.6; this.y += (470 - this.y) * pull * 0.4; }
    const shake = this.api.calm() ? 0 : t < LIFT ? 2.5 * t / LIFT : 5 * (1 - fast), size = 160 - 40 * ease(fast) - 105 * ease(slow);
    g.save(); g.translate(this.x + shake * Math.sin(now / 17), this.y + shake * Math.cos(now / 13)); g.rotate(flying ? clamp((this.aim - this.x) / 700, -0.45, 0.45) : 0);
    drawRocket(g, size, { t: now, fire: t < LIFT ? 0.25 * clamp((t - 2 * COUNT) / 600) : 1 - 0.7 * slow, joy: t > LIFT }); g.restore();
    // 큰 숫자
    if (t < LIFT) {
      const k = (t % COUNT) / COUNT, pop = 1 + 0.5 * Math.max(0, 1 - k * 5), n = 3 - Math.floor(t / COUNT);
      g.save(); g.translate(683, 235); g.scale(pop, pop); g.globalAlpha = clamp((1 - k) * 5);
      g.fillStyle = '#FFE27A'; g.beginPath(); g.arc(0, 0, 112, 0, FULL); g.fill();
      const art = this.api.art('count-' + n); if (art.naturalWidth) g.drawImage(art, -art.naturalWidth / 4, -art.naturalHeight / 4 + 28, art.naturalWidth / 2, art.naturalHeight / 2);
      g.restore();
    }
    if (t > LAND && !this.left) { this.left = true; this.api.arrive(this.to); }
    return true;
  },
  take(s, now) {
    s.got = true; this.api.effect('star', RATES[this.got++ % RATES.length]);
    for (let i = 0; i < 8; i++) this.sparks.push({ x: s.x, y: s.y, vx: 120 * Math.cos(i / 8 * FULL), vy: 120 * Math.sin(i / 8 * FULL), t: now, color: s.color });
  },
  steer(x, y) { this.aim = clamp(x, 110, 1256); this.aimY = clamp(y, 330, 740); },
  press(x, y) { this.steer(x, y); const s = this.stars.find((s) => Math.hypot(s.x - x, s.y - y) < 90); if (s) this.take(s, performance.now()); },   // 별을 바로 눌러도 된다
  drag(x, y) { this.steer(x, y); },
  release() {},
};
