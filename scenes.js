// 행성이 아닌 화면들. 모두 같은 캔버스에 시안 좌표(1366×1024)로 그린다.
// start(api): 들어올 때 / draw(g, now, dt): 그리고, 계속 움직여야 하면 true / press, drag, release(x, y, tapped): 손가락
// api: pictures(그림), effect(효과음, 높이), tell(몇 번째 말), wake(다시 그리기)
import { SIGNS } from './zodiac.js';
import { STARS } from './stars.js';
import { CLOUDS } from './nebula.js';
import { SHAPES } from './shapes.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), FULL = 2 * Math.PI;
const ease = (k) => k * k * (3 - 2 * k), near = (x, y, a, b, r) => Math.hypot(x - a, y - b) < r;
/** 목표로 부드럽게 다가간다. */
const toward = (from, to, dt, speed = 6) => (Math.abs(to - from) < 0.002 ? to : to + (from - to) * Math.exp(-speed * dt));

// 별 그림 16개가 든 한 장(4×4, 칸 256px, 별 끝은 가운데에서 120px). tools/make_stars.mjs와 use_stars.mjs가 만든다
export const starSheet = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: 'media/stars.webp' });
const GOLD = [0, 1, 2, 3], PINK = [4, 5], BLUE = [6, 7], MINT = [8, 9], LAVENDER = [10, 11], PEARL = [12, 13], DIM = [14], CORAL = [15];
const STAR_KINDS = { '#FFE27A': GOLD, '#FFD257': GOLD, '#FFE3A1': GOLD, '#FFE9A8': GOLD, '#FFB3C7': PINK, '#A8E6FF': BLUE, '#9CC8FF': BLUE, '#C9F5B8': MINT, '#E3C8FF': LAVENDER, '#D5CCFF': LAVENDER, '#FFF6DC': PEARL, '#FFF3B8': PEARL, '#FFF8E0': PEARL, '#FFFFFF': PEARL, '#AEB8F0': DIM, '#FFD9B0': CORAL };
/** 별 뒤의 은은한 빛 */
export function starGlow(g, x, y, r, alpha) {
  const f = g.createRadialGradient(x, y, r * 0.2, x, y, r);
  f.addColorStop(0, `rgb(255 236 170 / ${alpha})`); f.addColorStop(1, 'rgb(255 236 170 / 0)');
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, FULL); g.fill();
}
/** 별 하나. 색이 그림을 고르고, kind는 같은 색 안의 모양이다(0 통통한 별, 그다음은 반짝이는 별). 움직이는 별은 kind가 바뀌지 않게 넘긴다 */
export function drawStar(g, x, y, r, color = '#FFE27A', kind = 0) {
  if (!(r > 0) || !starSheet?.naturalWidth) return;
  const list = STAR_KINDS[color] ?? GOLD, n = list[kind % list.length], half = r * 128 / 120;
  g.drawImage(starSheet, (n % 4) * 256, Math.floor(n / 4) * 256, 256, 256, x - half, y - half, 2 * half, 2 * half);
}

/** 혜성의 꼬리. 태양 반대쪽(오른쪽)으로 뻗는다. 곧은 파란 꼬리와 휘어진 흰 꼬리 두 개다. */
export function drawTail(g, long, size) {
  const tail = (l, wide, bend, color) => {
    const f = g.createLinearGradient(0, 0, l, 0);
    f.addColorStop(0, `rgb(${color} / .85)`); f.addColorStop(0.5, `rgb(${color} / .35)`); f.addColorStop(1, `rgb(${color} / 0)`);
    g.fillStyle = f;
    g.beginPath(); g.moveTo(0, -size * 0.95);
    g.quadraticCurveTo(l * 0.5, -size * 0.9 + bend * 0.3, l, bend - wide);
    g.lineTo(l, bend + wide);
    g.quadraticCurveTo(l * 0.5, size * 0.9 + bend * 0.3, 0, size * 0.95);
    g.fill();
  };
  tail(long, size * 1.1, 0, '95 165 255');
  tail(long * 0.82, size * 1.7, size * 1.5, '232 246 255');
}
export function drawIce(g, r) {
  const f = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.9);
  f.addColorStop(0, 'rgb(200 232 255 / .8)'); f.addColorStop(1, 'rgb(160 210 255 / 0)');
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, r * 1.9, 0, FULL); g.fill();
  const rock = [1, 0.9, 1.04, 0.92, 1, 0.88, 1.03, 0.93, 0.98].map((k, i) => [r * k * Math.cos(i / 9 * FULL), r * k * Math.sin(i / 9 * FULL)]);
  g.fillStyle = '#F4FBFF'; g.beginPath(); rock.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
  g.fillStyle = '#BCD9EC';
  for (const [x, y, k] of [[-0.35, -0.2, 0.2], [0.3, 0.3, 0.26], [0.25, -0.45, 0.13], [-0.25, 0.45, 0.14]]) { g.beginPath(); g.ellipse(x * r, y * r, k * r, k * r * 0.75, 0.4, 0, FULL); g.fill(); }
}

