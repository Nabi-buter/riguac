// WebAudio 신스로 만든 효과음/배경음 (외부 음원 없음)
let ac = null, master = null, sfxGain = null, musGain = null;
let muted = localStorage.getItem('riguac_mute') === '1';
export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.6; master.connect(ac.destination);
  sfxGain = ac.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
  musGain = ac.createGain(); musGain.gain.value = 0.28; musGain.connect(master);
}
export function toggleMute() { muted = !muted; localStorage.setItem('riguac_mute', muted ? '1' : '0'); if (master) master.gain.value = muted ? 0 : 0.6; return muted; }
export function isMuted() { return muted; }

let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return noiseBuf;
}
function tone({ type = 'square', f0 = 440, f1 = null, dur = 0.1, vol = 0.3, attack = 0.005, out = null, when = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + when; const o = ac.createOscillator(); const g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g); g.connect(out || sfxGain); o.start(t); o.stop(t + dur + 0.02);
}
function burst({ dur = 0.2, vol = 0.4, freq = 1200, q = 1, type = 'lowpass', f1 = null, when = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + when; const s = ac.createBufferSource(); s.buffer = noise();
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(freq, t); fl.Q.value = q;
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(sfxGain); s.start(t); s.stop(t + dur);
}
const last = {};
export function sfx(name) {
  if (!ac || muted) return;
  const now = performance.now(); if (last[name] && now - last[name] < 35) return; last[name] = now;
  switch (name) {
    case 'shoot': tone({ type: 'sine', f0: 520 + Math.random() * 80, f1: 260, dur: 0.09, vol: 0.18 }); break;
    case 'splat': burst({ dur: 0.08, vol: 0.12, freq: 900 }); break;
    case 'hit': tone({ type: 'square', f0: 180, f1: 90, dur: 0.06, vol: 0.12 }); burst({ dur: 0.05, vol: 0.15, freq: 2000 }); break;
    case 'tink': tone({ type: 'triangle', f0: 1400, f1: 1100, dur: 0.06, vol: 0.12 }); break;
    case 'die': burst({ dur: 0.3, vol: 0.35, freq: 700, f1: 120 }); tone({ type: 'sawtooth', f0: 200, f1: 50, dur: 0.25, vol: 0.12 }); break;
    case 'hurt': tone({ type: 'sawtooth', f0: 300, f1: 120, dur: 0.25, vol: 0.25 }); tone({ type: 'square', f0: 220, f1: 80, dur: 0.3, vol: 0.12, when: 0.05 }); break;
    case 'door': tone({ type: 'square', f0: 90, f1: 60, dur: 0.18, vol: 0.18 }); burst({ dur: 0.15, vol: 0.15, freq: 400 }); break;
    case 'doorOpen': tone({ type: 'triangle', f0: 200, f1: 400, dur: 0.18, vol: 0.18 }); break;
    case 'coin': tone({ type: 'square', f0: 988, dur: 0.06, vol: 0.12 }); tone({ type: 'square', f0: 1319, dur: 0.18, vol: 0.12, when: 0.06 }); break;
    case 'heart': tone({ type: 'sine', f0: 523, f1: 784, dur: 0.2, vol: 0.2 }); break;
    case 'key': tone({ type: 'triangle', f0: 1200, dur: 0.05, vol: 0.15 }); tone({ type: 'triangle', f0: 1600, dur: 0.1, vol: 0.15, when: 0.05 }); break;
    case 'pickup': tone({ type: 'square', f0: 660, f1: 990, dur: 0.12, vol: 0.12 }); break;
    case 'unlock': tone({ type: 'square', f0: 400, dur: 0.06, vol: 0.12 }); tone({ type: 'square', f0: 800, dur: 0.15, vol: 0.12, when: 0.07 }); break;
    case 'item': [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.35, vol: 0.1, when: i * 0.09 })); break;
    case 'active': tone({ type: 'sawtooth', f0: 300, f1: 1200, dur: 0.3, vol: 0.15 }); break;
    case 'explode': burst({ dur: 0.7, vol: 0.7, freq: 600, f1: 60 }); tone({ type: 'sine', f0: 120, f1: 30, dur: 0.6, vol: 0.5 }); break;
    case 'fuse': burst({ dur: 0.1, vol: 0.05, freq: 4000, type: 'highpass' }); break;
    case 'roar': tone({ type: 'sawtooth', f0: 110, f1: 55, dur: 0.9, vol: 0.3 }); tone({ type: 'square', f0: 82, f1: 40, dur: 1.0, vol: 0.18 }); burst({ dur: 0.8, vol: 0.25, freq: 500 }); break;
    case 'slam': burst({ dur: 0.4, vol: 0.6, freq: 300, f1: 60 }); tone({ type: 'sine', f0: 90, f1: 30, dur: 0.35, vol: 0.5 }); break;
    case 'jump': tone({ type: 'triangle', f0: 200, f1: 500, dur: 0.18, vol: 0.15 }); break;
    case 'eshoot': tone({ type: 'sine', f0: 300, f1: 160, dur: 0.1, vol: 0.12 }); burst({ dur: 0.06, vol: 0.08, freq: 600 }); break;
    case 'clear': [392, 523, 659].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.12, when: i * 0.07 })); break;
    case 'boss': [196, 185, 175, 165].forEach((f, i) => tone({ type: 'sawtooth', f0: f, dur: 0.3, vol: 0.12, when: i * 0.18 })); break;
    case 'secret': [784, 988, 1175, 1568].forEach((f, i) => tone({ type: 'sine', f0: f, dur: 0.3, vol: 0.12, when: i * 0.1 })); break;
    case 'buzz': tone({ type: 'sawtooth', f0: 120 + Math.random() * 30, dur: 0.05, vol: 0.03 }); break;
    case 'select': tone({ type: 'square', f0: 700, dur: 0.05, vol: 0.1 }); break;
    case 'death': [392, 349, 311, 262, 196].forEach((f, i) => tone({ type: 'triangle', f0: f, dur: 0.4, vol: 0.18, when: i * 0.22 })); break;
    case 'fanfare': [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone({ type: 'square', f0: f, dur: 0.22, vol: 0.12, when: i * 0.13 })); break;
  }
}

