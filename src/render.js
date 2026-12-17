// ===== 그리기 =====
import { T, COLS, ROWS, OX, OY, W, H, RX0, RY0, RX1, RY1, TILE, R, makeRng, clamp } from './util.js';
import { IMG, canvas, ellipse, shadow, drawHeart, drawCoin, drawBomb, drawKey, drawChest, whiteOf } from './art.js';
import { ITEMS, ICON } from './items.js';
import { THEMES, FLOORS } from './dungeon.js';
import { DOOR_POS, pStats } from './game.js';
import { BOSS_TITLES } from './bosses.js';

export const FONT = '"Jua", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const SS = 2; // 내부 해상도 배율

// ---------------- 배경 캐시 ----------------
const bgCache = {};
function wallPoly(ctx, pts) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.closePath(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = clamp(Math.round(r * k), 0, 255); g = clamp(Math.round(g * k), 0, 255); b = clamp(Math.round(b * k), 0, 255); return `rgb(${r},${g},${b})`; }
export function background(themeName) {
  if (bgCache[themeName]) return bgCache[themeName];
  const th = THEMES[themeName]; const c = canvas(W * SS, H * SS); const x = c.getContext('2d'); x.scale(SS, SS);
  const rng = makeRng(themeName.length * 99);
  // 바닥
  x.fillStyle = th.floor; x.fillRect(OX, OY, COLS * T, ROWS * T);
  if (th.desk) { // 교실: 마루 바닥
    for (let r = 0; r < ROWS * 2; r++) for (let i = -1; i < 8; i++) { const off = (r % 2) * 40; x.fillStyle = shade(th.floor, 0.9 + rng() * 0.2); x.fillRect(OX + i * 80 + off, OY + r * 20, 79, 19); }
    x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; for (let r = 0; r <= ROWS * 2; r++) { x.beginPath(); x.moveTo(OX, OY + r * 20); x.lineTo(RX1, OY + r * 20); x.stroke(); }
  } else {
    for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) { x.fillStyle = shade(th.floor, 0.88 + rng() * 0.18); x.fillRect(OX + cc * T + 1, OY + r * T + 1, T - 2, T - 2); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${rng() * 0.12})`; const s = rng() * 4 + 1; x.fillRect(OX + rng() * COLS * T, OY + rng() * ROWS * T, s, s); }
    for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(0,0,0,0.08)`; x.beginPath(); x.ellipse(OX + rng() * COLS * T, OY + rng() * ROWS * T, 10 + rng() * 30, 6 + rng() * 15, rng() * 3, 0, 7); x.fill(); }
  }
  // 벽 (원근 사다리꼴)
  const walls = [
    [[[0, 0], [W, 0], [RX1, OY], [OX, OY]], 1.0], [[[0, H], [W, H], [RX1, RY1], [OX, RY1]], 0.7],
    [[[0, 0], [OX, OY], [OX, RY1], [0, H]], 0.82], [[[W, 0], [RX1, OY], [RX1, RY1], [W, H]], 0.82],
  ];
  for (const [pts, k] of walls) {
    x.save(); wallPoly(x, pts); x.clip(); x.fillStyle = shade(th.wall, k); x.fillRect(0, 0, W, H);
    x.strokeStyle = `rgba(0,0,0,.25)`; x.lineWidth = 1.2;
    for (let yy = 0; yy < H; yy += 10) { x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); for (let xx = (yy / 10 % 2) * 12; xx < W; xx += 24) { x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx, yy + 10); x.stroke(); } }
    for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(255,255,255,${rng() * 0.05})`; x.fillRect(rng() * W, rng() * H, 3, 2); }
    x.restore();
  }
  // 모서리선
  x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 2; for (const [a, b] of [[[0, 0], [OX, OY]], [[W, 0], [RX1, OY]], [[0, H], [OX, RY1]], [[W, H], [RX1, RY1]]]) { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); }
  x.strokeStyle = th.wallTop; x.lineWidth = 3; x.strokeRect(OX - 1, OY - 1, COLS * T + 2, ROWS * T + 2);
  // 바닥 가장자리 그림자
  const g1 = x.createLinearGradient(0, OY, 0, OY + 24); g1.addColorStop(0, 'rgba(0,0,0,.45)'); g1.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g1; x.fillRect(OX, OY, COLS * T, 24);
  const g2 = x.createLinearGradient(OX, 0, OX + 18, 0); g2.addColorStop(0, 'rgba(0,0,0,.35)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(OX, OY, 18, ROWS * T);
  const g3 = x.createLinearGradient(RX1, 0, RX1 - 18, 0); g3.addColorStop(0, 'rgba(0,0,0,.35)'); g3.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g3; x.fillRect(RX1 - 18, OY, 18, ROWS * T);
  // 교실: 칠판 낙서
  if (th.desk) {
    x.fillStyle = '#2e4a36'; x.strokeStyle = '#6a4a2a'; x.lineWidth = 3; x.fillRect(180, 5, 104, 26); x.strokeRect(180, 5, 104, 26); x.fillRect(316, 5, 104, 26); x.strokeRect(316, 5, 104, 26);
    x.fillStyle = 'rgba(240,240,230,.85)'; x.font = `11px ${FONT}`; x.textAlign = 'center'; x.fillText('당번: 리건', 232, 22); x.fillText('알 훔친 사람 나와!!', 368, 22); x.textAlign = 'left';
  }
  // 비네트
  const vg = x.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 380); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, th.dark + '0.55)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  bgCache[themeName] = c; return c;
}

// ---------------- 타일 ----------------
const rockCache = {};
function rockSprite(theme, v, tinted) {
  const k = theme + v + (tinted ? 't' : ''); if (rockCache[k]) return rockCache[k];
  const th = THEMES[theme]; const c = canvas(T * SS, T * SS); const x = c.getContext('2d'); x.scale(SS, SS); const rng = makeRng(v * 31 + 7);
  const pts = []; const n = 9; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const rr = 15 + rng() * 4; pts.push([20 + Math.cos(a) * rr, 22 + Math.sin(a) * rr * 0.8]); }
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(20, 33, 17, 6, 0, 0, 7); x.fill();
  x.beginPath(); x.moveTo(...pts[0]); for (const p of pts) x.lineTo(...p); x.closePath(); x.fillStyle = tinted ? '#7a8aa0' : th.rock; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1a1013'; x.stroke();
  x.save(); x.clip(); x.fillStyle = tinted ? '#5a6a80' : th.rock2; x.beginPath(); x.ellipse(24, 32, 18, 10, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.ellipse(14, 14, 8, 4, -0.4, 0, 7); x.fill();
  x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(10 + rng() * 6, 20); x.lineTo(20, 24 + rng() * 4); x.lineTo(28, 18); x.stroke(); x.restore();
  if (tinted) { x.strokeStyle = '#d8e8ff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(15, 17); x.lineTo(25, 27); x.moveTo(25, 17); x.lineTo(15, 27); x.stroke(); }
  rockCache[k] = c; return c;
}
function drawTile(ctx, t, c, r, theme, room) {
  const x = OX + c * T, y = OY + r * T;
  switch (t) {
    case TILE.ROCK: case TILE.TINTED: ctx.drawImage(rockSprite(theme, (c * 7 + r * 13) % 4, t === TILE.TINTED), x, y, T, T); break;
    case TILE.POT: {
      shadow(ctx, x + 20, y + 33, 13, 4); const hp = room.potHp?.[c + ',' + r] ?? 3;
      ctx.fillStyle = '#a0603a'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 12, y + 10); ctx.lineTo(x + 28, y + 10); ctx.quadraticCurveTo(x + 36, y + 22, x + 30, y + 33); ctx.lineTo(x + 10, y + 33); ctx.quadraticCurveTo(x + 4, y + 22, x + 12, y + 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7a4428'; ctx.fillRect(x + 11, y + 7, 18, 5); ctx.strokeRect(x + 11, y + 7, 18, 5); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + 12, y + 15, 3, 12);
      if (hp < 3) { ctx.strokeStyle = '#2a1008'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 18, y + 12); ctx.lineTo(x + 22, y + 20); ctx.lineTo(x + 17, y + 26); if (hp < 2) { ctx.moveTo(x + 26, y + 14); ctx.lineTo(x + 24, y + 30); } ctx.stroke(); }
      break;
    }
    case TILE.METAL: ctx.fillStyle = '#6c7078'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.fillRect(x + 3, y + 3, T - 6, T - 6); ctx.strokeRect(x + 3, y + 3, T - 6, T - 6); ctx.fillStyle = '#8c9098'; ctx.fillRect(x + 6, y + 6, T - 12, 5);
      ctx.fillStyle = '#3a3c42'; for (const [a, b] of [[8, 8], [32, 8], [8, 32], [32, 32]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 2, 0, 7); ctx.fill(); } break;
    case TILE.PIT: {
      const th = THEMES[theme]; ctx.fillStyle = '#0a0606'; ctx.fillRect(x, y, T, T);
      const up = room.tiles[r - 1]?.[c] === TILE.PIT; if (!up) { ctx.fillStyle = th.floor2; ctx.fillRect(x, y, T, 6); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x, y + 6, T, 4); }
      break;
    }
    case TILE.SPIKE: ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 4, y + 4, T - 8, T - 8);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const sx = x + 9 + i * 11, sy = y + 12 + j * 10; ctx.fillStyle = '#c8c8d0'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx - 4, sy + 4); ctx.lineTo(sx, sy - 6); ctx.lineTo(sx + 4, sy + 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      break;
    case TILE.WALL: {
      const th = THEMES[theme]; ctx.fillStyle = th.wall; ctx.fillRect(x, y, T, T); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1.2;
      for (let yy = 0; yy < T; yy += 10) { ctx.beginPath(); ctx.moveTo(x, y + yy); ctx.lineTo(x + T, y + yy); ctx.stroke(); for (let xx = ((yy / 10) % 2) * 12; xx < T; xx += 24) { ctx.beginPath(); ctx.moveTo(x + xx, y + yy); ctx.lineTo(x + xx, y + yy + 10); ctx.stroke(); } }
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, y + T - 6, T, 6); break;
    }
  }
}

// ---------------- 문 ----------------
const DOOR_ROT = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };
function drawDoor(ctx, dir, door, open, theme) {
  if (door.hidden) return;
  const p = DOOR_POS[dir]; const th = THEMES[theme];
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(DOOR_ROT[dir]);
  const kind = door.kind; const secret = kind === 'secret';
  const frame = kind === 'boss' ? '#6a1018' : kind === 'treasure' || kind === 'treasure2' ? '#d8a830' : kind === 'shop' ? '#7a5030' : shade(th.wall, 1.25);
  if (secret) { ctx.fillStyle = '#0a0606'; ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(-16, -22); ctx.lineTo(-4, -30); ctx.lineTo(10, -26); ctx.lineTo(20, -10); ctx.lineTo(18, 2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); return; }
  // 프레임
  ctx.fillStyle = frame; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-28, 2); ctx.lineTo(-28, -24); ctx.quadraticCurveTo(0, -46, 28, -24); ctx.lineTo(28, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  // 통로
  const g = ctx.createLinearGradient(0, 0, 0, -32); g.addColorStop(0, '#1a0e0a'); g.addColorStop(1, '#000'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-17, 2); ctx.lineTo(-17, -20); ctx.quadraticCurveTo(0, -36, 17, -20); ctx.lineTo(17, 2); ctx.closePath(); ctx.fill();
  if (kind === 'boss') { ctx.fillStyle = '#f0e8d8'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 4, -27 + Math.abs(i) * 3); ctx.lineTo(i * 8, -19 + Math.abs(i) * 3); ctx.lineTo(i * 8 + 4, -27 + Math.abs(i) * 3); ctx.fill(); } }
  if (kind === 'treasure' || kind === 'treasure2') { ctx.fillStyle = '#ffe680'; ctx.beginPath(); ctx.arc(0, -34, 3, 0, 7); ctx.fill(); }
  if (kind === 'shop') { ctx.fillStyle = '#f2c43a'; ctx.font = `bold 10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('$', 0, -30); }
  // 닫힘/잠김
  if (!open || door.locked) {
    ctx.fillStyle = kind === 'boss' ? '#3a0a10' : '#5a3a22'; ctx.strokeStyle = '#1a1013';
    ctx.beginPath(); ctx.moveTo(-17, 2); ctx.lineTo(-17, -20); ctx.quadraticCurveTo(0, -36, 17, -20); ctx.lineTo(17, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.5; for (const xx of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(xx, 2); ctx.lineTo(xx, -26); ctx.stroke(); }
    if (door.locked) { ctx.fillStyle = '#e8c04a'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -16, 4, Math.PI, 0); ctx.stroke(); ctx.fillRect(-6, -14, 12, 10); ctx.strokeRect(-6, -14, 12, 10); ctx.fillStyle = '#1a1013'; ctx.fillRect(-1, -11, 2, 4); }
  }
  ctx.restore();
}