// MARK: 달. 누르면 보름달, 반달, 초승달로 바뀌고, 옆으로 밀면 조금씩 차고 기운다

const PHASES = [1, 0.5, 0.13];         // 밝은 부분의 크기
const moon = {
  id: 'moon', name: '달', bg: '#232A6B', dots: '#A9B4F5',
  lines: ['동글동글 보름달이야.', '반만 보이네? 반달이야!', '손톱처럼 얇은 초승달이야.'],
  start(api) { this.api = api; this.lit = this.goal = 1; this.held = false; this.at = 0; },
  draw(g, now, dt) {
    const x = 760, y = 420, r = 330;
    if (!this.held) this.lit = toward(this.lit, this.goal, dt, 5);
    const glow = g.createRadialGradient(x, y, r * 0.95, x, y, r * 1.35);
    glow.addColorStop(0, `rgb(255 246 214 / ${0.32 * this.lit})`); glow.addColorStop(1, 'rgb(255 246 214 / 0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 1.35, 0, FULL); g.fill();
    g.drawImage(this.api.pictures.moon, x - r * 1.04, y - r * 1.04, r * 2.08, r * 2.08);
    if (this.lit < 0.995) {            // 북반구에서 차오르는 달은 오른쪽이 밝다
      const w = r * 1.004, bulge = 1 - 2 * this.lit;
      g.fillStyle = 'rgb(20 25 72 / .93)';
      g.beginPath(); g.arc(x, y, w, -Math.PI / 2, Math.PI / 2, true);
      g.ellipse(x, y, Math.abs(bulge) * w, w, 0, Math.PI / 2, -Math.PI / 2, bulge > 0);
      g.fill();
    }
    return this.held || this.lit !== this.goal;
  },
  set(i) { this.at = i; this.goal = PHASES[i]; this.api.tell(i); },
  press() { this.held = false; },
  drag(x, y, dx) { this.held = true; this.lit = clamp(this.lit + dx / 620, 0.06, 1); },
  release(x, y, tapped) {
    if (tapped) { if (near(x, y, 760, 420, 380)) { this.api.effect('pop'); this.set((this.at + 1) % 3); } return; }
    this.held = false;
    const i = this.lit > 0.75 ? 0 : this.lit > 0.32 ? 1 : 2;   // 가장 가까운 모양으로 맞춘다
    if (i === this.at) this.goal = PHASES[i]; else { this.api.effect('tok'); this.set(i); }
  },
};

// MARK: 별 잇기. 북두칠성이 쓰고, 나중에 별자리 12개도 같이 쓴다

/**
 * stars: 이을 차례대로 [x, y], links: 그을 선 [별, 별]
 * more.steps: 몇 번 만에 다 잇나(별이 많으면 한 번에 여러 개가 이어진다), more.middle: 첫 별 뒤의 말, more.end: 다 이은 뒤의 말
 * more.picture(g, k, api): 다 이은 뒤의 그림. k는 0..1, more.move: 다 이은 뒤 누르면 움직이는 모양. 없으면 처음부터 다시 잇는다
 */
export function linking(place, stars, links, more) {
  const ORDER = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2], all = stars.length, steps = Math.min(more.steps ?? all, all);
  const goals = Array.from({ length: steps }, (_, i) => Math.round(i * (all - 1) / (steps - 1)));   // 크게 반짝이는 별들
  const cx = stars.reduce((a, [x]) => a + x, 0) / all, cy = 360;
  return {
    ...place,
    start(api) { this.api = api; this.step = this.count = 0; this.lit = []; this.shown = 0; this.missed = 0; this.finishedAt = 0; this.movedAt = -1e9; this.pull = [0, 0]; this.held = false; this.again = false; },
    draw(g, now, dt) {
      const full = this.count === all;
      this.shown = toward(this.shown, full && now > this.lit[all - 1] ? 1 : 0, dt, 3);
      if (!this.held) this.pull = this.pull.map((v) => (Math.abs(v) < 0.5 ? 0 : v * Math.exp(-7 * dt)));
      const moving = now - this.movedAt < 1300, m = clamp((now - this.movedAt) / 1300), swing = moving ? Math.sin(m * 3 * Math.PI) * (1 - m) * 1.25 : 0;
      g.save();
      if (more.move) {
        const [x, y, turn, big] = more.move;
        g.translate(cx + x * swing + this.pull[0], cy + y * swing + this.pull[1]); g.rotate((turn * swing + this.pull[0] / 14) * Math.PI / 180); g.scale(1 + (big - 1) * swing, 1 + (big - 1) * swing); g.translate(-cx, -cy);
      }
      if (this.shown > 0) { g.save(); g.globalAlpha = this.shown; more.picture(g, this.shown, this.api); g.restore(); }
      if (more.move) g.globalAlpha = 1 - 0.45 * this.shown;                // 그림이 잘 보이게 별과 선은 옅어진다
      g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#8FA4F2';
      for (const [a, b] of links) {
        const last = Math.max(a, b);
        if (last >= this.count || now < this.lit[last]) continue;
        const k = ease(clamp((now - this.lit[last]) / 350)), [x0, y0] = stars[Math.min(a, b)], [x1, y1] = stars[last];
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.stroke();
      }
      const small = all > 8 ? 0.8 : 1;
      stars.forEach(([x, y], i) => {
        const lit = i < this.count && now >= this.lit[i], next = i === goals[this.step], beat = 0.5 + 0.5 * Math.sin(now / 260);
        if (next) starGlow(g, x, y, 84 + 20 * beat + 30 * this.missed, 0.45 + 0.3 * beat);
        const pop = lit ? 1 + 0.7 * Math.sin(Math.PI * clamp((now - this.lit[i]) / 400)) : 1;
        drawStar(g, x, y, (lit ? 40 * small : next ? 36 : 26 * small) * pop, lit || next ? '#FFE27A' : '#AEB8F0');
      });
      g.restore();
      this.missed = toward(this.missed, 0, dt, 4);
      return !full || this.shown < 1 || moving || this.held || this.pull.some(Boolean) || now - this.lit[all - 1] < 500;
    },
    /** 다음 별에 닿았으면 거기까지 잇는다. */
    touch(x, y, now = performance.now()) {
      const goal = goals[this.step];
      if (goal === undefined || !near(x, y, ...stars[goal], 95)) return false;
      for (let i = this.count, n = 0; i <= goal; i++, n++) this.lit[i] = now + n * 170;
      this.count = goal + 1;
      this.api.effect('star', ORDER[this.step % 8]);
      this.step++;
      if (this.count === all) { this.finishedAt = this.lit[all - 1]; const stay = this.lit; setTimeout(() => { if (this.lit === stay) this.api.effect('done'); }, this.finishedAt - now + 380); this.api.tell(more.end); }
      else if (this.step === 1 && more.middle) this.api.tell(more.middle);
      return true;
    },
    press(x, y) { this.took = this.touch(x, y); },
    drag(x, y, dx, dy) {                                               // 손가락으로 죽 이어도 된다
      if (this.touch(x, y)) this.took = true;
      else if (more.move && this.count === all && !this.took) { this.held = true; this.pull = [clamp(this.pull[0] + dx * 0.6, -190, 190), clamp(this.pull[1] + dy * 0.6, -110, 110)]; }
    },
    release(x, y, tapped) {
      this.held = false;
      if (!tapped || this.took) return;
      const now = performance.now();
      if (this.count < all) { this.missed = 1; this.api.effect('tok'); return; }   // 다음 별이 크게 반짝여 알려 준다
      if (now - this.finishedAt < 1200) return;
      this.api.effect('pop');
      if (more.move) { if (now - this.movedAt < 700) return; this.movedAt = now; this.again = !this.again; this.api.tell(this.again ? more.end + 1 : more.end); }
      else { this.step = this.count = 0; this.lit = []; this.api.tell(0); }
    },
  };
}

