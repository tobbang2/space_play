// 어른 방: 놀이 시간과 소리. 이 기기에만 저장한다. 어른이 읽는 화면이라 글자는 기기의 글꼴을 쓴다.
import { loadNight, saveNight, dropNight, record } from './keep.js';
import { ENGLISH } from './english.js';
const KEY = 'space-play-', KEEP = 6 * 3600e3;          // 잘 시간 알림은 여섯 시간이 지나면 저절로 풀린다(다음 날 아침)
const get = (k, d) => { try { return localStorage.getItem(KEY + k) ?? d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(KEY + k, String(v)); } catch {} };
export const settings = {
  sound: (k) => get(k, '1') === '1',
  get until() { const u = +get('until', 0); return u && Date.now() < u + KEEP ? u : 0; },
  get late() { const u = this.until; return u > 0 && Date.now() >= u; },
  clear() { set('until', 0); },
};
const make = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });

/** changed(이름, 켜짐): 소리를 켜고 끌 때, close(): 돌아가기, sleep(): 잘 자 화면 보기. 열 때 부르는 함수를 돌려준다. */
export function buildAdult(root, { changed, close, sleep, quiet, listen }) {
  const when = make('p', 'when'), times = make('div', 'row'), sounds = make('div', 'row'), ways = make('div', 'row ways');
  const chips = [0, 10, 15, 20, 30].map((m) => {
    const v = make('button', 'chip', m ? m + '분' : '안 정하기');
    v.addEventListener('click', () => { set('min', m); set('until', m ? Date.now() + m * 60000 : 0); refresh(); });
    times.append(v);
    return [m, v];
  });
  const switches = [['voice', '말', '읽어 주는 목소리'], ['fx', '효과음', '콕 누를 때 나는 소리'], ['music', '배경음', '말할 때는 작아져요']].map(([k, name, about]) => {
    const v = make('button', 'switch'), words = make('span', 'words');
    words.append(make('b', '', name), make('small', '', about));
    v.append(words, make('i', 'knob'));
    v.setAttribute('role', 'switch'); v.setAttribute('aria-label', name);
    v.addEventListener('click', () => { const on = !settings.sound(k); set(k, on ? 1 : 0); changed(k, on); refresh(); });
    sounds.append(v);
    return [k, v];
  });
  const tongues = make('div', 'row');
  for (const [k, name] of [['ko', '한국어'], ['en', 'English']]) {
    const v = make('button', 'chip', name);
    v.setAttribute('aria-pressed', (k === 'en') === ENGLISH);
    v.addEventListener('click', () => { if ((k === 'en') === ENGLISH) return; set('lang', k); location.reload(); });
    tongues.append(v);
  }
  // 엄마 아빠 목소리: 최대 15초
  const about = make('p'), voice = make('div', 'row'), rec = make('button', 'chip'), hear = make('button', 'chip', '들어 보기'), drop = make('button', 'chip', '지우기');
  let tape = null, waiting = false, has = false, sure = 0;
  const NOTE = '행성을 모두 재우면 마지막에 들려줘요. 이 아이패드 안에만 저장돼요.';
  voice.append(rec, hear, drop);
  const paint = (text) => {
    rec.textContent = tape ? '녹음 끝내기' : waiting ? '기다리는 중' : has ? '다시 녹음하기' : '녹음하기';
    rec.classList.toggle('rec', !!tape); rec.disabled = waiting; hear.hidden = drop.hidden = !has || !!tape || waiting;
    drop.textContent = sure ? '정말 지우기' : '지우기';
    if (text) about.textContent = text;
  };
  const look = async (text) => { try { has = !!(await loadNight()); } catch { has = false; } paint(text ?? (has ? '녹음해 두었어요. ' : '') + NOTE); };
  const calmDown = () => { clearTimeout(sure); sure = 0; };
  rec.addEventListener('click', async () => {
    if (tape) { tape.stop(); return; }
    if (waiting) return;
    calmDown(); waiting = true; quiet(); paint('마이크를 켜고 있어요.');
    let limit = 0, text;
    try {
      const t = await record();
      waiting = false;
      if (root.hidden || document.hidden) t.stop(); else { tape = t; paint('녹음하고 있어요. “잘 자, 사랑해” 하고 말해 주세요. 15초까지 돼요.'); limit = setTimeout(t.stop, 15000); }
      const data = await t.done, keep = !!tape;
      tape = null;
      if (keep) { await listen(data); await saveNight(data); navigator.storage?.persist?.().catch(() => {}); text = '녹음했어요. ' + NOTE; }   // 틀 수 있는 소리만 저장한다
    } catch (e) {
      console.error(e);
      text = e?.name === 'NotAllowedError' ? '마이크를 쓸 수 없어요. 사파리 설정에서 이 사이트의 마이크를 허용해 주세요.' : '녹음하지 못했어요. 다시 해 주세요.';
    }
    clearTimeout(limit); tape = null; waiting = false;
    look(text);
  });
  hear.addEventListener('click', async () => { try { await listen(await loadNight()); } catch (e) { console.error(e); paint('소리를 틀지 못했어요. 다시 녹음해 주세요.'); } });
  drop.addEventListener('click', async () => {
    if (!sure) { sure = setTimeout(() => { sure = 0; paint(); }, 4000); paint(); return; }
    calmDown();
    try { await dropNight(); look(); } catch (e) { console.error(e); paint('지우지 못했어요. 다시 해 주세요.'); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) tape?.stop(); });
  const back = make('button', 'chip main', '놀이로 돌아가기'), bed = make('button', 'chip', '잘 자 화면 보기');
  back.addEventListener('click', () => { tape?.stop(); close(); }); bed.addEventListener('click', () => { tape?.stop(); sleep(); });
  ways.append(back, bed);
  root.append(make('h1', '', '어른 방'), make('h2', '', '놀이 시간'), when, times, make('p', 'note', '하던 놀이는 끊지 않아요. 태양계나 밤하늘 언덕처럼 고르는 화면으로 돌아오면 잘 시간을 알려 줘요.'), make('h2', '', '소리'), sounds, make('h2', '', '언어'), make('p', '', '한국어에서도 행성과 별자리 이름은 영어로 한 번 더 들려줘요. 바꾸면 처음 화면부터 다시 시작해요.'), tongues, make('h2', '', '엄마 아빠 목소리로 “잘 자”'), about, voice, ways);
  function refresh() {
    const u = settings.until, going = u > Date.now(), min = going ? +get('min', 0) : 0, d = new Date(u), h = d.getHours();
    for (const [m, v] of chips) v.setAttribute('aria-pressed', m === min);
    for (const [k, v] of switches) v.setAttribute('aria-checked', settings.sound(k));
    when.textContent = going ? `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${d.getMinutes()}분에 끝나요` : u ? '놀이 시간이 끝났어요. 더 놀려면 시간을 다시 골라 주세요.' : '시간을 고르면 끝날 때 달님이 떠요';
  }
  return () => { refresh(); calmDown(); look(); };
}
