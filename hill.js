// 밤하늘 언덕: 지구에서 올려다본 하늘. 별자리와 성운 같은 먼 것들이 모이는 곳이다.
// spots: [id, 이름, 가운데 x, 가운데 y, 그림 너비, 그림 높이, 이름표 y]. 자리는 시안(1366×1024) 기준.
import { wordArt } from './english.js';
export const HILL = {
  id: 'hill', name: '밤하늘 언덕', bg: '#1A1F5E', dots: '#B9C4FF',
  lines: ['밤하늘에 뭐가 보일까?'],
  spots: [
    ['dipper', '북두칠성', 330, 250, 400, 240, 365],
    ['zodiac', '생일 별자리', 290, 565, 210, 210, 672],
    ['milkyway', '은하수', 790, 440, 300, 300, 480],
    ['moon', '달', 1130, 200, 230, 230, 312],
    ['nebula', '성운 정원', 1130, 560, 360, 274, 665],
  ],
};

/** 언덕을 만들고, 화면 크기에 맞추는 함수를 돌려준다. */
export function buildHill(root, pick) {
  const picture = (src) => Object.assign(new Image(), { src: 'media/' + src, alt: '', draggable: false });
  const river = picture('hill-milkyway.png'), ground = picture('hill-ground.svg');
  river.className = 'river';
  root.append(river, ground);
  const views = HILL.spots.map(([id, name, x, y, w, h, below]) => {
    const view = document.createElement('button'), label = Object.assign(new Image(), { src: wordArt('name-' + id), alt: '', draggable: false }), art = id === 'milkyway' ? river : picture(`hill-${id}.${id === 'nebula' ? 'png' : 'svg'}`);
    view.setAttribute('aria-label', name + ' 보러 가기');
    if (art !== river) view.append(art);
    root.append(view, label);
    view.addEventListener('click', () => pick(id, name, art));
    return { view, label, x, y, w, h, below };
  });
  return (s, left, height) => {
    const top = height / 2 - 512 * s;
    const put = (v, x, y, w, h) => Object.assign(v.style, { left: left + x * s + 'px', top: top + y * s + 'px', width: w * s + 'px', height: h * s + 'px' });
    put(river, 330, -160, 900, 1300);
    put(ground, -700, 700, 2766, 1200);
    for (const { view, label, x, y, w, h, below } of views) {
      put(view, x - w / 2, y - h / 2, w, h);
      Object.assign(label.style, { left: left + x * s + 'px', top: top + below * s + 'px', height: 82 * s + 'px' });
    }
  };
}
