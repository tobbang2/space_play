// 동그랗게 늘어놓고 고르는 화면. 생일 별자리가 쓰고, 성운 정원도 같이 쓴다. place.ring: 동그라미 크기와 이름표 높이, spots: 자리를 직접 정할 때, title: 제목 자리
// 그림은 media/medal-*.png, 이름표는 media/label-*.png, 가운데 제목은 media/name-*.png
import { write } from './english.js';
export function buildRing(root, place, items, pick) {
  const { size: D, label: L, spots, title: head } = place.ring, X = 683, Y = 425, RX = 555, RY = 383 - D / 2, picture = (src) => Object.assign(new Image(), { src: `media/${src}.png`, alt: '', draggable: false });
  const words = (src) => write(Object.assign(new Image(), { alt: '', draggable: false }), src), title = words('name-' + place.id);
  root.append(title);
  // 타원 위에서 사이가 똑같도록 길이를 재어 나눈다
  const at = (u) => [X + RX * Math.sin(u), Y - RY * Math.cos(u)], N = 720, path = [0];
  for (let i = 1; i <= N; i++) { const [a, b] = at((i - 1) / N * 2 * Math.PI), [c, d] = at(i / N * 2 * Math.PI); path.push(path[i - 1] + Math.hypot(c - a, d - b)); }
  const views = items.map((item, i) => {
    const goal = (i + 0.5) / items.length * path[N], [x, y] = spots?.[i] ?? at(path.findIndex((l) => l >= goal) / N * 2 * Math.PI);
    const view = document.createElement('button'), label = words('label-' + item.id);
    view.className = 'round'; view.dataset.id = item.id;
    view.setAttribute('aria-label', [item.name, item.dates].filter(Boolean).join(' '));
    view.append(spots ? Object.assign(document.createElement('canvas'), { width: 560, height: 560 }) : picture('medal-' + item.id));   // 놀이 그림은 행성을 다 받은 뒤 app.js가 그린다
    view.addEventListener('click', () => pick(item));
    root.append(view, label);
    return { view, label, x, y };
  });
  return (s, left, height) => {
    const top = height / 2 - 512 * s, px = (n) => n * s + 'px';
    Object.assign(title.style, { left: left + (head?.[0] ?? X) * s + 'px', top: top + (head?.[1] ?? Y + 20) * s + 'px', height: px(253 * 0.72), translate: '-50% -50%' });
    for (const { view, label, x, y } of views) {
      Object.assign(view.style, { left: left + (x - D / 2) * s + 'px', top: top + (y - D / 2) * s + 'px', width: px(D), height: px(D) });
      Object.assign(label.style, { left: left + x * s + 'px', top: top + (y + D / 2 - 4) * s + 'px', height: px(L), translate: '-50% 0' });
    }
  };
}
