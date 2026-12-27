// 소리 규칙: 효과음이 먼저, 말은 0.35초 뒤. 새 말은 앞의 말을 끊고, 말하는 동안 배경음은 작아진다.
const LOUD = 0.5, SOFT = 0.12;
const speech = window.speechSynthesis;

export class Sound {
  clips = {};
  talking = null;

  constructor() {
    // 소리 파일은 미리 받아 두고, 풀기는 첫 손길 뒤에 한다
    this.files = ['tok', 'pop', 'ice', 'hit', 'whoosh', 'twinkle', 'blow', 'roll', 'music'].map((n) => [n, fetch(`media/${n}.wav`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(() => null)]);
  }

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
      if (name === 'music') { const s = this.source(name, this.music); s.loop = true; s.start(); }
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
    if (!this.playing) { this.playing = true; this.fade(this.talking ? SOFT : LOUD, 0.6); }
    clearTimeout(this.idle); clearTimeout(this.sleep);
    this.idle = setTimeout(() => {
      this.playing = false;
      this.fade(0, 1.5);
      this.sleep = setTimeout(() => this.ctx.suspend(), 1700);
    }, 45000);
  }

  effect(name) { if (this.clips[name]) this.source(name, this.ctx.destination).start(); }

  say(text) {
    this.hush();
    if (!speech || !this.ctx) return;
    this.pending = setTimeout(() => {
      const u = this.talking = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      const v = speech.getVoices().find((v) => v.lang.replace('_', '-') === 'ko-KR' && v.localService);
      if (v) u.voice = v;
      u.rate = 0.85; u.pitch = 1.15;
      u.onend = u.onerror = () => this.ended(u);
      this.guard = setTimeout(() => this.ended(u), 9000);   // 끝났다는 신호가 안 올 때도 있다
      if (this.playing) this.fade(SOFT, 0.2);
      speech.speak(u);
    }, 350);
  }

  ended(u) {
    if (u !== this.talking) return;
    this.talking = null;
    clearTimeout(this.guard);
    if (this.playing) this.fade(LOUD, 0.4);
  }

  hush() {
    clearTimeout(this.pending); clearTimeout(this.guard);
    this.talking = null;
    if (speech && (speech.speaking || speech.pending)) speech.cancel();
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
