// 영어. 앱의 말은 모두 한국어로 적고, 영어는 여기에서 한국어 말을 찾아 바꾼다. 한국어 말을 고치면 여기도 고친다.
let lang = 'ko';
try { lang = localStorage.getItem('space-play-lang') === 'en' ? 'en' : 'ko'; } catch {}
export let ENGLISH = lang === 'en';     // setLanguage로 바꾸면 가져다 쓰는 곳에서도 바로 바뀐다
export const EN = {
  // 이름
  '태양계': 'Solar System', '태양': 'Sun', '수성': 'Mercury', '금성': 'Venus', '지구': 'Earth', '화성': 'Mars', '목성': 'Jupiter', '토성': 'Saturn', '천왕성': 'Uranus', '해왕성': 'Neptune',
  '별자리': 'Star Signs', '성운': 'Nebulas', '밤하늘 언덕': 'Night Sky Hill', '생일 별자리': 'Birthday Stars', '성운 정원': 'Nebula Garden', '북두칠성': 'Big Dipper', '은하수': 'Milky Way', '달': 'Moon', '혜성': 'Comet',
  '양자리': 'Aries', '황소자리': 'Taurus', '쌍둥이자리': 'Gemini', '게자리': 'Cancer', '사자자리': 'Leo', '처녀자리': 'Virgo', '천칭자리': 'Libra', '전갈자리': 'Scorpio', '궁수자리': 'Sagittarius', '염소자리': 'Capricorn', '물병자리': 'Aquarius', '물고기자리': 'Pisces',
  '말머리 성운': 'Horsehead Nebula', '장미 성운': 'Rosette Nebula', '하트 성운': 'Heart Nebula', '나비 성운': 'Butterfly Nebula', '고양이눈 성운': "Cat's Eye Nebula", '고리 성운': 'Ring Nebula', '해파리 성운': 'Jellyfish Nebula', '올빼미 성운': 'Owl Nebula',
  '놀이': 'Play', '누구일까': 'Who Is It?', '크기 놀이': 'Big or Small', '폴짝 놀이': 'Hop Hop', '별 그리기': 'Draw Stars', '로켓': 'Rocket', '잘 자': 'Good Night',
  // 화면 글자
  '잘 자, 행성들아': 'Good night, planets', '쿨쿨': 'Zzz', '이제 잘 시간이야': "It's bedtime", '달님을 콕 눌러 줘.': 'Tap the moon.', '어른은 꾹': 'Grown-ups: hold',
  // 태양계
  '우주 어디로 놀러 갈까?': 'Where shall we go in space?', '행성들은 태양 둘레를 빙글빙글 돌아.': 'The planets go round and round the Sun.', '이글이글! 태양은 아주아주 뜨거워.': 'Sizzle! The Sun is very, very hot.',
  '수성은 제일 작고, 태양이랑 제일 가까워.': 'Mercury is the smallest, and the closest to the Sun.', '콩! 돌이 부딪쳐서 동그란 구덩이가 생겼어.': 'Bonk! A rock hit it and made a round crater.', '수성은 느릿느릿 천천히 돌아.': 'Mercury spins very, very slowly.',
  '금성은 노란 구름 이불을 덮었어.': 'Venus is tucked under a yellow blanket of clouds.', '구름을 걷었더니 뜨거운 땅이 나왔다!': 'Under the clouds, the ground is super hot!', '금성은 거꾸로, 제일 느리게 돌아.': 'Venus spins backward, and the slowest of all.',
  '여기는 지구. 빨간 점이 우리 집이야!': 'This is Earth. The red dot is our home!', '밤이 되면 반짝반짝 불이 켜져.': 'At night, all the lights twinkle on.', '지구가 한 바퀴 돌면 하루가 지나.': 'When Earth spins around once, one day goes by.',
  '빨간 먼지가 풀풀! 후~ 치워 볼까?': "So much red dust! Let's blow it away!", '커다란 화산이랑 탐사차를 찾았다!': 'We found a giant volcano and a rover!', '화성의 하루는 지구랑 거의 비슷해.': 'A day on Mars is almost like a day on Earth.',
  '목성은 행성 중에 제일 커.': 'Jupiter is the biggest planet of all.', '빨간 점은 빙글빙글 도는 커다란 폭풍이야.': 'The red spot is a giant, swirling storm.', '목성은 제일 빨리 도는 행성이야!': 'Jupiter spins the fastest of all!',
  '토성은 커다란 고리를 둘렀어.': 'Saturn has great big rings.', '고리는 얼음이랑 돌 조각이 모인 거야!': 'The rings are made of ice and rocks!', '토성도 빙글빙글 아주 빨리 돌아.': 'Saturn spins round and round, very fast.',
  '천왕성은 옆으로 누워서 돌아.': 'Uranus spins lying on its side.', '데굴데굴! 누워서 구르는 공 같지?': 'Roly-poly! It looks like a rolling ball.', '위아래로 굴려 봐! 누워서 도는 행성이야.': 'Roll it up and down! It spins on its side.',
  '해왕성은 태양에서 제일 먼 행성이야.': 'Neptune is the farthest planet from the Sun.', '쌩쌩! 아주 센 바람이 불어.': 'Whoosh! The wind is super strong.', '해왕성은 지구보다 빨리 돌아.': 'Neptune spins faster than Earth.',
  // 밤하늘 언덕
  '밤하늘에 뭐가 보일까?': 'What can you see in the night sky?', '몇 월에 태어났어? 내 별자리를 찾아봐!': 'What month were you born? Find your star sign!', '성운은 우주에 떠 있는 구름이야. 어떤 구름이 제일 좋아?': 'A nebula is a cloud in space. Which one do you like best?',
  '동글동글 보름달이야.': "It's a big, round full moon.", '반만 보이네? 반달이야!': "Only half? It's a half moon!", '손톱처럼 얇은 초승달이야.': "It's a thin little crescent moon.",
  '별을 콕콕 눌러 이어 볼까?': 'Tap, tap! Can you connect the stars?', '반짝! 다음 별은 어디 있지?': 'Twinkle! Where is the next star?', '국자 모양이 나왔다! 북두칠성이야.': "It's a big spoon! It's the Big Dipper.",
  '은하수는 별이 아주 많이 모인 별 강이야.': 'The Milky Way is a river of so many stars.', '멀리서 보면 빙글빙글 바람개비 모양!': 'From far away, it looks like a pinwheel!', '혜성은 우주를 여행하는 얼음덩어리야.': 'A comet is a ball of ice that travels through space.', '태양 가까이 가면 꼬리가 길어져!': 'Near the Sun, its tail grows long!',
  // 별자리
  '콕콕! 별을 이어 보자.': "Tap, tap! Let's connect the stars.",
  '매애~ 양자리다! 뿔이 동글동글해.': "Baa! It's Aries the ram, with curly horns.", '깡충! 구름처럼 폭신한 양이야.': 'Boing! He is fluffy like a cloud.', '음메~ 황소자리다! 뿔이 아주 길어.': "Moo! It's Taurus the bull, with long horns.", '흥흥! 황소가 콧김을 뿜어.': 'Snort, snort! goes the bull.',
  '안녕! 사이좋은 쌍둥이자리야.': "Hello! It's Gemini, the happy twins.", '슈웅~ 둘이 같이 하늘을 날아.': 'Zoom! They fly through the sky together.', '싹둑싹둑! 집게가 큰 게자리야.': "Snip, snap! It's Cancer the crab, with big claws.", '게는 옆으로 옆으로 걸어가.': 'The crab walks side to side.',
  '어흥! 갈기가 멋진 사자자리야.': "Roar! It's Leo the lion, with a fluffy mane.", '어흥! 더 크게 어흥!': 'Roar! Even louder, roar!', '날개 달린 처녀자리야. 손에 이삭을 들었어.': "It's Virgo, with wings. She is holding some wheat.", '팔랑팔랑, 날개로 날아올라.': 'Flap, flap! Up she flies.',
  '어느 쪽이 무거울까? 천칭자리야.': "Which side is heavier? It's Libra, the scales.", '기우뚱! 한쪽이 내려갔어.': 'Wobble! One side went down.', '꼬리가 꼬부랑! 전갈자리야.': "What a curly tail! It's Scorpio the scorpion.", '살랑살랑, 꼬리를 흔들어.': 'Swish, swish! It wags its tail.',
  '활을 든 궁수자리야. 다리는 말이야!': "It's Sagittarius the archer, with horse legs!", '다그닥다그닥! 앞으로 달려가.': 'Clip-clop, clip-clop! Off he goes.', '앞은 염소, 뒤는 물고기! 염소자리야.': "Half goat, half fish! It's Capricorn.", '첨벙첨벙! 꼬리로 헤엄쳐.': 'Splish, splash! It swims with its tail.',
  '물을 쪼르르 따르는 물병자리야.': "It's Aquarius, pouring the water.", '쪼르르르! 물이 강이 됐어.': 'Splash! The water became a river.', '물고기 두 마리가 끈으로 이어졌어.': "It's Pisces, two fish tied with a string.", '뻐끔뻐끔! 같이 헤엄쳐.': 'Blub, blub! They swim together.',
  // 성운
  '까만 구름이 누구를 닮았을까?': 'Who does this dark cloud look like?', '히힝! 말 머리를 닮은 말머리 성운이야.': "Neigh! It's the Horsehead Nebula.", '까만 건 먼지 구름이야. 아기 별이 자라는 곳이래.': 'The dark part is dust. Baby stars grow there.',
  '분홍 구름이 활짝 피었네!': 'A pink cloud is blooming!', '꽃이다! 장미를 닮은 장미 성운이야.': "A flower! It's the Rosette Nebula, like a rose.", '가운데에서 어린 별들이 반짝반짝 빛나.': 'Young stars are twinkling in the middle.',
  '콩닥콩닥, 무슨 모양일까?': 'Thump, thump! What shape is it?', '사랑해! 하트 모양 하트 성운이야.': "I love you! It's the Heart Nebula.", '여기서도 새 별들이 태어나.': 'New stars are born here, too.',
  '커다란 날개가 두 개 보이지?': 'Can you see two big wings?', '팔랑팔랑! 나비를 닮은 나비 성운이야.': "Flutter, flutter! It's the Butterfly Nebula.", '나이 많은 별이 후~ 내뿜은 뜨거운 구름이래.': 'An old star puffed out these hot clouds.',
  '반짝! 이건 누구 눈일까?': 'Twinkle! Whose eye is this?', '야옹! 고양이눈 성운이야.': "Meow! It's the Cat's Eye Nebula.", '나이 많은 별이 동그라미를 겹겹이 만들었어.': 'An old star made all these circles.',
  '무지개색 동그라미네!': 'A rainbow circle!', '반짝반짝! 반지를 닮은 고리 성운이야.': "Sparkle! It's the Ring Nebula.", '동그라미 한가운데에 작은 별이 숨어 있어.': 'A tiny star is hiding in the middle.',
  '둥실둥실 떠 있는 이건 뭘까?': 'What is this, floating along?', '해파리다! 해파리 성운이야.': "A jellyfish! It's the Jellyfish Nebula.", '커다란 별이 펑! 터지고 남은 구름이래.': 'A giant star went boom and left this cloud.',
  '까맣고 동그란 눈이 두 개!': 'Two round, dark eyes!', '올빼미다! 올빼미 성운이야.': "Hoot, hoot! It's the Owl Nebula.", '나이 많은 별이 남긴 동그란 구름이래.': 'An old star left this round cloud.',
  // 놀이
  '무슨 놀이 할까?': 'What shall we play?', '이 무늬는 누구일까?': 'Who is this?',
  '찾았다! 울퉁불퉁 수성이야.': "You found it! It's bumpy Mercury.", '찾았다! 노란 구름 금성이야.': "You found it! It's cloudy yellow Venus.", '찾았다! 파란 바다 지구야.': "You found it! It's Earth, with blue seas.", '찾았다! 빨간 화성이야.': "You found it! It's red Mars.",
  '찾았다! 줄무늬 목성이야.': "You found it! It's stripy Jupiter.", '찾았다! 고리를 두른 토성이야.': "You found it! It's Saturn, with its rings.", '찾았다! 하늘색 천왕성이야.': "You found it! It's light blue Uranus.", '찾았다! 파란 해왕성이야.': "You found it! It's blue Neptune.",
  '누가 어디에 쏙 들어갈까?': 'Which one goes where?', '우와, 모두 쏙 들어갔다!': 'Wow, they all fit!', '쏙! 딱 맞는다.': 'Pop! A perfect fit.', '너무 커서 안 들어가네.': 'Too big! It does not fit.', '헐렁헐렁! 자리가 너무 크네.': 'Too small! This spot is too big.',
  '콕 누르면 폴짝! 누가 제일 높이 뛸까?': 'Tap to jump! Who jumps the highest?', '달에서는 둥실둥실, 아주 높이 올라가!': 'On the Moon, you float up so high!', '지구에서는 폴짝!': 'On Earth, hop!', '목성에서는 몸이 무거워서 콩!': 'On Jupiter, you feel so heavy. Thud!',
  '손가락으로 쓱쓱, 별을 그려 볼까?': "Let's draw stars with your finger!", '우와, 나만의 별자리다!': 'Wow, your very own stars!', '후~ 별들이 날아갔어. 또 그려 볼까?': 'Whoosh! The stars flew away. Draw again?',
  // 우주고양이
  '야옹! 나는 우주고양이야.': "Meow! I'm Space Cat.", '반짝반짝 별이 나왔다!': 'Twinkly stars came out!', '하트가 퐁퐁! 사랑해.': 'Lots of hearts! I love you.', '꽃이 활짝 피었네!': 'Look, flowers are blooming!', '물고기다! 냠냠, 맛있겠다.': 'Fish! Yum, yum, yum!', '비눗방울이 둥둥!': 'Floaty, floaty bubbles!',
  // 천문대
  '천문대': 'Observatory', '망원경': 'Telescope', '일식': 'Eclipse', '별의 일생': "A Star's Life", '블랙홀': 'Black Hole', '우주인': 'Astronaut',
  '천문대에 왔어! 뭐부터 볼까?': "Welcome to the observatory! What shall we see?",
  '망원경을 움직여서 반짝이는 걸 찾아봐!': 'Move the telescope and find the twinkly things!', '토성이다! 고리까지 보이네.': "It's Saturn! You can even see the rings.", '목성이다! 옆에 작은 달이 네 개나 있어.': "It's Jupiter! It has four little moons beside it.", '달이다! 동글동글 구덩이가 보여.': "It's the Moon! Look at all the round craters.", '별이 두 개였어! 노란 별이랑 파란 별.': "It's two stars! A yellow one and a blue one.", '은하다! 별이 아주아주 많이 모여 있어.': "It's a galaxy! So many stars, all together.", '다 찾았다! 망원경은 먼 것도 크게 보여 줘.': 'You found them all! A telescope makes faraway things look big.',
  '태양은 너무 밝아서 눈으로 바로 보면 안 돼!': 'The Sun is too bright. Never look right at it!', '특별한 안경으로 보니까 까만 점이 있네. 흑점이야!': 'With a special Sun filter, we can see dark spots. Sunspots!', '화르르! 불꽃이 고리처럼 솟아올랐어.': 'Whoosh! A big loop of fire jumped up.',
  '달을 끌어서 태양을 가려 볼까?': 'Can you pull the Moon over the Sun?', '낮인데 깜깜해졌다! 달이 태양을 가린 일식이야.': "It's dark in the daytime! The Moon is covering the Sun. It's an eclipse!", '다시 환해졌네! 달이 지나갔어.': "It's bright again! The Moon moved away.",
  '우주 구름을 쓱쓱 모아서 별을 만들어 볼까?': "Let's gather the space cloud and make a star!", '반짝! 아기 별이 태어났어.': 'Twinkle! A baby star is born.', '무럭무럭 자라서 크고 파란 별이 됐네!': 'It grew and grew into a big blue star!', '나이가 들면 빨갛고 아주아주 커져.': 'When it gets old, it turns red and very, very big.', '펑! 별이 터졌어. 초신성이야!': "Boom! The star burst. It's a supernova!", '별 가루가 다시 구름이 됐네. 또 별이 태어날 거야!': 'The stardust is a cloud again. New stars will be born!',
  '깜깜한 블랙홀이야. 별을 가까이 가져가 볼까?': "It's a dark black hole. Can you bring a star close?", '쏘옥! 블랙홀이 꿀꺽 삼켰어.': 'Slurp! The black hole gulped it down.', '한번 들어가면 빛도 못 나와. 그래서 까매!': "Even light can't get out. That's why it's black!", '블랙홀은 아주아주 멀리 있어. 우리는 안전해!': 'Black holes are very, very far away. We are safe!',
  '우주에서는 몸이 둥둥 떠! 우주인을 밀어 볼까?': 'In space, you float! Can you push the astronaut?', '빙글빙글! 우주에는 위도 아래도 없어.': 'Round and round! There is no up or down in space.', '물도 흐르지 않고 동글동글 떠다녀!': 'Even water floats around in a round ball!', '이것도 둥둥! 꼭 잡지 않으면 떠내려가.': 'This floats, too! Hold on, or it drifts away.',
  // 잘 자
  '행성을 톡톡, 재워 줄까?': "Tap, tap! Let's put the planets to bed.", '쿨쿨, 모두 잠들었어. 내일 또 만나자.': 'Shh, they are all asleep. See you tomorrow.', '이제 잘 시간이야. 달님을 콕 눌러 줘.': "It's bedtime now. Tap the moon.",
  // 로켓, 외계인, 별똥별
  '셋!': 'Three!', '둘!': 'Two!', '하나!': 'One!', '발사!': 'Blast off!', '별을 모으며 슝슝 날아가자!': "Let's fly and catch the stars!", '로켓을 타고 어디로 갈까?': 'Where shall we fly the rocket?',
  '까꿍! 나를 찾았네!': 'Peekaboo! You found me!', '히히, 들켰다! 또 숨어야지.': "Hee hee, you got me! I'll hide again.", '찾았다! 다른 행성에서 또 만나자.': 'You found me! See you on another planet.', '별똥별을 잡았다! 반짝반짝!': 'You caught a shooting star! Twinkle, twinkle!',
};
for (const [ko, last] of [['태양', '아'], ['수성', '아'], ['금성', '아'], ['지구', '야'], ['화성', '아'], ['목성', '아'], ['토성', '아'], ['천왕성', '아'], ['해왕성', '아']]) {
  EN[`잘 자, ${ko}${last}.`] = `Good night, ${EN[ko]}.`;
  if (ko !== '태양') EN[`얘는 ${ko}! 무늬가 다르지?`] = `This is ${EN[ko]}! It looks different.`;
}
const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 한국어를 영어로. 날짜와 달도 바꾼다 */
export function toEnglish(text) {
  if (Object.hasOwn(EN, text)) return EN[text];
  if (/^\d+월 \d+일/.test(text)) return text.replace(/(\d+)월 (\d+)일/g, (_, m, d) => `${MONTHS[m]} ${d}`).replace('~', '–');
  const m = /^(\d+)·(\d+)월$/.exec(text);
  if (m) return `${MONTHS[m[1]]}·${MONTHS[m[2]]}`;
  throw new Error('영어가 없는 말: ' + text);
}
/** 지금 고른 언어의 말 */
export const t = (text) => { if (!ENGLISH) return text; try { return toEnglish(text); } catch (e) { console.error(e); return text; } };
/** 이름을 영어로 부르는 말 */
export const callName = (name) => toEnglish(name) + '!';
/** 글자 그림의 주소 */
export const wordArt = (name, english = ENGLISH) => `media/${english ? 'en/' : ''}${name}.png`;
const written = [];
/** 그림 v에 글자를 넣는다. 언어를 바꾸면 글자도 따라 바뀐다 */
export function write(v, name) { v.src = wordArt(name); written.push([v, name]); return v; }
/** 언어를 바꾸고 이 기기에 기억한다 */
export function setLanguage(k) {
  ENGLISH = k === 'en';
  try { localStorage.setItem('space-play-lang', k); } catch {}
  for (const [v, name] of written) v.src = wordArt(name);
}
