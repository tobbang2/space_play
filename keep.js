// 엄마 아빠가 녹음한 "잘 자". 이 기기 안(IndexedDB)에만 두고 어디에도 보내지 않는다.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('space-play', 1); r.onupgradeneeded = () => r.result.createObjectStore('voice'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function run(mode, act) {
  const db = await open();
  try { return await new Promise((ok, no) => { const t = db.transaction('voice', mode), r = act(t.objectStore('voice')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); }
}
/** 녹음한 소리(ArrayBuffer). 없으면 undefined */
export const loadNight = () => run('readonly', (s) => s.get('night'));
export const saveNight = (data) => run('readwrite', (s) => s.put(data, 'night'));
export const dropNight = () => run('readwrite', (s) => s.delete('night'));

/** 녹음을 시작한다. stop()을 부르면 done이 소리(ArrayBuffer)로 끝난다. */
export async function record() {
  const session = navigator.audioSession, was = session?.type;
  const restore = () => { try { if (session) session.type = was; } catch {} };
  try { if (session) session.type = 'play-and-record'; } catch {}
  let mic;
  try { mic = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { restore(); throw e; }
  const end = () => { mic.getTracks().forEach((t) => t.stop()); restore(); };
  try {
    const r = new MediaRecorder(mic), parts = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const done = new Promise((ok, no) => { r.onstop = () => { end(); new Blob(parts, { type: r.mimeType }).arrayBuffer().then(ok, no); }; r.onerror = (e) => { end(); no(e.error ?? e); }; });
    r.start();
    return { done, stop: () => { if (r.state !== 'inactive') r.stop(); } };
  } catch (e) { end(); throw e; }
}
