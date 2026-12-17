// ===== 진입점: 캔버스, 루프, 화면 전환 =====
import { W, H, DT } from './util.js';
import { input, setupTouch } from './input.js';
import { initAudio, sfx, playMusic, toggleMute, isMuted } from './audio.js';
import { loadImages } from './art.js';
import { buildIcons } from './items.js';
import { Game } from './game.js';
import { drawRoom, drawHUD, transOffset, FONT } from './render.js';
import { drawTitle, drawStory, drawPause, drawDead, drawBossIntro, drawFloorTrans } from './screens.js';
import { INTRO, ENDING } from './story.js';
import { FLOORS } from './dungeon.js';

const SS = 2;
const cv = document.getElementById('game'); cv.width = W * SS; cv.height = H * SS;
const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; const sctx = snap.getContext('2d');

function fit() { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();

const REC_KEY = 'riguac_record';
const rec = () => JSON.parse(localStorage.getItem(REC_KEY) || '{"runs":0,"wins":0,"best":1}');
const saveRec = r => localStorage.setItem(REC_KEY, JSON.stringify(r));

const g = new Game(); g.input = input; window.riguac = g; // 디버그용
let mode = 'loading', t = 0, story = null, storyI = 0, storyK = 0, pauseSel = 0, deadT = 0, seenIntro = localStorage.getItem('riguac_intro') === '1';

g.onDeath = () => { deadT = 0; const r = rec(); r.best = Math.max(r.best, g.floorIdx + 1); saveRec(r); };
g.onWin = () => { const r = rec(); r.wins++; r.best = FLOORS.length; saveRec(r); story = ENDING; storyI = 0; storyK = 0; mode = 'ending'; playMusic('victory'); };
g.onTransition = () => { sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.clearRect(0, 0, snap.width, snap.height); sctx.drawImage(cv, 0, 0); };

function startRun() {
  const r = rec(); r.runs++; saveRec(r);
  g.newRun(); g.state = 'play'; mode = 'play';
}

function update() {
  t += DT;
  if (input.hit('KeyM')) toggleMute();
  switch (mode) {
    case 'title':
      if (input.anyKey() && !input.hit('KeyM')) { initAudio(); sfx('select');
        if (!seenIntro) { story = INTRO; storyI = 0; storyK = 0; mode = 'intro'; playMusic('title'); } else startRun(); }
      break;
    case 'intro': case 'ending':
      storyK += DT / 3.2;
      if (input.pause()) { if (mode === 'intro') { seenIntro = true; localStorage.setItem('riguac_intro', '1'); startRun(); } else { mode = 'title'; playMusic('title'); } break; }
      if (input.confirm() || storyK > 1.6) { if (storyK < 0.4) storyK = 0.4; else { storyI++; storyK = 0; sfx('select'); } }
      if (storyI >= story.length) { if (mode === 'intro') { seenIntro = true; localStorage.setItem('riguac_intro', '1'); startRun(); } else { mode = 'title'; playMusic('title'); } }
      break;
    case 'play':
      if (input.pause() && g.state === 'play' && !g.bossIntro) { mode = 'pause'; pauseSel = 0; sfx('select'); break; }
      if (input.down('KeyR')) { g.rHold = (g.rHold || 0) + DT; if (g.rHold > 1.2) { g.rHold = 0; startRun(); } } else g.rHold = 0;
      g.update(DT);
      if (g.state === 'dead') { mode = 'dead'; deadT = 0; }
      if (g.state === 'floorTrans') { g.ftT += DT; if (g.ftT > 2.6) { g.loadFloor(g.floorIdx + 1); g.state = 'play'; const r = rec(); r.best = Math.max(r.best, g.floorIdx + 1); saveRec(r); } }
      break;
    case 'pause': {
      if (input.hit('ArrowUp') || input.hit('KeyW')) { pauseSel = (pauseSel + 3) % 4; sfx('select'); }
      if (input.hit('ArrowDown') || input.hit('KeyS')) { pauseSel = (pauseSel + 1) % 4; sfx('select'); }
      if (input.pause()) { mode = 'play'; break; }
      if (input.hit('Enter') || input.hit('Space') || input.hit('KeyE')) {
        if (pauseSel === 0) mode = 'play'; else if (pauseSel === 1) startRun(); else if (pauseSel === 2) toggleMute(); else { mode = 'title'; playMusic('title'); }
      }
      break;
    }
    case 'dead': deadT += DT; if (deadT > 1.2 && input.anyKey()) startRun(); break;
  }
  input.endFrame();
}

function render() {
  ctx.setTransform(SS, 0, 0, SS, 0, 0); ctx.clearRect(0, 0, W, H);
  switch (mode) {
    case 'loading': ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#fff'; ctx.font = `20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('불러오는 중...', W / 2, H / 2); break;
    case 'title': drawTitle(ctx, t, rec()); break;
    case 'intro': case 'ending': drawStory(ctx, story[Math.min(storyI, story.length - 1)], storyK, t); break;
    case 'play': case 'pause': case 'dead': {
      if (g.state === 'floorTrans') { drawFloorTrans(ctx, g, g.ftT / 2, g.floorIdx + 1); break; }
      const tr = transOffset(g);
      const sh = g.shakeAmt > 0.3 ? g.shakeAmt : 0; const sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
      if (tr) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(snap, tr.ox * SS, tr.oy * SS); ctx.setTransform(SS, 0, 0, SS, tr.nx * SS, tr.ny * SS); drawRoom(ctx, g, g.room); ctx.setTransform(SS, 0, 0, SS, 0, 0); }
      else { ctx.save(); ctx.translate(sx, sy); drawRoom(ctx, g, g.room); ctx.restore(); }
      if (!tr) drawHUD(ctx, g);
      if (g.flashT > 0 && g.flashC) { ctx.globalAlpha = Math.max(0, g.flashT / g.flashT0) * 0.45; ctx.fillStyle = g.flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (g.bossIntro) drawBossIntro(ctx, g);
      if (g.state === 'dying') { ctx.fillStyle = `rgba(0,0,0,${Math.min(0.5, g.dieT * 0.3)})`; ctx.fillRect(0, 0, W, H); }
      if (g.rHold > 0.1) { ctx.fillStyle = '#fff'; ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('다시 시작... ' + Math.ceil((1.2 - g.rHold) * 10) / 10, W / 2, H - 30); }
      if (mode === 'pause') drawPause(ctx, g, pauseSel, isMuted());
      if (mode === 'dead') drawDead(ctx, g, deadT);
      break;
    }
  }
}

let acc = 0, last = performance.now();
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  let n = 0; while (acc >= DT && n < 4) { update(); acc -= DT; n++; }
  if (n === 4) acc = 0;
  render(); requestAnimationFrame(frame);
}

(async () => {
  setupTouch(document.getElementById('wrap'));
  render();
  try { await document.fonts.load(`20px "Jua"`); } catch (e) {}
  await loadImages(); buildIcons();
  mode = 'title';
  addEventListener('pointerdown', () => initAudio(), { once: true });
  requestAnimationFrame(frame);
})();