// 북두칠성의 진짜 자리 [적경(시), 적위(도)]. 손잡이 끝부터 국자 순서
const DIPPER = [[13.79, 49.31], [13.40, 54.93], [12.90, 55.96], [12.26, 57.03], [11.90, 53.69], [11.03, 56.38], [11.06, 61.75]]
  .map(([ra, de]) => [760 - (ra - 12.42) * 15 * 0.5592 * 42, 350 - (de - 55.3) * 42]);
const dipper = linking({
  id: 'dipper', name: '북두칠성', bg: '#1B2160', dots: '#8FA0EE',
  lines: ['별을 콕콕 눌러 이어 볼까?', '반짝! 다음 별은 어디 있지?', '국자 모양이 나왔다! 북두칠성이야.'],
}, DIPPER, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 6]], { middle: 1, end: 2, picture: (g) => {
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = '#D9A24E'; g.lineWidth = 64;                        // 국자 손잡이
  g.beginPath(); DIPPER.slice(0, 4).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  g.fillStyle = '#C48A38'; g.strokeStyle = '#D9A24E'; g.lineWidth = 56;  // 국자 그릇
  g.beginPath(); DIPPER.slice(3).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke();
} });

// MARK: 은하수. 누르면 멀리 날아가 바람개비 모양을 보고, 밀면 돌아간다

