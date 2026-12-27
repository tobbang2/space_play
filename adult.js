// 어른 방: 놀이 시간과 소리. 이 기기에만 저장한다. 어른이 읽는 화면이라 글자는 기기의 글꼴을 쓴다.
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
export function buildAdult(root, { changed, close, sleep }) {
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
  const back = make('button', 'chip main', '놀이로 돌아가기'), bed = make('button', 'chip', '잘 자 화면 보기');
  back.addEventListener('click', close); bed.addEventListener('click', sleep);
  ways.append(back, bed);
  root.append(make('h1', '', '어른 방'), make('h2', '', '놀이 시간'), when, times, make('p', 'note', '하던 놀이는 끊지 않아요. 태양계나 밤하늘 언덕처럼 고르는 화면으로 돌아오면 잘 시간을 알려 줘요.'), make('h2', '', '소리'), sounds, ways);
  function refresh() {
    const u = settings.until, going = u > Date.now(), min = going ? +get('min', 0) : 0, d = new Date(u), h = d.getHours();
    for (const [m, v] of chips) v.setAttribute('aria-pressed', m === min);
    for (const [k, v] of switches) v.setAttribute('aria-checked', settings.sound(k));
    when.textContent = going ? `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${d.getMinutes()}분에 끝나요` : u ? '놀이 시간이 끝났어요. 더 놀려면 시간을 다시 골라 주세요.' : '시간을 고르면 끝날 때 달님이 떠요';
  }
  return refresh;
}