// ---------------- 플레이어 ----------------
const RIGUN_H = 54;
export function drawRigun(ctx, x, y, face, opts = {}) {
  const img = IMG['rigun_' + face]; const s = RIGUN_H / img.height * (opts.scale || 1);
  const w = img.width * s, h = img.height * s; const sq = opts.squash || 0;
  ctx.save(); ctx.translate(x, y); if (opts.rot) ctx.rotate(opts.rot);
  ctx.drawImage(img, -w / 2 * (1 + sq), -h * (1 - sq), w * (1 + sq), h * (1 - sq));
  if (opts.flash) { ctx.globalAlpha = opts.flash; ctx.drawImage(whiteOf(img), -w / 2 * (1 + sq), -h * (1 - sq), w * (1 + sq), h * (1 - sq)); }
  ctx.restore();
}
function drawPlayer(ctx, g) {
  const p = g.player; const moving = Math.hypot(p.vx, p.vy) > 15;
  shadow(ctx, p.x, p.y + 10, 13, 4.5, 0.4);
  if (p.iframes > 0 && Math.floor(p.iframes * 14) % 2 === 0) return;
  const bob = moving ? Math.abs(Math.sin(p.walkT * 11)) * 3 : Math.sin(p.t * 2.5) * 0.6;
  const rot = moving ? Math.sin(p.walkT * 11) * 0.06 : 0;
  const face = p.hold ? 'down' : p.face;
  drawRigun(ctx, p.x, p.y + 12 - bob - (p.flight ? 6 : 0), face, { rot, squash: p.recoil > 0 ? -0.05 : moving ? Math.sin(p.walkT * 22) * 0.02 : 0, flash: p.dead ? 0 : (p.iframes > 0.8 + p.iframeBonus ? 0.6 : 0) });
  if (p.hold) { const ic = ICON[p.hold.id]; const sz = 26; ctx.drawImage(ic, p.x - sz / 2, p.y - 66, sz, sz * ic.height / ic.width); }
}

