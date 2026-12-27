// 행성마다 다른 것은 모두 여기에 있다. 자리는 시안(1366×1024) 기준.
// lon: 처음에 앞을 보는 경도, roll: 기운 정도(도), tilt: 위에서 내려다보는 정도(도)
// tap: 톡 눌렀을 때. toggle이면 누를 때마다 바뀌었다 돌아오고, 아니면 누를 때마다 다시 한다.
const P = (id, name, center, radius, bg, fg, dots, lines, more) => ({ id, name, center, radius, bg, fg, dots, lines, lon: 0, roll: 0, tilt: 0, ...more });

export const PLANETS = [
  P('mercury', '수성', [760, 430], 235, '#5B4A5E', '#FFFFFF', '#A893AC',
    ['수성은 제일 작고, 태양이랑 제일 가까워.', '콩! 돌이 부딪쳐서 동그란 구덩이가 생겼어.', '수성은 느릿느릿 천천히 돌아.'],
    { over: 'mercury-crater.png', tap: { sound: 'hit' } }),
  P('venus', '금성', [760, 430], 345, '#7A3B6B', '#FFFFFF', '#C98BB9',
    ['금성은 노란 구름 이불을 덮었어.', '구름을 걷었더니 뜨거운 땅이 나왔다!', '금성은 거꾸로, 제일 느리게 돌아.'],
    { under: 'venus-ground.jpg', mode: 1, tap: { sound: 'whoosh', toggle: true, time: 1100 } }),
  P('earth', '지구', [760, 430], 350, '#2C3F96', '#FFFFFF', '#7F92E8',
    ['여기는 지구. 빨간 점이 우리 집이야!', '밤이 되면 반짝반짝 불이 켜져.', '지구가 한 바퀴 돌면 하루가 지나.'],
    { under: 'earth-night.jpg', over: 'earth-cloud.png', lon: 118, tilt: 20, glow: 0.7, tap: { sound: 'twinkle', toggle: true, time: 900 } }),
  P('mars', '화성', [760, 430], 270, '#FAD3AE', '#5A1F14', '#E09B6C',
    ['빨간 먼지가 풀풀! 후~ 치워 볼까?', '커다란 화산이랑 탐사차를 찾았다!', '화성의 하루는 지구랑 거의 비슷해.'],
    { skin: 'mars-dust.jpg', under: 'mars.jpg', mode: 2, lon: -96, tap: { sound: 'blow', toggle: true, time: 1200, face: true } }),
  P('jupiter', '목성', [790, 425], 425, '#1F5468', '#FFFFFF', '#6FB0C4',
    ['목성은 행성 중에 제일 커.', '빨간 점은 빙글빙글 도는 커다란 폭풍이야.', '목성은 제일 빨리 도는 행성이야!'],
    { lon: -24, spot: [0, -21, 16.6, 9.6], tap: { sound: 'whoosh', time: 2200, face: true } }),
  P('saturn', '토성', [792, 412], 215, '#4B2E7A', '#FFFFFF', '#9E80D9',
    ['토성은 커다란 고리를 둘렀어.', '고리는 얼음이랑 돌 조각이 모인 거야!', '토성도 빙글빙글 아주 빨리 돌아.'],
    { ring: 'saturn-ring.png', rim: [1.265, 2.312], shade: 0.5, roll: 22.4, tilt: 16.17, hint: [18, 134], tap: { sound: 'ice' } }),
  P('uranus', '천왕성', [760, 420], 265, '#1E5A6E', '#FFFFFF', '#74B7C6',
    ['천왕성은 옆으로 누워서 돌아.', '데굴데굴! 누워서 구르는 공 같지?', '위아래로 굴려 봐! 누워서 도는 행성이야.'],
    { ring: 'uranus-ring.png', rim: [1.4, 1.56], shade: 0, roll: -82, tilt: 11.5, hint: [-90, 0], tap: { sound: 'roll', time: 1600 } }),
  P('neptune', '해왕성', [760, 430], 290, '#14205E', '#FFFFFF', '#7288E0',
    ['해왕성은 태양에서 제일 먼 행성이야.', '쌩쌩! 아주 센 바람이 불어.', '해왕성은 지구보다 빨리 돌아.'],
    { over: 'neptune-cloud.png', lon: 4, tap: { sound: 'blow', time: 1800 } }),
];
// 태양은 돌리는 화면이 없고, 우주 지도와 행성 화면의 배경에 나온다.
export const SUN = { id: 'sun', name: '태양', lon: 0, roll: 0, tilt: 0 };

// 우주 지도: 태양 둘레를 도는 여덟 궤도. 비스듬히 내려다봐서 궤도가 납작하다(flat).
// 궤도마다 [궤도 반지름, 공의 반지름, 처음 자리(도), 진짜 공전 기간(년)]. 거리와 크기는 보기 좋게 줄였지만 차례와 빠르기 순서는 진짜와 같다.
export const MAP = {
  id: 'map', name: '태양계',
  bg: '#18235F', dots: '#8FA2EE', center: [683, 478], flat: 0.537, sun: 62,
  lines: ['우주 어디로 놀러 갈까?', '행성들은 태양 둘레를 빙글빙글 돌아.', '이글이글! 태양은 아주아주 뜨거워.'],
  // 위쪽 두 귀퉁이의 큰 그림 단추 [이름, 말, 가운데 x, y, 너비, 높이]. 궤도와 행성이 닿지 않는 자리다
  gates: [['zodiac', '별자리', 162, 128, 300, 234], ['nebula', '성운', 1204, 128, 300, 234]],
  orbits: [[142, 21, 200, 0.24], [204, 31, 318, 0.62], [272, 34, 62, 1], [338, 27, 158, 1.88], [428, 60, 338, 11.9], [502, 38, 214, 29.5], [555, 34, 112, 84], [600, 34, 22, 165]],
  // 혜성의 길쭉한 궤도: 긴 반지름, 찌그러진 정도, 가장 먼 곳의 방향(도), 한 바퀴(초), 처음 자리(0..1, 0.5가 가장 먼 곳)
  comet: { a: 345, e: 0.68, away: 160, time: 80, at: 0.72, size: 17 },
};