const milkyway = {
  id: 'milkyway', name: '은하수', bg: '#171A52', dots: '#A9B4F5',
  lines: ['은하수는 별이 아주 많이 모인 별 강이야.', '멀리서 보면 빙글빙글 바람개비 모양!'],
  start(api) { this.api = api; this.far = this.goal = 0; this.angle = 0; this.speed = 0; this.held = false; },
  draw(g, now, dt) {
    if (this.far !== this.goal) this.far += clamp(this.goal - this.far, -dt / 1.5, dt / 1.5);
    const k = ease(this.far), { river, spiral } = this.api.pictures;
    if (!this.held) { this.angle += (this.speed - 0.12) * dt; this.speed *= Math.exp(-1.5 * dt); if (Math.abs(this.speed) < 0.01) this.speed = 0; }   // 나선 팔이 뒤로 끌리는 방향
    if (k < 1) {                       // 강이 작아지며 나선 팔 하나로 들어간다
      const s = 1.25 * (1 - 0.8 * k);
      g.save(); g.globalAlpha = 1 - clamp(k * 1.6 - 0.4); g.translate(760, 420); g.rotate(0.55 + 0.9 * k); g.scale(s, s); g.drawImage(river, -450, -650); g.restore();
    }
    if (k > 0) {
      const s = 0.9 * (2.6 - 1.6 * k);
      g.save(); g.globalAlpha = clamp(k * 1.7 - 0.5); g.translate(780, 415); g.scale(s, s * 0.94); g.rotate(this.angle); g.drawImage(spiral, -450, -450, 900, 900); g.restore();
    }
    return this.held || this.far !== this.goal || this.far > 0;
  },
  press() { this.speed = 0; },
  drag(x, y, dx, dy, dt) {
    if (this.goal === 0) return;
    this.held = true;
    const a = Math.atan2(y - 415, x - 780), b = Math.atan2(y - dy - 415, x - dx - 780);
    let step = a - b; step -= FULL * Math.round(step / FULL); step = clamp(step, -0.3, 0.3);
    this.angle += step;
    this.speed = clamp(this.speed * 0.6 + step / Math.max(0.008, dt) * 0.4, -5, 5);
  },
  release(x, y, tapped) {
    this.held = false;
    if (!tapped) return;
    this.speed = 0; this.goal = this.goal ? 0 : 1;
    this.api.effect('whoosh'); this.api.tell(this.goal);
  },
};

// MARK: 혜성. 태양 가까이 끌고 가면 꼬리가 길어지고, 누르면 태양을 한 바퀴 돌고 온다

