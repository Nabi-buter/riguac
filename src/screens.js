// ===== 타이틀/스토리/일시정지/사망/엔딩 화면 =====
import { W, H, R } from './util.js';
import { IMG, ellipse } from './art.js';
import { ITEMS, ICON } from './items.js';
import { FLOORS } from './dungeon.js';
import { FONT, drawRigun, background } from './render.js';
import { pStats } from './game.js';
import { BOSS_DEFS, BOSS_TITLES } from './bosses.js';

function txt(ctx, s, x, y, size, color = '#fff', align = 'center', stroke = 4) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = align; ctx.lineJoin = 'round';
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = '#120a0a'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export function multiline(ctx, s, x, y, size, color, lh = 1.4) { s.split('\n').forEach((l, i) => txt(ctx, l, x, y + i * size * lh, size, color)); }

export function drawLogo(ctx, x, y, t, s = 1) {
  const letters = 'RIGUAC'.split(''); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  letters.forEach((ch, i) => {
    const lx = (i - 2.5) * 44, ly = Math.sin(t * 2 + i * 0.7) * 3; ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.sin(t + i) * 0.05 + (i % 2 ? 0.05 : -0.05));
    ctx.font = `64px ${FONT}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#120a0a'; ctx.strokeText(ch, 0, 0);
    const g = ctx.createLinearGradient(0, -50, 0, 0); g.addColorStop(0, '#f6efe2'); g.addColorStop(1, '#c8b49a'); ctx.fillStyle = g; ctx.fillText(ch, 0, 0);
    ctx.fillStyle = '#a01020'; if (i === 1 || i === 4) { ctx.beginPath(); ctx.ellipse(6, 4, 3, 6 + Math.sin(t * 3 + i) * 2, 0, 0, 7); ctx.fill(); }
    ctx.restore();
  });
  ctx.restore();
}

export function drawTitle(ctx, t, rec, hasSave) {
  ctx.drawImage(background('basement'), 0, 0, W, H);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, H);
  // 벽 위에서 엿보는 동규
  const f = IMG.donggyu_face; const fy = 30 + Math.sin(t * 0.8) * 4; ctx.drawImage(f, W - 150, fy - 60 + Math.max(0, Math.sin(t * 0.5)) * 10, 120, 120 * f.height / f.width);
  ctx.drawImage(IMG.donggyu_fist, W - 175, 120 + Math.sin(t * 1.3) * 6, 58, 58 * IMG.donggyu_fist.height / IMG.donggyu_fist.width);
  ctx.drawImage(IMG.donggyu_finger, W - 60, 112 + Math.cos(t * 1.1) * 6, 52, 52 * IMG.donggyu_finger.height / IMG.donggyu_finger.width);
  drawLogo(ctx, W / 2 - 30, 105, t);
  ellipse(ctx, 160, 302, 26, 8, 'rgba(0,0,0,.4)', null); drawRigun(ctx, 160, 305 + Math.sin(t * 2) * 1, 'down', { scale: 2.0 });
  txt(ctx, '리건의 지하 대탈출', W / 2 - 30, 140, 18, '#e8c8a0');
  const blink = Math.sin(t * 4) > -0.3;
  if (blink) txt(ctx, '아무 키나 눌러 시작', W / 2 + 60, 220, 22, '#fff');
  txt(ctx, '이동 WASD · 공격 ←↑↓→ · 폭탄 E · 아이템 SPACE/Q · 일시정지 ESC · 소리 M', W / 2, H - 14, 11, '#ccc', 'center', 3);
  if (rec) txt(ctx, `도전 ${rec.runs}회 · 클리어 ${rec.wins}회 · 최고 ${rec.best}층`, W / 2 + 60, 248, 12, '#bbb', 'center', 3);
}

export function drawStory(ctx, scene, k, t) {
  ctx.fillStyle = '#0c0807'; ctx.fillRect(0, 0, W, H);
  // 종이 느낌 그림판
  ctx.save(); ctx.globalAlpha = Math.min(1, k * 3);
  ctx.fillStyle = '#e8dcc4'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(150, 26, 300, 200, 8); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.roundRect(150, 26, 300, 200, 8); ctx.clip();
  const cx = 300, cy = 140;
  switch (scene.show) {
    case 'rigun': drawRigun(ctx, cx, cy + 75, 'down', { scale: 2.6 }); break;
    case 'rigun_back': drawRigun(ctx, cx + Math.sin(t * 8) * 3, cy + 75, 'up', { scale: 2.4 }); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(150, 26, 300, 200); break;
    case 'egg': { const im = IMG.item_egg; const s = 2.6; ctx.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2 + Math.sin(t * 3) * 3, im.width * s, im.height * s); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + t; ctx.fillStyle = '#fff6a0'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 80, cy + Math.sin(a) * 60, 3, 0, 7); ctx.fill(); } break; }
    case 'donggyu': { const f = IMG.donggyu_face; const s = 1.15; ctx.drawImage(f, cx - f.width * s / 2 + R.range(-1, 1), cy - f.height * s / 2 - 10, f.width * s, f.height * s);
      ctx.drawImage(IMG.donggyu_fist, cx - 140, cy + 20 + Math.sin(t * 5) * 6, 70, 60); ctx.drawImage(IMG.donggyu_finger, cx + 75, cy + 10 + Math.cos(t * 5) * 6, 64, 70); break; }
    case 'both': { drawRigun(ctx, cx - 60, cy + 70, 'right', { scale: 1.8 }); const f = IMG.donggyu_face; ctx.drawImage(f, cx + 10, cy - 60, f.width * 0.8, f.height * 0.8); const e = IMG.item_egg; ctx.drawImage(e, cx - 20, cy + 10 + Math.sin(t * 4) * 3, e.width, e.height); break; }
    case 'dark': ctx.fillStyle = '#1a1210'; ctx.fillRect(150, 26, 300, 200); for (let i = 0; i < 2; i++) { ctx.fillStyle = '#c02030'; ctx.beginPath(); ctx.ellipse(cx - 30 + i * 60, cy - 10, 8, 4 + Math.abs(Math.sin(t)) * 3, 0, 0, 7); ctx.fill(); } break;
  }
  ctx.restore(); ctx.restore();
  const n = Math.floor(Math.min(1, k * 1.2) * scene.text.length);
  multiline(ctx, scene.text.slice(0, n), W / 2, 262, 17, '#f0e6d6', 1.45);
  txt(ctx, '스페이스/엔터: 다음 · ESC: 건너뛰기', W / 2, H - 8, 10, '#777', 'center', 0);
}

export function drawPause(ctx, g, sel, muted) {
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e8dcc4'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(60, 30, 480, 300, 10); ctx.fill(); ctx.stroke();
  txt(ctx, '일시정지', W / 2, 64, 28, '#1a1013', 'center', 0);
  const p = g.player; const st = pStats(p);
  const rows = [['공격력', st.damage.toFixed(2)], ['연사', st.rate.toFixed(2)], ['탄속', (st.shotSpeed / 290).toFixed(2)], ['사거리', (st.range / 220).toFixed(2)], ['이동속도', (st.speed / 135).toFixed(2)], ['행운', st.luck]];
  rows.forEach(([a, b], i) => { txt(ctx, a, 100, 100 + i * 22, 15, '#4a3a30', 'left', 0); txt(ctx, String(b), 210, 100 + i * 22, 15, '#1a1013', 'right', 0); });
  txt(ctx, FLOORS[g.floorIdx].name, 100, 248, 14, '#6a4a30', 'left', 0);
  txt(ctx, '획득한 아이템', 380, 100, 15, '#4a3a30', 'center', 0);
  const all = [...p.items, ...(p.active ? [p.active] : [])];
  all.forEach((id, i) => { const ic = ICON[id]; const x = 250 + (i % 8) * 34, y = 110 + Math.floor(i / 8) * 34; ctx.drawImage(ic, x, y, 28, 28 * ic.height / ic.width); });
  if (!all.length) txt(ctx, '(아직 없음)', 380, 130, 13, '#8a7a6a', 'center', 0);
  const opts = ['계속하기', '처음부터 다시', `소리: ${muted ? '끔' : '켬'}`, '타이틀로'];
  opts.forEach((o, i) => txt(ctx, (i === sel ? '▶ ' : '') + o, 380, 230 + i * 24, 17, i === sel ? '#a01020' : '#1a1013', 'center', 0));
}

export function drawDead(ctx, g, t) {
  ctx.fillStyle = `rgba(0,0,0,${Math.min(0.75, t)})`; ctx.fillRect(0, 0, W, H);
  if (t < 0.5) return;
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.03);
  ctx.fillStyle = '#e8dcc4'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-190, -130, 380, 260, 6); ctx.fill(); ctx.stroke();
  ctx.restore();
  txt(ctx, '리건의 유언장', W / 2, 78, 26, '#1a1013', 'center', 0);
  drawRigun(ctx, W / 2 - 110, 200, 'down', { rot: -Math.PI / 2 + 0.1, scale: 1.2 });
  txt(ctx, `사망 원인: ${g.player.killer || '???'}`, W / 2 + 40, 122, 15, '#4a2a20', 'center', 0);
  txt(ctx, `도달: ${FLOORS[g.floorIdx].name}`, W / 2 + 40, 146, 15, '#4a2a20', 'center', 0);
  txt(ctx, `처치: ${g.kills}마리 · 시간 ${fmtTime(g.runTime)}`, W / 2 + 40, 170, 14, '#4a2a20', 'center', 0);
  const it = g.player.items.slice(-8); it.forEach((id, i) => { const ic = ICON[id]; ctx.drawImage(ic, W / 2 - 30 + i * 24, 186, 20, 20 * ic.height / ic.width); });
  if (Math.sin(t * 4) > -0.3) txt(ctx, '아무 키나 눌러 다시 시작', W / 2, 260, 16, '#a01020', 'center', 0);
}
export function fmtTime(s) { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

// 보스 등장 연출 (리건 VS 보스)
export function drawBossIntro(ctx, g) {
  const bi = g.bossIntro; const k = 2.4 - bi.t; const a = Math.min(1, k * 4, bi.t * 4);
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = '#120808'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = g.bossId === 'donggyu' ? '#3a1018' : '#2a1a10'; ctx.beginPath(); ctx.moveTo(W * 0.55, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * 0.4, H); ctx.closePath(); ctx.fill();
  const slide = Math.max(0, 1 - k * 3) * 200;
  drawRigun(ctx, 140 - slide, 300, 'right', { scale: 3.2 });
  txt(ctx, '리건', 140 - slide, 330, 24, '#fff');
  // 보스
  const bx = 440 + slide, by = 170;
  if (g.bossId === 'donggyu') { const f = IMG.donggyu_face; const s = 1.35; ctx.drawImage(f, bx - f.width * s / 2, by - f.height * s / 2, f.width * s, f.height * s); ctx.drawImage(IMG.donggyu_fist, bx - 150, by + 50, 74, 63); ctx.drawImage(IMG.donggyu_finger, bx + 80, by + 40, 69, 76); }
  else { ctx.save(); ctx.translate(bx, by + 20); ctx.scale(2.2, 2.2); const fake = { x: 0, y: 0, z: 0, t: g.time, flash: 0, state: 'idle', look: Math.PI, hp: 1, maxHp: 1, idx: 0, ph: 0, brain: { list: [] } }; BOSS_DEFS[g.bossId === 'twin' ? 'twin' : g.bossId].draw(ctx, fake); ctx.restore(); }
  txt(ctx, BOSS_TITLES[g.bossId], bx, 330, 30, g.bossId === 'donggyu' ? '#ffd040' : '#fff');
  txt(ctx, 'VS', W / 2, H / 2 + 10, 54 + Math.sin(k * 20) * 2, '#e02030');
  ctx.restore();
}

export function drawFloorTrans(ctx, g, k, nextIdx) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const fl = FLOORS[nextIdx]; if (!fl) return;
  const a = Math.min(1, k * 2);
  ctx.globalAlpha = a;
  drawRigun(ctx, W / 2, 120 + Math.min(1, k) * 120, 'down', { rot: k * 6, scale: Math.max(0.2, 1.2 - k * 0.5) });
  txt(ctx, `${nextIdx + 1}층`, W / 2, 80, 16, '#aaa'); txt(ctx, fl.name, W / 2, 300, 30, fl.special ? '#ffe36b' : '#fff');
  if (fl.special) txt(ctx, '특별 스테이지 — 동규가 기다리고 있다', W / 2, 326, 14, '#e08080');
  ctx.globalAlpha = 1;
}