// ---------------- 엔티티들 ----------------
function drawTear(ctx, t, p) {
  shadow(ctx, t.x, t.y + 6, t.r * 0.9, t.r * 0.35, 0.3);
  const y = t.y - t.h;
  ctx.save(); ctx.globalAlpha = p.tearAlpha;
  if (p.tearStyle === 'fist') { const im = ICON.fist; const s = t.r * 3.2; ctx.translate(t.x, y); ctx.rotate(Math.atan2(t.vy, t.vx) + Math.PI / 2); ctx.drawImage(im, -s / 2, -s / 2, s, s * im.height / im.width); ctx.restore(); return; }
  const col = p.tearColor || '#8ccfff';
  ellipse(ctx, t.x, y, t.r, t.r, col, '#14202c', 1.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(t.x - t.r * 0.35, y - t.r * 0.35, t.r * 0.35, 0, 7); ctx.fill();
  ctx.restore();
}
function drawEShot(ctx, s) {
  shadow(ctx, s.x, s.y + 8, s.r * 0.8, s.r * 0.3, 0.25);
  ellipse(ctx, s.x, s.y, s.r, s.r, s.color, '#1a0408', 1.5); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(s.x - s.r * 0.35, s.y - s.r * 0.35, s.r * 0.3, 0, 7); ctx.fill();
}
function drawPickup(ctx, pk, t) {
  const b = Math.sin(pk.t * 3) * 1.5; shadow(ctx, pk.x, pk.y + 7, 8, 3, 0.3);
  const y = pk.y - b;
  switch (pk.type) {
    case 'coin': drawCoin(ctx, pk.x, y, pk.t); break;
    case 'heart': drawHeart(ctx, pk.x, y, 20, '#e0242e'); break;
    case 'halfheart': drawHeart(ctx, pk.x, y, 20, '#e0242e', true); break;
    case 'soul': drawHeart(ctx, pk.x, y, 20, '#6a8ae8'); break;
    case 'bomb': drawBomb(ctx, pk.x, y + 2, 0.9); break;
    case 'key': drawKey(ctx, pk.x, y, 1); break;
    case 'chest': drawChest(ctx, pk.x, pk.y); break;
  }
  if (pk.price) { ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff'; ctx.strokeText(pk.price + '원', pk.x, pk.y + 24); ctx.fillText(pk.price + '원', pk.x, pk.y + 24); }
}
function drawPedestal(ctx, ped, time) {
  shadow(ctx, ped.x, ped.y + 12, 16, 5, 0.4);
  ctx.fillStyle = '#9a9086'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(ped.x - 14, ped.y - 2, 28, 14, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#b8aea2'; ctx.beginPath(); ctx.roundRect(ped.x - 16, ped.y - 6, 32, 6, 2); ctx.fill(); ctx.stroke();
  if (!ped.item) return;
  const ic = ICON[ped.item]; const f = Math.sin(time * 3) * 3; const sz = 30; const h = sz * ic.height / ic.width;
  ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.ellipse(ped.x, ped.y - 22 + f, 20, 20, 0, 0, 7); ctx.fill(); ctx.restore();
  ctx.drawImage(ic, ped.x - sz / 2, ped.y - 22 - h / 2 + f, sz, h);
  if (ped.price) { ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff'; ctx.strokeText(ped.price + '원', ped.x, ped.y + 28); ctx.fillText(ped.price + '원', ped.x, ped.y + 28); }
}
function drawFx(ctx, f) {
  const k = f.t / f.life;
  switch (f.k) {
    case 'dust': ctx.globalAlpha = 0.5 * (1 - k); ellipse(ctx, f.x, f.y, f.r * (1 + k), f.r * (1 + k) * 0.7, '#b8a890', null); ctx.globalAlpha = 1; break;
    case 'gib': ctx.globalAlpha = 1 - Math.max(0, k - 0.6) * 2.5; ellipse(ctx, f.x, f.y - f.z, f.r, f.r, f.color, null); ctx.globalAlpha = 1; break;
    case 'drop': ctx.globalAlpha = 1 - k; ellipse(ctx, f.x, f.y, f.r, f.r, f.color, null); ctx.globalAlpha = 1; break;
    case 'boom': {
      const r = 20 + k * 55; ctx.globalAlpha = 1 - k; ellipse(ctx, f.x, f.y - 10, r, r * 0.85, '#ffb030', null); ellipse(ctx, f.x, f.y - 10, r * 0.6, r * 0.5, '#fff4b0', null);
      ctx.strokeStyle = '#3a2010'; ctx.lineWidth = 4 * (1 - k); ctx.beginPath(); ctx.ellipse(f.x, f.y, r * 1.1, r * 0.5, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; break;
    }
  }
}
function drawBubble(ctx, b) {
  const e = b.e; const x = e.x, y = e.y - (e.z || 0) - (e.part === 'face' ? 60 : 40);
  ctx.font = `14px ${FONT}`; const w = ctx.measureText(b.text).width + 16; const bx = clamp(x - w / 2, 4, W - w - 4), by = clamp(y - 24, 2, H - 30);
  ctx.globalAlpha = Math.min(1, b.t * 4); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(bx, by, w, 24, 8); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(clamp(x, bx + 10, bx + w - 10) - 5, by + 24); ctx.lineTo(clamp(x, bx + 10, bx + w - 10), by + 32); ctx.lineTo(clamp(x, bx + 10, bx + w - 10) + 5, by + 24); ctx.fill();
  ctx.fillStyle = '#1a1013'; ctx.textAlign = 'center'; ctx.fillText(b.text, bx + w / 2, by + 17); ctx.globalAlpha = 1;
}

// ---------------- 방 그리기 ----------------
export function drawRoom(ctx, g, room) {
  const theme = FLOORS[g.floorIdx].theme;
  ctx.drawImage(background(theme), 0, 0, W, H);
  // 얼룩/그을음
  for (const s of room.stains || []) { ctx.globalAlpha = 0.35; ellipse(ctx, s.x, s.y, s.r, s.r * 0.6, s.color, null); } ctx.globalAlpha = 1;
  for (const s of room.scorch || []) { ctx.globalAlpha = 0.35; ellipse(ctx, s.x, s.y, 34, 20, '#100804', null); } ctx.globalAlpha = 1;
  if (room.type === 'start' && g.floorIdx === 0) {
    ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#1a0e08'; ctx.font = `16px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('이동  W A S D', W / 2 - 140, OY + 70); ctx.fillText('공격  ← ↑ ↓ →', W / 2 + 140, OY + 70);
    ctx.fillText('폭탄  E', W / 2 - 140, RY1 - 50); ctx.fillText('아이템 사용  SPACE', W / 2 + 140, RY1 - 50); ctx.restore();
  }
  const open = g.room === room ? g.doorsOpen() : true;
  for (const [d, door] of Object.entries(room.doors)) drawDoor(ctx, d, door, open, theme);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const t = room.tiles[r][c]; if (t) drawTile(ctx, t, c, r, theme, room); }
  if (room.trapdoor) { const td = room.trapdoor; ctx.fillStyle = '#000'; ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(td.x, td.y, 18, 13, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.beginPath(); ctx.ellipse(td.x, td.y + 4, 10, 6, 0, 0, 7); ctx.fill(); }
  if (g.room !== room) return; // 전환 중 이전 방은 배경만
  for (const b of room.bombs) { shadow(ctx, b.x, b.y + 8, 9, 3); const s = 1 + (b.t < 0.5 ? Math.sin(b.t * 60) * 0.12 : 0); drawBomb(ctx, b.x, b.y, s, true, b.t); }
  for (const pk of room.pickups) drawPickup(ctx, pk, g.time);
  // y정렬
  const list = [];
  for (const ped of room.pedestals) list.push({ y: ped.y, f: () => drawPedestal(ctx, ped, g.time) });
  for (const e of room.enemies) {
    list.push({ y: e.y + (e.part === 'face' && e.brain.phase === 1 ? -1000 : 0) + (e.z > 30 ? 400 : 0), f: () => {
      if (e.spawn > 0) { ctx.save(); ctx.globalAlpha = 1 - e.spawn / 0.6; ctx.translate(e.x, e.y); ctx.scale(1 - e.spawn * 0.6, 1 - e.spawn * 0.6); ctx.translate(-e.x, -e.y); e.def.draw(ctx, e); ctx.restore(); return; }
      if (!e.boss && e.flash > 0) { ctx.save(); ctx.filter = 'brightness(2.4)'; e.def.draw(ctx, e); ctx.restore(); } else e.def.draw(ctx, e);
      if (g.freezeTimer > 0) { ctx.save(); ctx.globalAlpha = 0.35; ellipse(ctx, e.x, e.y - (e.z || 0), e.r + 4, e.r + 4, '#9fd7ff', '#fff', 1); ctx.restore(); }
    } });
  }
  list.push({ y: g.player.y, f: () => drawPlayer(ctx, g) });
  for (const t of g.player.tears) list.push({ y: t.y, f: () => drawTear(ctx, t, g.player) });
  list.sort((a, b) => a.y - b.y); for (const it of list) it.f();
  for (const o of g.player.orbitals) if (o.x !== undefined) { const im = ICON.egg; ctx.drawImage(im, o.x - 9, o.y - 11, 18, 18 * im.height / im.width); }
  for (const s of room.eShots) drawEShot(ctx, s);
  for (const f of g.effects) drawFx(ctx, f);
  for (const t of g.texts) { ctx.font = `14px ${FONT}`; ctx.textAlign = 'center'; ctx.globalAlpha = 1 - t.t / 1.2; ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.strokeText(t.s, t.x, t.y - t.t * 20); ctx.fillStyle = t.color; ctx.fillText(t.s, t.x, t.y - t.t * 20); ctx.globalAlpha = 1; }
  for (const b of g.bubbles) drawBubble(ctx, b);
}

// ---------------- HUD ----------------
export function drawHUD(ctx, g) {
  const p = g.player;
  // 액티브
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.roundRect(4, 4, 34, 34, 5); ctx.fill();
  if (p.active) { const it = ITEMS[p.active]; const ic = ICON[p.active]; const s = 28; ctx.drawImage(ic, 7, 6 + (s - s * ic.height / ic.width) / 2, s, s * ic.height / ic.width);
    const full = p.charge >= it.charge; ctx.fillStyle = '#111'; ctx.fillRect(39, 5, 6, 32); for (let i = 0; i < it.charge; i++) { const h = 32 / it.charge; ctx.fillStyle = i < p.charge ? (full ? '#ffe36b' : '#e8e8e8') : '#333'; ctx.fillRect(40, 5 + 32 - (i + 1) * h + 1, 4, h - 2); } }
  // 하트
  const hx = 50, hy = 13; let i = 0;
  for (let k = 0; k < p.maxHearts / 2; k++, i++) { const filled = p.hearts - k * 2; drawHeart(ctx, hx + (i % 8) * 15, hy + Math.floor(i / 8) * 14, 14, filled >= 1 ? '#e0242e' : null, filled === 1); }
  for (let k = 0; k < Math.ceil(p.soul / 2); k++, i++) { const half = p.soul - k * 2 === 1; drawHeart(ctx, hx + (i % 8) * 15, hy + Math.floor(i / 8) * 14, 14, '#6a8ae8', half); }
  // 소모품
  ctx.font = `13px ${FONT}`; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
  const row = (y, draw, n) => { draw(); ctx.strokeText(String(n).padStart(2, '0'), 20, y + 5); ctx.fillStyle = '#fff'; ctx.fillText(String(n).padStart(2, '0'), 20, y + 5); };
  row(54, () => drawCoin(ctx, 11, 54, 0), p.coins); row(74, () => drawBomb(ctx, 11, 76, 0.7), p.bombs); row(94, () => drawKey(ctx, 11, 94, 0.8), p.keys);
  drawMinimap(ctx, g);
  // 보스 체력
  const bossParts = g.room.enemies.filter(e => e.boss);
  if (g.room.type === 'boss' && bossParts.length) {
    let hp = 0, max = 0; for (const e of bossParts) { hp += Math.max(0, e.hp); max += e.maxHp; }
    if (g.bossId === 'donggyu') { const b = bossParts[0].brain; max = b.face.maxHp + b.hands.reduce((a, h) => a + h.maxHp, 0); hp = Math.max(0, b.face.hp) + b.hands.reduce((a, h) => a + Math.max(0, h.dead ? 0 : h.hp), 0); }
    if (g.bossId === 'twin') max = bossParts[0].brain.list.reduce((a, e) => a + e.maxHp, 0);
    const bw = 260, bx = W / 2 - bw / 2, by = H - 22;
    ctx.fillStyle = '#000'; ctx.fillRect(bx - 2, by - 2, bw + 4, 12); ctx.fillStyle = '#3a0a0a'; ctx.fillRect(bx, by, bw, 8); ctx.fillStyle = '#d02030'; ctx.fillRect(bx, by, bw * hp / max, 8);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(bx, by, bw * hp / max, 3);
    ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.strokeText(BOSS_TITLES[g.bossId], W / 2, by - 4); ctx.fillStyle = '#fff'; ctx.fillText(BOSS_TITLES[g.bossId], W / 2, by - 4);
  }
  // 아이템 배너
  if (g.banner) {
    const a = Math.min(1, g.banner.t * 2, (3 - g.banner.t) * 4); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(240,230,210,.92)'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W / 2 - 150, 52, 300, 52, 6); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#1a1013'; ctx.font = `24px ${FONT}`; ctx.fillText(g.banner.name, W / 2, 79); ctx.font = `13px ${FONT}`; ctx.fillStyle = '#4a3a30'; ctx.fillText(g.banner.desc, W / 2, 97); ctx.globalAlpha = 1;
  }
  if (g.floorBanner) {
    const fb = g.floorBanner; const a = Math.min(1, fb.t, (3.2 - fb.t) * 3); ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, H / 2 - 34, W, 56); ctx.font = `30px ${FONT}`; ctx.fillStyle = FLOORS[fb.idx].special ? '#ffe36b' : '#fff'; ctx.fillText(fb.name, W / 2, H / 2 + 2);
    ctx.font = `12px ${FONT}`; ctx.fillStyle = '#ccc'; ctx.fillText(`챕터 ${FLOORS[fb.idx].chapter} · ${fb.idx + 1}층`, W / 2, H / 2 + 17); ctx.globalAlpha = 1;
  }
  if (g.freezeTimer > 0) { ctx.fillStyle = `rgba(150,210,255,${0.12 + Math.sin(g.time * 8) * 0.04})`; ctx.fillRect(0, 0, W, H); }
}

const MM = { cw: 11, ch: 7, gap: 2 };
function drawMinimap(ctx, g) {
  const rooms = [...g.dungeon.rooms.values()]; const vis = rooms.filter(r => r.seen || r.visited);
  const minX = Math.min(...vis.map(r => r.gx)), maxX = Math.max(...vis.map(r => r.gx)), minY = Math.min(...vis.map(r => r.gy)), maxY = Math.max(...vis.map(r => r.gy));
  const sx = MM.cw + MM.gap, sy = MM.ch + MM.gap; const w = (maxX - minX + 1) * sx, h = (maxY - minY + 1) * sy;
  const ox = W - 8 - w, oy = 6;
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(ox - 4, oy - 3, w + 6, h + 4);
  for (const r of vis) {
    const x = ox + (r.gx - minX) * sx, y = oy + (r.gy - minY) * sy;
    ctx.fillStyle = r === g.room ? '#ffffff' : r.visited ? '#9a9a9a' : '#4a4a4a'; ctx.fillRect(x, y, MM.cw, MM.ch);
    const icon = { boss: '#d02030', treasure: '#f2c43a', treasure2: '#f2c43a', shop: '#4ad06a', secret: '#a060ff' }[r.type];
    if (icon && (r.seen || r.visited)) { ctx.fillStyle = icon; ctx.fillRect(x + 3, y + 1.5, MM.cw - 6, MM.ch - 3); }
  }
}

// 이전 화면 스냅샷 위에 새 방을 미끄러지듯 그리기 위한 오프셋
export function transOffset(g) {
  if (!g.trans) return null; const k = Math.min(1, g.trans.t / 0.28); const e = 1 - Math.pow(1 - k, 3);
  const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[g.trans.dir];
  return { ox: -d[0] * W * e, oy: -d[1] * H * e, nx: d[0] * W * (1 - e), ny: d[1] * H * (1 - e) };
}