// ---------- 배경음: 간단한 단조 시퀀서 ----------
const SONGS = {
  // [bpm, 베이스 패턴(반음 offset), 멜로디 패턴(null=쉼), 루트 주파수, 파형]
  basement: { bpm: 92, root: 55, bass: [0, 0, 7, 0, 3, 3, 10, 3, 5, 5, 12, 5, 3, 3, 2, 2], mel: [12, null, 15, null, 14, 12, null, 10, 12, null, 15, 17, 15, null, 14, null], wave: 'triangle' },
  classroom: { bpm: 104, root: 58.27, bass: [0, 7, 0, 7, 5, 12, 5, 12, 3, 10, 3, 10, 2, 9, 7, 2], mel: [19, 17, 15, null, 15, 14, 12, null, 14, 15, 17, null, 19, null, 22, null], wave: 'square' },
  sewer: { bpm: 84, root: 49, bass: [0, 0, 0, 3, 5, 5, 5, 6, 7, 7, 7, 10, 6, 5, 3, 1], mel: [null, 12, null, 13, null, 15, null, 12, null, 18, null, 17, 15, null, 13, null], wave: 'sine' },
  abyss: { bpm: 76, root: 41.2, bass: [0, 1, 0, 1, 6, 7, 6, 1, 0, 1, 0, 1, 8, 7, 6, 1], mel: [12, null, null, 13, null, null, 18, null, 19, null, null, 18, 13, null, 12, null], wave: 'sawtooth' },
  boss: { bpm: 150, root: 55, bass: [0, 0, 12, 0, 0, 12, 1, 13, 0, 0, 12, 0, 3, 15, 2, 14], mel: [12, 15, 19, 15, 13, 16, 20, 16, 12, 15, 19, 22, 21, 19, 18, 15], wave: 'square' },
  donggyu: { bpm: 160, root: 61.7, bass: [0, 12, 0, 12, 5, 17, 5, 17, 3, 15, 3, 15, 7, 19, 6, 18], mel: [24, 22, 19, 22, 24, null, 27, 24, 22, 19, 17, 19, 22, null, 18, 19], wave: 'square' },
  title: { bpm: 70, root: 55, bass: [0, 0, 3, 3, 5, 5, 3, 3, 0, 0, 3, 3, 7, 7, 6, 6], mel: [12, null, 15, null, 19, null, 17, null, 15, null, 14, null, 12, null, null, null], wave: 'triangle' },
  victory: { bpm: 120, root: 65.4, bass: [0, 7, 4, 7, 5, 9, 7, 11, 0, 7, 4, 7, 5, 7, 0, 0], mel: [12, 16, 19, 24, 21, 19, 17, 16, 14, 16, 19, 23, 24, null, null, null], wave: 'triangle' },
};
let cur = null, timer = null, step = 0, nextT = 0;
export function playMusic(name) {
  if (!ac) return;
  if (cur === name) return; cur = name; step = 0; nextT = ac.currentTime + 0.05;
  if (timer) clearInterval(timer);
  if (!name) return;
  const s = SONGS[name];
  timer = setInterval(() => {
    const spb = 60 / s.bpm / 2;
    while (nextT < ac.currentTime + 0.2) {
      const i = step % 16; const when = nextT - ac.currentTime;
      const fb = s.root * Math.pow(2, s.bass[i] / 12);
      tone({ type: 'triangle', f0: fb, dur: spb * 0.95, vol: 0.5, out: musGain, when });
      const m = s.mel[i];
      if (m !== null && (step >> 4) % 2 === 1 || (m !== null && name === 'title') || (m !== null && name.startsWith('boss')) || (m !== null && name === 'donggyu') || (m !== null && name === 'victory'))
        tone({ type: s.wave, f0: s.root * 2 * Math.pow(2, m / 12), dur: spb * 1.6, vol: 0.13, out: musGain, when });
      if (i % 4 === 0 && name !== 'title') { // 킥
        const t = ac.currentTime + when; const o = ac.createOscillator(); const g = ac.createGain();
        o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
        g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(musGain); o.start(t); o.stop(t + 0.16);
      }
      nextT += spb; step++;
    }
  }, 50);
}
