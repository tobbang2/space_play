// 말은 녹음(media/voice)이 있으면 녹음으로, 없으면 기기의 목소리로 한다.
// 소리 규칙: 효과음이 먼저, 말은 0.35초 뒤. 새 말은 앞의 말을 끊고, 말하는 동안 배경음은 작아진다.
const LOUD = 0.14, SOFT = 0.05, BED = 0.09;      // 배경음 크기: 보통, 말하는 동안, 잘 자 화면
const TUNE = [0.5, 56.92938775510204];           // 배경음에서 반복할 곳: 시작, 한 바퀴(초). tools/use_music.mjs가 알려 준다
const SLOW = 0.85;                               // 잘 자 화면에서 배경음이 느려지는 정도
const speech = window.speechSynthesis;

export class Sound {
  clips = {};
  talking = null;
  on = { voice: true, fx: true, music: true };   // 어른 방에서 켜고 끈다
  bed = false;
  /** 지금 알맞은 배경음 크기 */
  get level() { return !this.on.music ? 0 : this.talking ? SOFT : this.bed ? BED : LOUD; }

  constructor() {
    // 소리 파일은 미리 받아 두고, 풀기는 첫 손길 뒤에 한다
    this.files = ['tok', 'pop', 'ice', 'hit', 'whoosh', 'twinkle', 'blow', 'roll', 'star', 'done', 'sleep', 'lull', 'giggle', 'launch', 'hop', 'meow', 'music'].map((n) => [n, fetch(`media/${n}.${n === 'music' ? 'm4a' : 'wav'}`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(() => null)]);
  }

  // 녹음 목록 { 말: 파일 이름 }. tools/make_voice.mjs가 만든다. 말을 고치면 목록에 없는 말이 되어 저절로 기기 목소리로 읽는다
  // 영어 녹음은 media/voice-en에 따로 있다. { 말: 파일 주소 }로 합친다
  voices = Promise.all(['voice', 'voice-en'].map((dir) => fetch(`media/${dir}/list.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((list) => Object.entries(list).map(([text, f]) => [text, `media/${dir}/${f}`])))).then((all) => Object.fromEntries(all.flat()));
  takes = {};
  /** 녹음 하나를 받아 둔다. 없거나 못 받으면 null */
  take(text) {
    return this.takes[text] ??= this.voices.then(async (list) => {
      if (!Object.hasOwn(list, text)) return null;
      const r = await fetch(list[text]);
      if (!r.ok) throw new Error(text);
      return r.arrayBuffer();
    }).catch(() => { delete this.takes[text]; return null; });
  }
  /** 곧 할 말의 녹음을 미리 받는다 */
  ready(lines) { for (const text of lines) this.take(text); }

  /** 반드시 화면을 누른 그 순간에 부른다. 브라우저는 그 전까지 소리를 막는다. */
  unlock() {
    if (this.ctx) return;
    try { navigator.audioSession.type = 'playback'; } catch {}
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.ctx.resume();
    this.music = this.ctx.createGain();
    this.music.gain.value = 0;
    this.music.connect(this.ctx.destination);
    for (const [name, file] of this.files) file.then(async (data) => {
      if (!data) return;
      this.clips[name] = await this.ctx.decodeAudioData(data);
      if (name === 'music') { const s = this.tune = this.source(name, this.music); s.loop = true; s.loopStart = TUNE[0]; s.loopEnd = TUNE[0] + TUNE[1]; s.playbackRate.value = this.bed ? SLOW : 1; s.start(0, TUNE[0]); }
    }).catch(() => {});
    if (speech) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speech.speak(u); }
  }

  source(name, to) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.clips[name];
    s.connect(to);
    return s;
  }

  fade(to, seconds) {
    const g = this.music.gain, t = this.ctx.currentTime, from = g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(from, t);
    g.linearRampToValueAtTime(to, t + seconds);
  }

  /** 손이 닿을 때마다: 배경음을 켜고, 45초 동안 손이 안 닿으면 끈다. */
  touched() {
    if (!this.ctx) return;
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.playing) { this.playing = true; this.fade(this.level, 0.6); }
    clearTimeout(this.idle); clearTimeout(this.sleep);
    this.idle = setTimeout(() => {
      this.playing = false;
      this.fade(0, 1.5);
      this.sleep = setTimeout(() => this.ctx.suspend(), 1700);
    }, 45000);
  }

  /** rate: 1보다 크면 높은 소리 */
  effect(name, rate = 1) { if (!this.clips[name] || !this.on.fx) return; const s = this.source(name, this.ctx.destination); s.playbackRate.value = rate; s.start(); }

  /** 지금 하는 말이 끝나면 이어서 틀 소리. 그 사이 다른 말이 시작되면 버린다 */
  follow(clip, shown) { this.next(() => { shown?.(); this.play(clip); }); }
  next(run) { if (!this.on.voice) return; if (this.asked) this.after = run; else { run(); if (this.playing) this.fade(this.level, 0.2); } }
  /** 지금 하는 말 뒤에 이 말을 잇는다. shown은 말이 시작될 때 부른다 */
  async add(text, shown) {
    const turn = this.round, data = await this.take(text), clip = data && await this.ctx?.decodeAudioData(data.slice(0)).catch(() => null);
    if (turn !== this.round || !this.ctx) return;
    if (clip) this.follow(clip, shown); else this.next(() => { shown?.(); this.read(text); });
  }

  say(text) {
    this.hush();
    if (!this.ctx || !this.on.voice) return;
    const turn = this.asked = {};      // 기다리는 사이에 다른 말이 시작되면 그만둔다
    // 받는 데 너무 오래 걸리면 기다리지 않고 기기 목소리로 읽는다
    const clip = Promise.race([this.take(text), new Promise((ok) => setTimeout(ok, 1500, null))])
      .then((data) => data && this.ctx.decodeAudioData(data.slice(0))).catch(() => null);
    this.pending = setTimeout(async () => {
      const sound = await clip;
      if (this.asked !== turn) return;
      if (sound) this.play(sound); else this.read(text);
      if (!this.talking) this.asked = null;
      if (this.talking && this.playing) this.fade(this.level, 0.2);
    }, 350);
  }

  /** 녹음을 튼다 */
  play(clip) {
    const s = this.talking = this.ctx.createBufferSource();
    s.buffer = clip;
    s.connect(this.ctx.destination);
    s.onended = () => this.ended(s);
    s.start();
  }

  /** 기기의 목소리로 읽는다 */
  read(text) {
    if (!speech) return;
    const u = this.talking = new SpeechSynthesisUtterance(text);
    u.lang = /[가-힣]/.test(text) ? 'ko-KR' : 'en-US';
    const v = speech.getVoices().find((v) => v.lang.replace('_', '-') === u.lang && v.localService);
    if (v) u.voice = v;
    u.rate = 0.85; u.pitch = 1.15;
    u.onend = u.onerror = () => this.ended(u);
    this.guard = setTimeout(() => this.ended(u), 9000);   // 끝났다는 신호가 안 올 때도 있다
    speech.speak(u);
  }

  ended(u) {
    if (u !== this.talking) return;
    this.talking = this.asked = null;
    clearTimeout(this.guard);
    if (this.after) { const run = this.after; this.after = null; run(); }
    if (this.playing) this.fade(this.level, 0.4);
  }

  hush() {
    clearTimeout(this.pending); clearTimeout(this.guard);
    const was = this.talking;
    this.talking = this.asked = this.after = null; this.round = (this.round ?? 0) + 1;
    if (was instanceof AudioBufferSourceNode) was.stop();
    if (speech && (speech.speaking || speech.pending)) speech.cancel();
  }

  /** 잘 자 화면에서는 배경음이 느리고 낮고 작아진다 */
  mood(bed) {
    if (bed === this.bed) return;
    this.bed = bed;
    if (this.tune) { const r = this.tune.playbackRate, t = this.ctx.currentTime; r.cancelScheduledValues(t); r.setValueAtTime(r.value, t); r.linearRampToValueAtTime(bed ? SLOW : 1, t + 1.2); }
    if (this.playing) this.fade(this.level, 1.2);
  }
  turn(kind, on) {
    this.on[kind] = on;
    if (kind === 'voice' && !on) this.hush();
    if (this.playing) this.fade(this.level, 0.3);
  }

  stopAll() {
    this.hush();
    clearTimeout(this.idle); clearTimeout(this.sleep);
    if (!this.ctx) return;
    this.playing = false;
    this.music.gain.cancelScheduledValues(0);
    this.music.gain.value = 0;
    this.ctx.suspend();
  }
}