const SUN_AT = [250, 370, 105], REST = [1010, 330];
const comet = {
  id: 'comet', name: '혜성', bg: '#1B3A6E', dots: '#8FB6EE',
  lines: ['혜성은 우주를 여행하는 얼음덩어리야.', '태양 가까이 가면 꼬리가 길어져!'],
  start(api) { this.api = api; [this.x, this.y] = REST; this.flight = 0; this.held = false; this.told = false; },
  draw(g, now, dt) {
    const [sx, sy, sr] = SUN_AT;
    if (this.flight) {                 // 태양 뒤로 돌아 제자리로 오는 길쭉한 길. 태양 가까이에서 빨라진다
      const k = clamp((now - this.flight) / 4200), m = FULL * k, e = 0.62;
      const far = REST[0] - sx, a = far / (1 + e);    // 가장 먼 곳에서 떠난다
      let F = m + Math.PI; for (let i = 0; i < 8; i++) F -= (F - e * Math.sin(F) - m - Math.PI) / (1 - e * Math.cos(F));
      this.x = sx - a * (Math.cos(F) - e); this.y = sy + a * Math.sqrt(1 - e * e) * 0.62 * Math.sin(F) + (REST[1] - sy) * (1 - Math.sin(k * Math.PI));
      if (k === 1) { this.flight = 0; [this.x, this.y] = REST; }
    }
    const glow = g.createRadialGradient(sx, sy, sr * 0.8, sx, sy, sr * 2.1);
    glow.addColorStop(0, 'rgb(255 190 70 / .7)'); glow.addColorStop(1, 'rgb(255 160 50 / 0)');
    g.fillStyle = glow; g.beginPath(); g.arc(sx, sy, sr * 2.1, 0, FULL); g.fill();
    g.drawImage(this.api.pictures.sun, sx - sr * 1.04, sy - sr * 1.04, sr * 2.08, sr * 2.08);
    const d = Math.hypot(this.x - sx, this.y - sy), warm = clamp((820 - d) / 560);
    g.save(); g.translate(this.x, this.y);
    g.save(); g.rotate(Math.atan2(this.y - sy, this.x - sx)); drawTail(g, 130 + 620 * warm ** 1.2, 44); g.restore();
    drawIce(g, 50); g.restore();
    return this.held || !!this.flight;
  },
  press(x, y) { this.told = false; if (near(x, y, this.x, this.y, 130)) { this.flight = 0; this.held = true; this.off = [this.x - x, this.y - y]; } },
  drag(x, y) {
    if (!this.held) return;
    const [sx, sy, sr] = SUN_AT; let a = clamp(x + this.off[0], 60, 1306), b = clamp(y + this.off[1], 60, 840);
    const d = Math.hypot(a - sx, b - sy) || 1, least = sr + 70;          // 태양에 빠지지는 않는다
    if (d < least) { a = sx + (a - sx) / d * least; b = sy + (b - sy) / d * least; }
    this.x = a; this.y = b;
    if (!this.told && d < 430) { this.told = true; this.api.effect('ice'); this.api.tell(1); }
  },
  release(x, y, tapped) {
    const mine = this.held; this.held = false;
    if (tapped && !this.flight && (mine || near(x, y, ...SUN_AT.slice(0, 2), 160))) { [this.x, this.y] = REST; this.flight = performance.now(); this.api.effect('whoosh'); this.api.tell(1); }
  },
};

// 생일 별자리 12개. 그림은 1366×700 자리에 맞춰 그려 두었다
const signs = SIGNS.map((s) => linking(s, STARS[s.id].stars, STARS[s.id].links, { steps: 6, end: 1, move: s.move, picture: (g, k, api) => { const i = api.art('fig-' + s.id, 'webp'); if (i.naturalWidth) g.drawImage(i, 0, 0, 1366, 700); } }));

// MARK: 성운. 누르면 닮은 모양이 선으로 그려지고, 한 번 더 누르면 별이 반짝인다. 구름을 문지르면 반짝이가 나온다

