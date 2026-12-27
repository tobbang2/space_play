// 코드로 그리는 두 친구: 로켓과 꼬마 외계인. 그림 파일이 없어서 어떤 크기로도 또렷하다.
import { drawStar } from './scenes.js';
const FULL = 2 * Math.PI;

/** 외계인의 말. 어느 행성 화면에서나 나온다 */
export const PAL = { id: 'pal', lines: ['까꿍! 나를 찾았네!', '히히, 들켰다! 또 숨어야지.', '찾았다! 다른 행성에서 또 만나자.'] };
export const METEOR = { id: 'meteor', lines: ['별똥별을 잡았다! 반짝반짝!'] };

const ball = (g, x, y, r, light, base, dark) => { const f = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15); f.addColorStop(0, light); f.addColorStop(0.55, base); f.addColorStop(1, dark); return f; };

/**
 * 꼬마 외계인. 발바닥 가운데가 0,0이고 키는 s의 두 배쯤.
 * squash: 눌린 정도(1이 보통), arms: 팔을 든 정도(0..1), joy: 웃는 눈, t: 시간(더듬이와 눈 깜박임)
 */
export function drawPal(g, s, { squash = 1, arms = 0, joy = false, t = 0 } = {}) {
  g.save();
  g.scale(s / 100 * (2 - squash), s / 100 * squash);
  g.lineCap = g.lineJoin = 'round';
  const sway = Math.sin(t / 420) * 5;
  // 더듬이
  g.strokeStyle = '#4FA98C'; g.lineWidth = 8;
  for (const k of [-1, 1]) {
    g.beginPath(); g.moveTo(k * 24, -150); g.quadraticCurveTo(k * 26, -178, k * 40 + sway, -190); g.stroke();
    g.fillStyle = ball(g, k * 40 + sway, -194, 13, '#FFF6CF', '#FFD257', '#F0A92E'); g.beginPath(); g.arc(k * 40 + sway, -194, 13, 0, FULL); g.fill();
  }
  // 발
  g.fillStyle = '#4FA98C';
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 26, -9, 22, 11, 0, 0, FULL); g.fill(); }
  // 팔
  g.strokeStyle = '#63BF9F'; g.lineWidth = 19;
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 48, -58); g.quadraticCurveTo(k * 74, -52 - 14 * arms, k * (72 + 8 * arms), -34 - 74 * arms); g.stroke(); }
  // 몸: 머리가 크고 아래가 통통한 물방울
  g.fillStyle = ball(g, 0, -90, 88, '#C9F5DD', '#86DDBB', '#4FAE90');
  g.beginPath(); g.moveTo(0, -164);
  g.bezierCurveTo(56, -164, 76, -126, 68, -88); g.bezierCurveTo(74, -34, 50, -8, 0, -8);
  g.bezierCurveTo(-50, -8, -74, -34, -68, -88); g.bezierCurveTo(-76, -126, -56, -164, 0, -164); g.fill();
  g.fillStyle = 'rgb(240 255 244 / .75)'; g.beginPath(); g.ellipse(0, -36, 34, 23, 0, 0, FULL); g.fill();
  // 볼과 얼굴
  g.fillStyle = 'rgb(255 138 140 / .6)';
  for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 46, -88, 12, 8, 0, 0, FULL); g.fill(); }
  const blink = t % 3700 < 130;
  g.strokeStyle = '#21364A'; g.lineWidth = 6;
  for (const k of [-1, 1]) {
    if (joy || blink) { g.beginPath(); g.arc(k * 27, -104, 11, joy ? Math.PI * 1.1 : 0.1 * Math.PI, joy ? Math.PI * 1.9 : 0.9 * Math.PI); g.stroke(); continue; }
    g.fillStyle = '#21364A'; g.beginPath(); g.ellipse(k * 27, -108, 13, 16, 0, 0, FULL); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(k * 27 + 4, -114, 5, 0, FULL); g.arc(k * 27 - 5, -102, 2.5, 0, FULL); g.fill();
  }
  if (joy) { g.fillStyle = '#7A2F45'; g.beginPath(); g.arc(0, -84, 14, 0, Math.PI); g.closePath(); g.fill(); g.fillStyle = '#FF8E96'; g.beginPath(); g.ellipse(0, -74, 7, 4, 0, 0, FULL); g.fill(); }
  else { g.lineWidth = 5; g.beginPath(); g.arc(0, -90, 10, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
  g.restore();
}

/** 위를 보는 로켓. 몸 가운데가 0,0이고 높이는 s의 두 배쯤. fire: 불꽃 크기(0이면 꺼짐) */
export function drawRocket(g, s, { fire = 0, t = 0, joy = false } = {}) {
  g.save();
  g.scale(s / 100, s / 100);
  g.lineCap = g.lineJoin = 'round';
  if (fire > 0) {
    const long = (70 + 14 * Math.sin(t / 38) + 9 * Math.sin(t / 23)) * fire;
    for (const [w, l, c] of [[30, 1, '#FF7B3D'], [20, 0.72, '#FFC23F'], [10, 0.42, '#FFF7D6']]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(-w, 72); g.quadraticCurveTo(-w * 1.15, 72 + long * l * 0.55, 0, 72 + long * l * 1.5); g.quadraticCurveTo(w * 1.15, 72 + long * l * 0.55, w, 72); g.fill();
    }
  }
  // 날개
  for (const k of [-1, 1]) {
    const f = g.createLinearGradient(k * 30, 0, k * 82, 0); f.addColorStop(0, '#D9503F'); f.addColorStop(1, '#FF8468');
    g.fillStyle = f; g.beginPath(); g.moveTo(k * 38, 4); g.quadraticCurveTo(k * 82, 30, k * 78, 88); g.quadraticCurveTo(k * 58, 64, k * 32, 62); g.closePath(); g.fill();
  }
  g.fillStyle = '#5B6A9E'; g.beginPath(); g.roundRect(-28, 58, 56, 18, 7); g.fill();
  // 몸통
  const hull = () => { g.beginPath(); g.moveTo(0, -108); g.bezierCurveTo(44, -72, 60, -10, 38, 64); g.quadraticCurveTo(0, 74, -38, 64); g.bezierCurveTo(-60, -10, -44, -72, 0, -108); };
  const body = g.createLinearGradient(-52, 0, 52, 0); body.addColorStop(0, '#FFFFFF'); body.addColorStop(0.55, '#F4F1FA'); body.addColorStop(1, '#BFC3E2');
  hull(); g.fillStyle = body; g.fill();
  g.save(); hull(); g.clip();
  const nose = g.createLinearGradient(-40, 0, 40, 0); nose.addColorStop(0, '#FF8468'); nose.addColorStop(1, '#D9503F');
  g.fillStyle = nose; g.beginPath(); g.moveTo(-60, -120); g.lineTo(60, -120); g.lineTo(60, -58); g.quadraticCurveTo(0, -44, -60, -58); g.fill();
  g.fillStyle = '#FFC94F'; g.beginPath(); g.moveTo(-60, 36); g.quadraticCurveTo(0, 48, 60, 36); g.lineTo(60, 50); g.quadraticCurveTo(0, 62, -60, 50); g.fill();
  g.restore();
  // 창문과 그 안의 외계인
  g.fillStyle = '#FFC94F'; g.beginPath(); g.arc(0, -8, 33, 0, FULL); g.fill();
  g.save(); g.beginPath(); g.arc(0, -8, 26, 0, FULL); g.clip();
  g.fillStyle = '#2C3F86'; g.fillRect(-40, -50, 80, 80);
  g.translate(0, 42); drawPal(g, 36, { t, joy }); g.restore();
  g.strokeStyle = 'rgb(255 255 255 / .75)'; g.lineWidth = 4; g.beginPath(); g.arc(0, -8, 20, 1.08 * Math.PI, 1.36 * Math.PI); g.stroke();
  g.fillStyle = '#4A5A9A'; g.beginPath(); g.roundRect(-5, 48, 10, 42, 5); g.fill();
  g.restore();
}

/** 별똥별. 머리가 0,0이고 꼬리는 왼쪽으로 뻗는다 */
export function drawMeteor(g, s) {
  const f = g.createLinearGradient(-s * 5, 0, 0, 0); f.addColorStop(0, 'rgb(255 236 160 / 0)'); f.addColorStop(1, 'rgb(255 236 160 / .9)');
  g.fillStyle = f; g.beginPath(); g.moveTo(-s * 5, 0); g.quadraticCurveTo(-s, -s * 0.5, 0, -s * 0.45); g.lineTo(0, s * 0.45); g.quadraticCurveTo(-s, s * 0.5, -s * 5, 0); g.fill();
  drawStar(g, 0, 0, s * 1.25, '#FFF3B8');
}
