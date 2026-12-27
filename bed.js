// 잘 자: 행성을 하나씩 톡톡 재운다. 모두 잠들면 어두워지고, 어른이 자물쇠를 2초 눌러야 아침이 된다.
const FULL = 2 * Math.PI, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), RIM = { saturn: 2.312, uranus: 1.56 };
// [id, 부르는 말, x, y, 반지름]
const BEDS = [['sun', '태양아', 90, 690, 160], ['mercury', '수성아', 312, 664, 30], ['venus', '금성아', 418, 644, 48], ['earth', '지구야', 532, 634, 56], ['mars', '화성아', 642, 646, 36], ['jupiter', '목성아', 798, 640, 102], ['saturn', '토성아', 1012, 644, 54], ['uranus', '천왕성아', 1190, 644, 42], ['neptune', '해왕성아', 1308, 638, 42]];
const dimmed = {};
/** 잠든 행성의 어두운 그림 */
function dim(id, face) {
  if (dimmed[id]) return dimmed[id];
  const c = dimmed[id] = Object.assign(document.createElement('canvas'), { width: face.width, height: face.height }), g = c.getContext('2d');
  g.drawImage(face, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgb(16 20 62 / .66)'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
export const LATE = '이제 잘 시간이야. 달님을 콕 눌러 줘.';   // 놀이 시간이 끝났을 때
export const BED = {
  id: 'goodnight', name: '잘 자', bg: '#10173F', dots: '#8C97DA', plain: true,
  lines: ['행성을 톡톡, 재워 줄까?', '쿨쿨, 모두 잠들었어. 내일 또 만나자.', ...BEDS.map(([, call]) => `잘 자, ${call}.`)],
  start(api) { this.api = api; this.slept = {}; this.last = null; this.allAt = 0; this.locked = false; this.pressed = null; },
  draw(g, now) {
    const [x0, y0, x1, y1] = this.api.view(), title = this.api.art('title-goodnight'), zzz = this.api.art('zzz');
    if (title.naturalWidth) g.drawImage(title, 683 - title.naturalWidth / 4, 150 - title.naturalHeight / 4, title.naturalWidth / 2, title.naturalHeight / 2);
    let busy = !!this.allAt && now - this.allAt < 3200;
    for (const [id, , x, y, r] of BEDS) {
      const face = id === 'sun' ? this.api.pictures.sun : this.api.face(id), at = this.slept[id], k = at ? clamp((now - at) / 1200) : 0, nod = at ? Math.sin(clamp((now - at) / 700) * Math.PI) * 12 : 0, w = r * 1.04 * (RIM[id] ?? 1);
      if (at && now - at < 2600) busy = true;
      if (k < 1) g.drawImage(face, x - w, y - w + nod, 2 * w, 2 * w);
      if (k > 0) { g.globalAlpha = k; g.drawImage(dim(id, face), x - w, y - w + nod, 2 * w, 2 * w); g.globalAlpha = 1; }
    }
    // 이불
    g.fillStyle = '#5A4AA3';
    const edge = 'C120 650 260 710 420 660S700 690 860 668S1180 700 1366 655', [a, b, c, d] = [x0 - 5, x1 + 5, y1 + 5, 0].map(Math.round);
    g.fill(new Path2D(`M${a} 700L0 700${edge}L${b} 655V${c}H${a}Z`));
    g.fillStyle = '#6656B2';
    for (let i = Math.floor(a / 125); i * 125 < b; i++) for (let j = 0; 800 + j * 75 < c; j++) { g.beginPath(); g.arc(60 + i * 125 + (j % 2) * 62, 800 + j * 75, [16, 24, 12][((i + j) % 3 + 3) % 3], 0, FULL); g.fill(); }
    g.fillStyle = '#E9E3FF';
    g.fill(new Path2D(`M${a} 700L0 700${edge}L${b} 655V715H1366C1180 760 1040 720 860 728S580 700 420 720S120 710 0 760H${a}Z`));
    if (zzz.naturalWidth) for (const [id, , x, y, r] of BEDS) {
      const at = this.slept[id]; if (!at) continue;
      const k = clamp((now - at - 300) / 2200), h = r > 90 ? 84 : 62, w = h * zzz.naturalWidth / zzz.naturalHeight;
      g.globalAlpha = Math.min(1, k * 2.5); g.drawImage(zzz, Math.min(x - w / 2 + 8, 1356 - w), Math.max(y - r - 26, 480) - h - 22 * (1 - (1 - k) ** 2) + 22, w, h); g.globalAlpha = 1;
    }
    if (this.allAt) { g.fillStyle = `rgb(7 11 44 / ${0.55 * clamp((now - this.allAt) / 3000)})`; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
    return busy;
  },
  tuck(x, y, more) {
    if (this.allAt) return;
    const [d, bed] = BEDS.filter(([id]) => !this.slept[id]).map((q) => [Math.hypot(x - q[2], y - q[3]) - Math.max(q[4], more), q]).sort((p, q) => p[0] - q[0])[0];
    if (d > 0) return;
    const now = performance.now(), n = BEDS.indexOf(bed);
    this.slept[bed[0]] = now;
    if (Object.keys(this.slept).length < BEDS.length) { this.api.effect('sleep', 1.15 - n * 0.04); this.api.tell(2 + n); return; }
    this.allAt = now; this.locked = true;
    this.api.effect('lull'); this.api.tell(1); this.api.settle();
  },
  press() {},
  drag(x, y) { this.tuck(x, y, 34); },                 // 쓰다듬듯 지나가도 잠든다
  release(x, y, tapped) { if (tapped) this.tuck(x, y, 66); },
};