let soft;                               // 가장자리를 흐린 그림. 화면 비율이 4:3이 아닐 때만 쓴다
const clouds = CLOUDS.map((c) => {
  const { dots } = SHAPES[c.id];
  let paths;
  return {
    ...c,
    start(api) { this.api = api; this.at = 0; this.shown = 0; this.line = 0; this.goneAt = this.drawnAt = this.shineAt = -1e9; this.sparks = []; this.rubbed = 0; this.softened = false; soft ??= document.createElement('canvas'); paths ??= SHAPES[c.id].paths.map(([d, length]) => [new Path2D(d), length]); },
    draw(g, now, dt) {
      const cloud = this.api.art('neb-' + c.id, 'jpg'), [x0, y0, x1, y1] = this.api.view();
      if (cloud.naturalWidth) {
        if (x0 > -8 && y0 > -8) g.drawImage(cloud, -8, -6, 1382, 1036);
        else {                         // 4:3이 아니면 넓게 그린 바탕 위에 제자리 그림을 부드럽게 얹는다
          const wide = this.api.art(`neb-${c.id}-wide`, 'jpg');
          if (wide.naturalWidth) g.drawImage(wide, -447, -400, 2260, 1824);
          if (!this.softened) {
            this.softened = true; soft.width = 1366; soft.height = 1024;
            const q = soft.getContext('2d'); q.drawImage(cloud, 0, 0, 1366, 1024); q.globalCompositeOperation = 'destination-in';
            for (const [a, b] of [[1366, 0], [0, 1024]]) { const f = q.createLinearGradient(0, 0, a, b); f.addColorStop(0, '#0000'); f.addColorStop(0.14, '#000'); f.addColorStop(0.86, '#000'); f.addColorStop(1, '#0000'); q.fillStyle = f; q.fillRect(0, 0, 1366, 1024); }
          }
          g.drawImage(soft, 0, 0);
        }
      }
      const shade = g.createLinearGradient(0, y1 - 420, 0, y1);         // 글자가 잘 보이게 아래쪽을 어둡게
      shade.addColorStop(0, c.bg + '00'); shade.addColorStop(0.55, c.bg + 'B0'); shade.addColorStop(1, c.bg + 'E6');
      g.fillStyle = shade; g.fillRect(x0, y1 - 420, x1 - x0, 420);

      this.shown = toward(this.shown, this.at === 1 ? 1 : 0, dt, 5);
      const drawn = clamp((now - this.drawnAt) / 1300), after = clamp((now - this.drawnAt - 1300) / 1500), swing = after > 0 && after < 1 ? Math.sin(after * 3 * Math.PI) * (1 - after) * 1.3 : 0;
      if (this.shown > 0) {
        const [x, y, turn, wide, tall] = c.move, k = ease(drawn);
        g.save(); g.globalAlpha = this.shown;
        g.translate(735 + x * swing, 390 + y * swing); g.rotate(turn * swing * Math.PI / 180); g.scale(1 + (wide - 1) * swing, 1 + (tall - 1) * swing); g.translate(-735, -390);
        g.lineCap = g.lineJoin = 'round';
        for (const [color, w] of [[c.bg + '8C', 22], ['#FFF6DC', 10]]) {
          g.strokeStyle = color; g.lineWidth = w;
          for (const [p, length] of paths) { g.setLineDash(k < 1 ? [length * k, length + 60] : []); g.stroke(p); }
        }
        g.fillStyle = '#FFF6DC';
        for (const [a, b, r] of dots) { g.beginPath(); g.arc(a, b, r * clamp(drawn * 4 - 3), 0, FULL); g.fill(); }
        g.restore();
      }
      const shining = now - this.shineAt < 2200;
      if (shining && Math.random() < dt * 26) { const a = Math.random() * FULL, r = Math.sqrt(Math.random()) * 330; this.spark(735 + r * 1.2 * Math.cos(a), 370 + r * Math.sin(a), now); }
      this.sparks = this.sparks.filter((s) => now - s.t < s.life);
      for (const s of this.sparks) { const k = (now - s.t) / s.life; g.globalAlpha = 1 - k * k; drawStar(g, s.x + s.vx * k, s.y + s.vy * k, s.r * Math.sin(Math.PI * Math.min(1, 0.15 + k)), s.color, s.kind); }
      g.globalAlpha = 1;
      return shining || this.sparks.length > 0 || this.shown !== (this.at === 1 ? 1 : 0) || (this.at === 1 && after < 1);
    },
    spark(x, y, t = performance.now()) {
      if (this.sparks.length < 70) this.sparks.push({ x, y, t, vx: (Math.random() - 0.5) * 70, vy: (Math.random() - 0.7) * 70, r: 16 + Math.random() * 30, life: 600 + Math.random() * 600, color: Math.random() < 0.6 ? '#FFF6DC' : '#FFE27A', kind: Math.floor(Math.random() * 4) });
    },
    step() {
      this.at = (this.at + 1) % 3; this.rubbed = 0;
      const now = performance.now();
      if (this.at === 1) { this.drawnAt = now; this.api.effect('done'); }
      else if (this.at === 2) { this.shineAt = now; this.api.effect('twinkle'); }
      else this.api.effect('pop');
      this.api.tell(this.at);
    },
    press(x, y) { this.spark(x, y); this.spark(x, y); },
    drag(x, y, dx, dy) {
      const far = Math.hypot(dx, dy);
      this.rubbed += far;
      for (let i = 0; i < Math.min(4, Math.ceil(far / 30)); i++) this.spark(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60);
      if (this.at === 0 && this.rubbed > 1100) this.step();             // 많이 문질러도 모양이 나온다
    },
    release(x, y, tapped) { if (tapped && performance.now() - this.drawnAt > 900) this.step(); },
  };
});

export const SCENES = [moon, dipper, milkyway, comet, ...signs, ...clouds];
