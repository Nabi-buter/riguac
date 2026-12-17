// ===== 일반 몬스터 (오리지널 디자인) =====
import { R, dist, angleTo, clamp } from './util.js';
import { ellipse, eye, shadow } from './art.js';
import { sfx } from './audio.js';

const TAU = Math.PI * 2;
function toward(e, t, sp) { const a = angleTo(e, t); e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; }
function wobble(e, amt) { e.vx += R.range(-amt, amt); e.vy += R.range(-amt, amt); }
function cap(e, m) { const l = Math.hypot(e.vx, e.vy); if (l > m) { e.vx = e.vx / l * m; e.vy = e.vy / l * m; } }
function aim(g, e, sp, spread = 0, n = 1, opts) {
  const p = g.player; const a0 = angleTo(e, p);
  for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * spread; g.enemyShot(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, opts); }
  sfx('eshoot');
}
export function ring(g, x, y, n, sp, off = 0, opts) { for (let i = 0; i < n; i++) { const a = off + i / n * TAU; g.enemyShot(x, y, Math.cos(a) * sp, Math.sin(a) * sp, opts); } }

export const ENEMIES = {
  fly: {
    name: '파리', hp: 4, r: 8, flying: true, weight: 0.5,
    update(e, g, dt) { e.t += dt; wobble(e, 18); const p = g.player; const a = angleTo(e, p); e.vx += Math.cos(a) * 3; e.vy += Math.sin(a) * 3; cap(e, 45); if (R.chance(0.01)) sfx('buzz'); },
    draw(ctx, e) { const f = Math.sin(e.t * 50) > 0; shadow(ctx, e.x, e.y + 14, 6, 2);
      ctx.fillStyle = 'rgba(230,230,255,0.7)'; ellipse(ctx, e.x - 6, e.y - 5 - (f ? 2 : 0), 6, 3, 'rgba(230,240,255,.7)', '#1a1013', 1); ellipse(ctx, e.x + 6, e.y - 5 - (f ? 2 : 0), 6, 3, 'rgba(230,240,255,.7)', '#1a1013', 1);
      ellipse(ctx, e.x, e.y, 6, 6, '#2a2228'); ctx.fillStyle = '#c02020'; ctx.fillRect(e.x - 3, e.y - 2, 2, 2); ctx.fillRect(e.x + 1, e.y - 2, 2, 2); },
  },
  hornet: {
    name: '독파리', hp: 7, r: 9, flying: true, weight: 0.6,
    update(e, g, dt) { e.t += dt; const p = g.player; toward(e, p, 85); wobble(e, 30); cap(e, 95); if (R.chance(0.012)) sfx('buzz'); },
    draw(ctx, e) { const f = Math.sin(e.t * 55) > 0; shadow(ctx, e.x, e.y + 14, 7, 2);
      ellipse(ctx, e.x - 7, e.y - 6 - (f ? 2 : 0), 7, 3.5, 'rgba(255,230,230,.7)', '#1a1013', 1); ellipse(ctx, e.x + 7, e.y - 6 - (f ? 2 : 0), 7, 3.5, 'rgba(255,230,230,.7)', '#1a1013', 1);
      ellipse(ctx, e.x, e.y, 8, 7, '#7a1a1a'); ctx.fillStyle = '#f2d24a'; ctx.fillRect(e.x - 6, e.y + 1, 12, 2); eye(ctx, e.x - 3, e.y - 2, 2.2); eye(ctx, e.x + 3, e.y - 2, 2.2); },
  },
  blob: {
    name: '꿈틀이', hp: 11, r: 12, weight: 1,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); const sp = 38 + Math.sin(e.t * 6) * 14; e.vx = d.x * sp; e.vy = d.y * sp; },
    draw(ctx, e) { const s = Math.sin(e.t * 6) * 0.08; shadow(ctx, e.x, e.y + 10, 13, 4);
      ellipse(ctx, e.x, e.y, 13 * (1 + s), 11 * (1 - s), '#9c6b8a'); ellipse(ctx, e.x - 4, e.y - 5, 3, 2, 'rgba(255,255,255,.35)', null);
      eye(ctx, e.x - 4, e.y - 2, 3, e.vx / 50, e.vy / 50); eye(ctx, e.x + 4, e.y - 2, 3, e.vx / 50, e.vy / 50); ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y + 5, 3, 0.2, Math.PI - 0.2); ctx.stroke(); },
  },
  gaper: {
    name: '울보', hp: 14, r: 12, weight: 1,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 62; e.vy = d.y * 62; },
    draw(ctx, e) { const b = Math.abs(Math.sin(e.t * 10)) * 2; shadow(ctx, e.x, e.y + 12, 11, 4);
      ellipse(ctx, e.x - 4, e.y + 9, 3, 4, '#d9b8a0'); ellipse(ctx, e.x + 4, e.y + 9, 3, 4, '#d9b8a0');
      ellipse(ctx, e.x, e.y - 4 - b, 12, 13, '#e3c4ac'); ellipse(ctx, e.x - 4, e.y - 7 - b, 3.5, 4.5, '#120808', null); ellipse(ctx, e.x + 4, e.y - 7 - b, 3.5, 4.5, '#120808', null);
      ctx.fillStyle = '#4a9be0'; ctx.fillRect(e.x - 5, e.y - 3 - b, 2, 5 + Math.sin(e.t * 8) * 2); ctx.fillRect(e.x + 3, e.y - 3 - b, 2, 5 + Math.cos(e.t * 8) * 2);
      ellipse(ctx, e.x, e.y + 3 - b, 4, 3, '#3a0a0a', '#1a1013', 1.5); },
  },
  spitter: {
    name: '침뱉이', hp: 11, r: 12, weight: 1,
    update(e, g, dt) { e.t += dt; e.cd = (e.cd ?? R.range(1, 2.5)) - dt;
      if (!e.dir || R.chance(0.01)) { const a = R() * TAU; e.dir = { x: Math.cos(a), y: Math.sin(a) }; }
      e.vx = e.dir.x * 30; e.vy = e.dir.y * 30;
      if (e.cd <= 0 && dist(e, g.player) < 330) { e.cd = 2.3; e.puff = 0.25; aim(g, e, 170); } e.puff = Math.max(0, (e.puff || 0) - dt); },
    draw(ctx, e) { const p = e.puff > 0 ? 1.2 : 1; shadow(ctx, e.x, e.y + 11, 12, 4);
      ellipse(ctx, e.x, e.y, 12 * p, 11, '#b8a36a'); eye(ctx, e.x - 4, e.y - 4, 3); eye(ctx, e.x + 4, e.y - 4, 3);
      ellipse(ctx, e.x, e.y + 4, 5 * p, 4 * p, '#5a1010', '#1a1013', 1.5); },
  },
  charger: {
    name: '돌진이', hp: 13, r: 12, weight: 1.3,
    update(e, g, dt) { e.t += dt; const p = g.player;
      if (e.state === 'charge') { e.vx = e.cdir.x * 210; e.vy = e.cdir.y * 210; if (e.bonked) { e.state = 'stun'; e.st = 0.6; e.bonked = false; g.shake(2); } return; }
      if (e.state === 'stun') { e.vx = e.vy = 0; e.st -= dt; if (e.st <= 0) e.state = 'walk'; return; }
      if (!e.dir || e.bonked || R.chance(0.008)) { e.bonked = false; e.dir = R.pick([{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]); }
      e.vx = e.dir.x * 40; e.vy = e.dir.y * 40;
      const ax = Math.abs(p.x - e.x) < 14, ay = Math.abs(p.y - e.y) < 14;
      if ((ax || ay) && g.lineClear(e, p)) { e.state = 'charge'; e.cdir = ax ? { x: 0, y: Math.sign(p.y - e.y) } : { x: Math.sign(p.x - e.x), y: 0 }; sfx('jump'); } },
    draw(ctx, e) { shadow(ctx, e.x, e.y + 10, 14, 4); const c = e.state === 'charge';
      ctx.save(); ctx.translate(e.x, e.y); if (e.cdir && c) ctx.rotate(Math.atan2(e.cdir.y, e.cdir.x) - Math.PI / 2);
      ellipse(ctx, 0, 0, 10, 14, c ? '#c85a3a' : '#a0583a'); for (let i = -1; i <= 1; i++) ellipse(ctx, 0, i * 5, 9, 2, null, '#5a2010', 1.5);
      eye(ctx, -4, 9, 2.6); eye(ctx, 4, 9, 2.6); ctx.restore(); },
  },
  hopper: {
    name: '점프충', hp: 9, r: 10, weight: 0.8,
    update(e, g, dt) { e.t += dt; e.jt = (e.jt ?? R.range(0.3, 1)) - dt;
      if (e.air) { e.at += dt; const k = e.at / 0.55; e.z = Math.sin(Math.min(1, k) * Math.PI) * 26; if (k >= 1) { e.air = false; e.z = 0; e.vx = e.vy = 0; e.jt = R.range(0.5, 1.0); } return; }
      if (e.jt <= 0) { e.air = true; e.at = 0; const p = g.player; const a = angleTo(e, p) + R.range(-0.4, 0.4); const d = Math.min(110, dist(e, p)); e.vx = Math.cos(a) * d / 0.55; e.vy = Math.sin(a) * d / 0.55; sfx('jump'); } },
    draw(ctx, e) { shadow(ctx, e.x, e.y + 9, 10, 3); const y = e.y - (e.z || 0); const sq = e.air ? 0.85 : 1.1;
      ellipse(ctx, e.x - 7, y + 6, 4, 3, '#4c7a3a'); ellipse(ctx, e.x + 7, y + 6, 4, 3, '#4c7a3a');
      ellipse(ctx, e.x, y, 10 / sq, 9 * sq, '#6aa84f'); eye(ctx, e.x - 4, y - 5, 3.5); eye(ctx, e.x + 4, y - 5, 3.5); },
  },
  spider: {
    name: '거미', hp: 6, r: 8, weight: 0.5,
    update(e, g, dt) { e.t += dt; e.mt = (e.mt ?? 0) - dt;
      if (e.mt <= 0) { e.mt = R.range(0.3, 0.8); const p = g.player; const a = (R.chance(0.6) ? angleTo(e, p) : R() * TAU) + R.range(-0.7, 0.7); const sp = R.range(90, 150); e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; }
      e.vx *= 0.96; e.vy *= 0.96; },
    draw(ctx, e) { shadow(ctx, e.x, e.y + 7, 9, 3); ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const k = Math.sin(e.t * 25 + i) * 2; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - 9, e.y - 6 + i * 4 + k); ctx.lineTo(e.x - 12, e.y - 2 + i * 4); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + 9, e.y - 6 + i * 4 - k); ctx.lineTo(e.x + 12, e.y - 2 + i * 4); ctx.stroke(); }
      ellipse(ctx, e.x, e.y, 7, 6, '#3c2a2a'); ctx.fillStyle = '#e33'; ctx.fillRect(e.x - 3, e.y - 2, 2, 2); ctx.fillRect(e.x + 1, e.y - 2, 2, 2); },
  },
  bloater: {
    name: '부풀이', hp: 20, r: 14, weight: 1.6,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 28; e.vy = d.y * 28; },
    onDeath(e, g) { ring(g, e.x, e.y, 8, 150); },
    draw(ctx, e) { const s = 1 + Math.sin(e.t * 4) * 0.06; shadow(ctx, e.x, e.y + 13, 15, 5);
      ellipse(ctx, e.x, e.y, 15 * s, 14 * s, '#7fa36a'); for (const [a, b] of [[-6, 4], [7, -1], [2, 8]]) ellipse(ctx, e.x + a, e.y + b, 2.5, 2.5, '#a8c86a', '#4a6a2a', 1);
      eye(ctx, e.x - 5, e.y - 5, 3.2); eye(ctx, e.x + 5, e.y - 5, 3.2); ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x - 5, e.y + 4); ctx.quadraticCurveTo(e.x, e.y + 1, e.x + 5, e.y + 4); ctx.stroke(); },
  },
  turret: {
    name: '해골 토템', hp: 22, r: 13, weight: 99, still: true,
    update(e, g, dt) { e.t += dt; e.vx = e.vy = 0; e.cd = (e.cd ?? R.range(1, 2)) - dt;
      if (e.cd <= 0) { e.cd = 2.2; e.mode = !e.mode; ring(g, e.x, e.y - 4, 4, 140, e.mode ? Math.PI / 4 : 0); sfx('eshoot'); e.glow = 0.3; } e.glow = Math.max(0, (e.glow || 0) - dt); },
    draw(ctx, e) { shadow(ctx, e.x, e.y + 12, 13, 4); ctx.fillStyle = '#5a5050'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(e.x - 11, e.y, 22, 12, 3); ctx.fill(); ctx.stroke();
      ellipse(ctx, e.x, e.y - 6, 12, 11, '#e6dccb'); ellipse(ctx, e.x - 4.5, e.y - 7, 3.5, 4, e.glow > 0 ? '#ff4030' : '#140a0a', null); ellipse(ctx, e.x + 4.5, e.y - 7, 3.5, 4, e.glow > 0 ? '#ff4030' : '#140a0a', null);
      ctx.fillStyle = '#140a0a'; for (let i = -2; i <= 2; i++) ctx.fillRect(e.x + i * 2.5 - 0.8, e.y + 1, 1.6, 3); },
  },
  ghost: {
    name: '유령', hp: 15, r: 11, flying: true, spectral: true, weight: 0.6,
    update(e, g, dt) { e.t += dt; const p = g.player; toward(e, p, 34 + Math.sin(e.t * 2) * 12); e.cd = (e.cd ?? 3) - dt; if (e.cd <= 0) { e.cd = 3.2; aim(g, e, 120, 0.25, 3); } },
    draw(ctx, e) { ctx.save(); ctx.globalAlpha = 0.65 + Math.sin(e.t * 3) * 0.2; const y = e.y + Math.sin(e.t * 3) * 3; shadow(ctx, e.x, e.y + 16, 9, 3, 0.2);
      ctx.fillStyle = '#dfe6f2'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, y - 2, 11, Math.PI, 0);
      for (let i = 0; i <= 4; i++) ctx.lineTo(e.x + 11 - i * 5.5, y + 10 + (i % 2 ? -4 : 0)); ctx.closePath(); ctx.fill(); ctx.stroke();
      ellipse(ctx, e.x - 4, y - 3, 2.5, 3.5, '#20202a', null); ellipse(ctx, e.x + 4, y - 3, 2.5, 3.5, '#20202a', null); ctx.restore(); },
  },
  splitter: {
    name: '분열체', hp: 22, r: 15, weight: 1.5,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 36; e.vy = d.y * 36; },
    onDeath(e, g) { for (const s of [-1, 1]) g.spawnEnemy('splitlet', e.x + s * 10, e.y, { noDelay: true }); },
    draw(ctx, e) { drawSplit(ctx, e, 15); },
  },
  splitlet: {
    name: '작은 분열체', hp: 7, r: 9, weight: 0.7,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 70; e.vy = d.y * 70; },
    draw(ctx, e) { drawSplit(ctx, e, 9); },
  },
  fatspit: {
    name: '대왕침뱉이', hp: 28, r: 16, weight: 2,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 22; e.vy = d.y * 22; e.cd = (e.cd ?? R.range(1.5, 2.5)) - dt;
      if (e.cd <= 0 && dist(e, g.player) < 380) { e.cd = 2.6; e.puff = 0.3; aim(g, e, 160, 0.28, 3); } e.puff = Math.max(0, (e.puff || 0) - dt); },
    draw(ctx, e) { const p = e.puff > 0 ? 1.15 : 1; shadow(ctx, e.x, e.y + 14, 16, 5);
      ellipse(ctx, e.x, e.y, 17 * p, 15, '#8a6a4a'); ellipse(ctx, e.x - 8, e.y - 7, 4, 3, 'rgba(255,255,255,.25)', null);
      eye(ctx, e.x - 6, e.y - 6, 3.5, 0, 0.3); eye(ctx, e.x + 6, e.y - 6, 3.5, 0, 0.3); ellipse(ctx, e.x, e.y + 5, 7 * p, 5 * p, '#4a0808', '#1a1013', 2); },
  },
  maggot: { // 보스가 소환
    name: '구더기', hp: 5, r: 7, weight: 0.4,
    update(e, g, dt) { e.t += dt; const d = g.pathDir(e); e.vx = d.x * 45; e.vy = d.y * 45; },
    draw(ctx, e) { const k = Math.sin(e.t * 12) * 2; ellipse(ctx, e.x, e.y, 7 + k * 0.3, 5, '#efe6cf'); ctx.fillStyle = '#111'; ctx.fillRect(e.x + (e.vx > 0 ? 3 : -5), e.y - 2, 2, 2); },
  },
};
function drawSplit(ctx, e, r) {
  const s = Math.sin(e.t * 7) * 0.07; shadow(ctx, e.x, e.y + r * 0.8, r, r * 0.3);
  ellipse(ctx, e.x, e.y, r * (1 + s), r * (1 - s), '#c84a4a'); ctx.strokeStyle = '#6a1818'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(e.x, e.y - r); ctx.lineTo(e.x, e.y + r); ctx.stroke();
  eye(ctx, e.x - r * 0.35, e.y - r * 0.2, r * 0.22); eye(ctx, e.x + r * 0.35, e.y - r * 0.2, r * 0.22);
}

export function makeEnemy(type, x, y, floorIdx = 0, opts = {}) {
  const d = ENEMIES[type]; const hpMul = 1 + floorIdx * 0.18;
  return { kind: 'enemy', type, def: d, x, y, vx: 0, vy: 0, r: d.r, hp: d.hp * hpMul, maxHp: d.hp * hpMul, flying: !!d.flying, spectral: !!d.spectral,
    t: R() * 3, flash: 0, spawn: opts.noDelay ? 0 : 0.6, z: 0, dead: false, weight: d.weight || 1, still: !!d.still };
}
