// ===== 보스 =====
import { R, dist, angleTo, clamp, OX, OY, RX0, RX1, RY0, RY1, W } from './util.js';
import { IMG, whiteOf, ellipse, eye, shadow } from './art.js';
import { ring } from './enemies.js';
import { sfx } from './audio.js';
const TAU = Math.PI * 2;

// 동규 대사 (자유롭게 수정 가능)
export const DONGGYU_LINES = {
  intro: '리건!!! 내 알 내놔!!!',
  taunt: ['ㅋㅋㅋㅋ', '어딜 도망가', '알 내놔!', '리건!!!', '퍽!', '이리 와!'],
  handLost: ['아야!!', '내 손!!!'],
  angry: '이제 진짜 화났다...',
  death: '으아아아... 내 알...',
};

function boss(type, x, y, hp, r, extra = {}) {
  return { kind: 'enemy', type, boss: true, x, y, vx: 0, vy: 0, r, hp, maxHp: hp, t: 0, flash: 0, spawn: 0, z: 0, dead: false,
    weight: 99, flying: true, still: false, state: 'idle', st: 0, ...extra };
}

// ---------------------------------------------------------------
// 동규 (DONGGYU) : 얼굴은 상단 벽 중앙(공격 불가), 양손으로 공격.
// 양손 파괴 시 얼굴이 내려와 점프하며 턱으로 찍는다.
// ---------------------------------------------------------------
const FACE_HOME = { x: W / 2, y: 60 };
const FACE_SCALE = 0.78, HAND_SCALE = 0.8;
export function spawnDonggyu(g) {
  const m = 1 + g.floorIdx * 0.15;
  const brain = { phase: 1, handsLeft: 2, cd: 1.6, talk: 4, rage: false };
  const face = boss('dg_face', FACE_HOME.x, FACE_HOME.y, 190 * m, 42, { brain, invuln: true, noContact: true, part: 'face', bobT: 0 });
  const fist = boss('dg_hand', OX + 130, OY + 140, 95 * m, 24, { brain, part: 'fist', img: 'donggyu_fist', home: { x: OX + 120, y: OY + 120 }, z: 40, side: -1 });
  const finger = boss('dg_hand', RX1 - 130, OY + 140, 95 * m, 24, { brain, part: 'finger', img: 'donggyu_finger', home: { x: RX1 - 120, y: OY + 120 }, z: 40, side: 1 });
  brain.face = face; brain.hands = [fist, finger];
  return [face, fist, finger];
}
function dgSay(g, e, list) { g.bubble(e, Array.isArray(list) ? R.pick(list) : list, 1.6); }

const DG_FACE = {
  update(e, g, dt) {
    const b = e.brain; e.t += dt; e.bobT += dt;
    if (b.phase === 1) {
      e.x = FACE_HOME.x + Math.sin(e.t * 0.8) * 6; e.y = FACE_HOME.y + Math.sin(e.t * 1.7) * 3;
      b.talk -= dt; if (b.talk <= 0) { b.talk = R.range(4, 7); dgSay(g, e, DONGGYU_LINES.taunt); }
      if (b.handsLeft <= 0) { b.phase = 2; e.state = 'descend'; e.st = 0; dgSay(g, e, DONGGYU_LINES.angry); sfx('roar'); g.shake(10); }
      return;
    }
    // phase 2: 얼굴 강림 & 점프 추적
    const p = g.player;
    if (e.state === 'descend') {
      e.st += dt; const k = Math.min(1, e.st / 1.6);
      e.x = FACE_HOME.x; e.y = FACE_HOME.y + (OY + 150 - FACE_HOME.y) * k; e.z = Math.sin(k * Math.PI) * 40;
      if (k >= 1) { e.state = 'land'; e.st = 0; e.invuln = false; e.noContact = false; e.z = 0; g.shake(12); sfx('slam'); ring(g, e.x, e.y + 20, 12, 150); e.squash = 0.4; e.jumps = 0; }
      return;
    }
    if (e.state === 'idle') { e.st -= dt; if (e.st <= 0) {
      e.jumps = (e.jumps || 0) + 1;
      if (e.jumps % 4 === 0) { e.state = 'bigjump'; e.st = 0; e.invuln = true; e.noContact = true; sfx('jump'); }
      else { e.state = 'hop'; e.st = 0; e.from = { x: e.x, y: e.y }; const a = angleTo(e, p); const d = Math.min(150, dist(e, p));
        e.to = { x: clamp(e.x + Math.cos(a) * d, RX0 + 40, RX1 - 40), y: clamp(e.y + Math.sin(a) * d, RY0 + 40, RY1 - 30) }; sfx('jump'); e.squash = -0.25; }
    } return; }
    if (e.state === 'hop') {
      const dur = e.brain.rage ? 0.6 : 0.75; e.st += dt; const k = Math.min(1, e.st / dur);
      e.x = e.from.x + (e.to.x - e.from.x) * k; e.y = e.from.y + (e.to.y - e.from.y) * k; e.z = Math.sin(k * Math.PI) * 70;
      e.invuln = e.z > 30; e.noContact = e.z > 12;
      if (k >= 1) this.land(e, g, 8);
      return;
    }
    if (e.state === 'bigjump') {
      e.st += dt;
      if (e.st < 0.6) { e.z = (e.st / 0.6) * 420; }
      else if (e.st < 1.8) { e.z = 420; e.x += (p.x - e.x) * Math.min(1, dt * 3); e.y += (clamp(p.y, RY0 + 40, RY1 - 30) - e.y) * Math.min(1, dt * 3); }
      else { e.z = Math.max(0, 420 - (e.st - 1.8) / 0.3 * 420); if (e.z <= 0) this.land(e, g, 16, true); }
      return;
    }
    if (e.state === 'land') { e.st += dt; if (e.st > 0.5) { e.state = 'idle'; e.st = e.brain.rage ? 0.3 : 0.55; } }
  },
  land(e, g, n, big) {
    e.z = 0; e.invuln = false; e.noContact = false; e.state = 'land'; e.st = 0; e.squash = big ? 0.5 : 0.35;
    g.shake(big ? 14 : 7); sfx('slam');
    // 턱 찍기: 착지 지점 근처 피해
    g.hurtPlayerArea(e.x, e.y + 22, big ? 62 : 46, 2);
    ring(g, e.x, e.y + 20, n, big ? 165 : 140, R() * TAU);
    g.dust(e.x, e.y + 28, big ? 26 : 14);
    if (e.hp < e.maxHp * 0.5 && !e.brain.rage) { e.brain.rage = true; }
  },
  draw(ctx, e) {
    const img = IMG.donggyu_face; const b = e.brain;
    e.squash = (e.squash || 0) * 0.85;
    const s = FACE_SCALE * (b.phase === 2 ? 1 : 1);
    const w = img.width * s * (1 + e.squash * 0.5), h = img.height * s * (1 - e.squash * 0.5);
    if (b.phase === 2) shadow(ctx, e.x, e.y + 36, 40 * (1 - Math.min(0.6, e.z / 500)), 12, 0.45);
    const y = e.y - e.z;
    if (e.z > 380) return;
    // 1페이즈: 벽 뒤에서 쳐다보는 느낌으로 살짝 어둡게
    ctx.save();
    const shakeX = b.phase === 1 && e.flash > 0 ? R.range(-2, 2) : 0;
    ctx.drawImage(img, e.x - w / 2 + shakeX, y - h / 2 - (1 - e.squash) * 0 + (h * 0.0), w, h);
    if (e.flash > 0) { ctx.globalAlpha = Math.min(1, e.flash * 6) * 0.7; ctx.drawImage(whiteOf(img), e.x - w / 2, y - h / 2, w, h); }
    if (e.brain.rage && b.phase === 2) { ctx.globalAlpha = 0.18 + Math.sin(e.t * 12) * 0.08; ctx.globalCompositeOperation = 'source-atop'; }
    ctx.restore();
    if (e.brain.rage && b.phase === 2) { // 분노 표시(김)
      ctx.save(); ctx.globalAlpha = 0.6; ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) { const k = (e.t * 1.5 + i / 3) % 1; ctx.beginPath(); ctx.arc(e.x + (i - 1) * 30, y - h / 2 - k * 25, 4 + k * 6, 0, 7); ctx.globalAlpha = 0.5 * (1 - k); ctx.fill(); }
      ctx.restore();
    }
  },
};

const DG_HAND = {
  update(e, g, dt) {
    const b = e.brain; const p = g.player; e.t += dt;
    const fast = b.handsLeft === 1 ? 1.45 : 1;
    switch (e.state) {
      case 'idle': {
        const hx = e.part === 'fist' ? clamp(p.x - 90, RX0 + 40, RX1 - 160) : clamp(p.x + 90, RX0 + 160, RX1 - 40);
        e.x += (hx - e.x) * dt * 1.5; e.y += (e.home.y + Math.sin(e.t * 2 + e.side) * 10 - e.y) * dt * 2;
        e.z += (40 - e.z) * dt * 4; e.st -= dt * fast;
        if (e.st <= 0) this.pick(e, g);
        break;
      }
      case 'track': { // 플레이어 위로 이동 후 내려찍기
        e.st += dt * fast; e.x += (p.x - e.x) * dt * 4.5; e.y += (p.y - 8 - e.y) * dt * 4.5; e.z += (95 - e.z) * dt * 5;
        if (e.st > 1.0) { e.state = 'drop'; e.st = 0; }
        break;
      }
      case 'drop': {
        e.z -= 900 * dt;
        if (e.z <= 0) { e.z = 0; e.state = 'ground'; e.st = 0; g.shake(8); sfx('slam'); g.dust(e.x, e.y + 14, 10);
          g.hurtPlayerArea(e.x, e.y + 6, 34, 1);
          if (b.handsLeft === 1) ring(g, e.x, e.y, 8, 140, R() * TAU); }
        break;
      }
      case 'ground': e.st += dt * fast; if (e.st > 0.9) { e.state = 'idle'; e.st = R.range(0.8, 1.4); } break;
      case 'sweepPrep': { // 주먹: 벽쪽으로 이동 후 가로지르기
        e.st += dt * fast; const tx = e.sdir > 0 ? RX0 + 20 : RX1 - 20;
        e.x += (tx - e.x) * dt * 5; e.y += (p.y - e.y) * dt * 5; e.z += (6 - e.z) * dt * 6;
        if (e.st > 1.0) { e.state = 'sweep'; e.st = 0; sfx('jump'); }
        break;
      }
      case 'sweep': {
        e.x += e.sdir * 430 * dt * fast; e.z = 6;
        if (R.chance(0.3)) g.dust(e.x, e.y + 14, 1);
        if (e.x < RX0 - 10 || e.x > RX1 + 10) { e.x = clamp(e.x, RX0, RX1); e.state = 'idle'; e.st = R.range(0.6, 1.2); g.shake(4); }
        break;
      }
      case 'point': { // 손가락: 조준 사격
        e.st += dt * fast; e.z += (50 - e.z) * dt * 3; e.aimA = angleTo(e, p);
        const shots = b.handsLeft === 1 ? 4 : 3;
        if (e.st > 0.6 && (e.fired || 0) < shots && e.st > 0.6 + (e.fired || 0) * 0.35) {
          e.fired = (e.fired || 0) + 1; const n = 5; for (let i = 0; i < n; i++) { const a = e.aimA + (i - 2) * 0.22; g.enemyShot(e.x, e.y - e.z, Math.cos(a) * 175, Math.sin(a) * 175); }
          sfx('eshoot'); e.recoil = 0.15;
        }
        if (e.st > 0.6 + shots * 0.35 + 0.4) { e.state = 'idle'; e.st = R.range(1, 1.6); e.fired = 0; }
        break;
      }
      case 'spin': { // 손가락: 원형 탄막
        e.st += dt * fast; e.z += (60 - e.z) * dt * 3; e.spinA = (e.spinA || 0) + dt * 9;
        e.sc = (e.sc || 0) - dt; if (e.sc <= 0) { e.sc = 0.13; for (const k of [0, Math.PI]) g.enemyShot(e.x, e.y - e.z, Math.cos(e.spinA + k) * 135, Math.sin(e.spinA + k) * 135); sfx('eshoot'); }
        if (e.st > 1.8) { e.state = 'idle'; e.st = R.range(1, 1.5); }
        break;
      }
    }
    e.recoil = Math.max(0, (e.recoil || 0) - dt);
    e.invuln = false; e.noContact = e.z > 14;
  },
  pick(e, g) {
    const b = e.brain; const other = b.hands.find(h => h !== e && !h.dead);
    // 두 손이 동시에 내려찍지 않도록
    if (other && other.state !== 'idle' && R.chance(0.7)) { e.st = 0.5; return; }
    e.st = 0;
    if (e.part === 'fist') {
      if (R.chance(0.6)) e.state = 'track'; else { e.state = 'sweepPrep'; e.sdir = g.player.x > W / 2 ? 1 : -1; if (R.chance(0.5)) e.sdir *= 1; e.sdir = e.x < W / 2 ? 1 : -1; }
    } else {
      const r = R(); e.state = r < 0.4 ? 'point' : r < 0.7 ? 'track' : 'spin'; e.fired = 0;
    }
  },
  onDeath(e, g) {
    const b = e.brain; b.handsLeft--; g.shake(10); sfx('roar');
    g.bubble(b.face, R.pick(DONGGYU_LINES.handLost), 1.5); g.gore(e.x, e.y - e.z, 18, '#e9c9b8');
  },
  draw(ctx, e) {
    const img = IMG[e.img]; const s = HAND_SCALE; const w = img.width * s, h = img.height * s;
    const sh = 1 - Math.min(0.6, e.z / 160); shadow(ctx, e.x, e.y + 16, 24 * sh, 8 * sh, 0.4);
    let y = e.y - e.z;
    if (e.state === 'track' || (e.state === 'drop')) { // 낙하 지점 표시
      ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(e.t * 20) * 0.1; ctx.strokeStyle = '#ff3030'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y + 16, 26, 9, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.translate(e.x, y);
    if (e.state === 'point') { const a = e.aimA || 0; ctx.rotate(Math.sin(a) * 0.0 + (Math.cos(a) * 0.25)); ctx.translate(-Math.cos(a) * (e.recoil || 0) * 30, -Math.sin(a) * (e.recoil || 0) * 30); }
    if (e.state === 'spin') ctx.rotate(Math.sin(e.spinA * 0.5) * 0.4);
    if (e.state === 'sweep') ctx.rotate(e.sdir * 0.25);
    const sq = e.state === 'ground' ? 1.12 : 1;
    ctx.drawImage(img, -w / 2 * sq, -h / 2 / sq, w * sq, h / sq);
    if (e.flash > 0) { ctx.globalAlpha = Math.min(1, e.flash * 6) * 0.7; ctx.drawImage(whiteOf(img), -w / 2 * sq, -h / 2 / sq, w * sq, h / sq); }
    ctx.restore();
  },
};

// ---------------------------------------------------------------
// 덩어리왕 : 점프 & 착지 탄막, 체력 절반 이하 구더기 소환
// ---------------------------------------------------------------
const KINGBLOB = {
  update(e, g, dt) {
    const p = g.player; e.t += dt; e.st -= dt;
    if (e.state === 'idle') { e.z = 0; e.noContact = false; if (e.st <= 0) {
      const r = R(); if (r < 0.5) { e.state = 'hop'; e.k = 0; e.from = { x: e.x, y: e.y }; const a = angleTo(e, p), d = Math.min(140, dist(e, p)); e.to = { x: clamp(e.x + Math.cos(a) * d, RX0 + 40, RX1 - 40), y: clamp(e.y + Math.sin(a) * d, RY0 + 40, RY1 - 40) }; sfx('jump'); }
      else if (r < 0.8) { e.state = 'spit'; e.st = 0.5; e.puff = 0.5; }
      else { e.state = 'big'; e.k = 0; sfx('jump'); }
    } }
    else if (e.state === 'hop') { e.k += dt / 0.7; e.x = e.from.x + (e.to.x - e.from.x) * Math.min(1, e.k); e.y = e.from.y + (e.to.y - e.from.y) * Math.min(1, e.k); e.z = Math.sin(Math.min(1, e.k) * Math.PI) * 50; e.noContact = e.z > 15;
      if (e.k >= 1) { e.state = 'idle'; e.st = 0.7; g.shake(5); sfx('slam'); ring(g, e.x, e.y, 8, 130, R() * TAU); this.maybeSpawn(e, g); } }
    else if (e.state === 'spit') { if (e.st <= 0) { const a0 = angleTo(e, p); for (let i = -2; i <= 2; i++) g.enemyShot(e.x, e.y, Math.cos(a0 + i * 0.2) * 170, Math.sin(a0 + i * 0.2) * 170, { r: 6 }); sfx('eshoot'); e.state = 'idle'; e.st = 1.0; } }
    else if (e.state === 'big') { e.k += dt; e.noContact = true; if (e.k < 0.5) e.z = e.k / 0.5 * 400; else if (e.k < 1.5) { e.z = 400; e.x += (p.x - e.x) * dt * 3; e.y += (p.y - e.y) * dt * 3; } else { e.z -= 1600 * dt; if (e.z <= 0) { e.z = 0; e.state = 'idle'; e.st = 1.0; g.shake(12); sfx('slam'); g.hurtPlayerArea(e.x, e.y, 50, 1); ring(g, e.x, e.y, 14, 150); this.maybeSpawn(e, g); } } }
    e.invuln = e.z > 40; e.puff = Math.max(0, (e.puff || 0) - dt);
  },
  maybeSpawn(e, g) { if (e.hp < e.maxHp / 2 && g.room.enemies.length < 7 && R.chance(0.5)) for (let i = 0; i < 2; i++) g.spawnEnemy('maggot', e.x + R.range(-20, 20), e.y + R.range(-10, 10), { noDelay: true }); },
  draw(ctx, e) {
    const sh = 1 - Math.min(0.7, e.z / 300); shadow(ctx, e.x, e.y + 26, 36 * sh, 11 * sh, 0.4); if (e.z > 380) return;
    const y = e.y - e.z; const s = Math.sin(e.t * 5) * 0.05 + (e.state === 'hop' && e.z > 5 ? -0.1 : 0); const p = e.puff > 0 ? 0.1 : 0;
    ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2.2)';
    ellipse(ctx, e.x, y, 36 * (1 + s + p), 30 * (1 - s), '#8a4a8a', '#1a1013', 3);
    ellipse(ctx, e.x - 14, y - 14, 8, 5, 'rgba(255,255,255,.25)', null);
    ctx.fillStyle = '#e8c040'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 16, y - 24); for (let i = 0; i < 5; i++) { ctx.lineTo(e.x - 16 + i * 8 + 4, y - 38 + (i % 2) * 0); ctx.lineTo(e.x - 16 + i * 8 + 8, y - 26); } ctx.closePath(); ctx.fill(); ctx.stroke();
    eye(ctx, e.x - 11, y - 6, 6, 0, 0.3); eye(ctx, e.x + 11, y - 6, 6, 0, 0.3);
    ellipse(ctx, e.x, y + 12, 12 * (1 + p * 3), 6 * (1 + p * 4), '#3a0812', '#1a1013', 2); ctx.restore();
  },
};

// ---------------------------------------------------------------
// 파리여왕 : 파리 소환, 나선 탄막, 돌진
// ---------------------------------------------------------------
const FLYQUEEN = {
  update(e, g, dt) {
    const p = g.player; e.t += dt; e.st -= dt;
    if (e.state === 'idle') { const tx = W / 2 + Math.sin(e.t * 0.7) * 160, ty = OY + 90 + Math.sin(e.t * 1.3) * 30; e.x += (tx - e.x) * dt; e.y += (ty - e.y) * dt;
      if (e.st <= 0) { const r = R(); e.k = 0; e.state = r < 0.33 ? 'summon' : r < 0.7 ? 'spiral' : 'dash'; if (e.state === 'dash') { e.dA = angleTo(e, p); sfx('buzz'); } } }
    else if (e.state === 'summon') { e.k += dt; if (e.k > 0.6) { if (g.room.enemies.length < 8) for (let i = 0; i < 3; i++) g.spawnEnemy(R.chance(0.3) ? 'hornet' : 'fly', e.x + R.range(-25, 25), e.y + 20, { noDelay: true }); sfx('buzz'); e.state = 'idle'; e.st = 1.6; } }
    else if (e.state === 'spiral') { e.k += dt; e.sc = (e.sc || 0) - dt; if (e.sc <= 0) { e.sc = 0.1; const a = e.k * 5; for (let i = 0; i < 3; i++) { const b = a + i * TAU / 3; g.enemyShot(e.x, e.y, Math.cos(b) * 125, Math.sin(b) * 125); } sfx('eshoot'); } if (e.k > (e.hp < e.maxHp / 2 ? 2.6 : 1.8)) { e.state = 'idle'; e.st = 1.3; } }
    else if (e.state === 'dash') { e.k += dt; if (e.k < 0.5) { e.x += R.range(-1, 1); } else { e.x += Math.cos(e.dA) * 320 * dt; e.y += Math.sin(e.dA) * 320 * dt;
      if (e.x < RX0 + 30 || e.x > RX1 - 30 || e.y < RY0 + 30 || e.y > RY1 - 30 || e.k > 1.6) { e.x = clamp(e.x, RX0 + 30, RX1 - 30); e.y = clamp(e.y, RY0 + 30, RY1 - 30); g.shake(4); ring(g, e.x, e.y, 6, 120); e.state = 'idle'; e.st = 1.2; } } }
    e.z = 18 + Math.sin(e.t * 4) * 4;
  },
  draw(ctx, e) {
    shadow(ctx, e.x, e.y + 30, 30, 9, 0.35); const y = e.y - e.z; const f = Math.sin(e.t * 45) > 0;
    ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2.2)';
    for (const s of [-1, 1]) { ellipse(ctx, e.x + s * 30, y - 16 - (f ? 4 : 0), 26, 12, 'rgba(225,235,255,.65)', '#1a1013', 2); }
    ellipse(ctx, e.x, y + 10, 24, 22, '#4a3a2a', '#1a1013', 3); for (let i = 0; i < 3; i++) ellipse(ctx, e.x, y + 2 + i * 8, 22 - i * 3, 2, '#d8b040', null);
    ellipse(ctx, e.x, y - 14, 18, 15, '#2a2228', '#1a1013', 3); eye(ctx, e.x - 8, y - 16, 6, 0, 0.3, '#c0202a', '#200'); eye(ctx, e.x + 8, y - 16, 6, 0, 0.3, '#c0202a', '#200');
    ctx.fillStyle = '#f0d050'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - 12, y - 26); ctx.lineTo(e.x - 8, y - 38); ctx.lineTo(e.x - 3, y - 29); ctx.lineTo(e.x, y - 40); ctx.lineTo(e.x + 3, y - 29); ctx.lineTo(e.x + 8, y - 38); ctx.lineTo(e.x + 12, y - 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  },
};

// ---------------------------------------------------------------
// 대왕 지렁이 : 땅속 이동(무적) → 튀어나오며 탄막 → 돌진
// ---------------------------------------------------------------
const WORM = {
  update(e, g, dt) {
    const p = g.player; e.t += dt; e.st -= dt; e.trail = e.trail || [];
    if (e.state === 'idle') { e.state = 'under'; e.st = 2.2; }
    if (e.state === 'under') { e.invuln = true; e.noContact = true; e.z = -1; const a = angleTo(e, p); e.x += Math.cos(a) * 95 * dt; e.y += Math.sin(a) * 95 * dt; if (R.chance(0.4)) g.dust(e.x, e.y + 8, 1);
      if (e.st <= 0 || dist(e, p) < 30) { e.state = 'emerge'; e.st = 0.45; } }
    else if (e.state === 'emerge') { if (e.st <= 0) { e.invuln = false; e.noContact = false; e.z = 0; g.shake(8); sfx('slam'); ring(g, e.x, e.y, e.hp < e.maxHp / 2 ? 14 : 10, 140, R() * TAU); g.hurtPlayerArea(e.x, e.y, 30, 1); e.state = 'up'; e.st = 1.3; } }
    else if (e.state === 'up') { if (e.st <= 0) { if (R.chance(0.5)) { e.state = 'lunge'; e.st = 0.9; e.la = angleTo(e, p); sfx('roar'); } else { e.state = 'spit'; e.st = 1.2; e.n = 0; } } }
    else if (e.state === 'lunge') { e.x += Math.cos(e.la) * 260 * dt; e.y += Math.sin(e.la) * 260 * dt; e.x = clamp(e.x, RX0 + 20, RX1 - 20); e.y = clamp(e.y, RY0 + 20, RY1 - 20); if (e.st <= 0) { e.state = 'under'; e.st = 2; } }
    else if (e.state === 'spit') { e.sc = (e.sc || 0) - dt; if (e.sc <= 0 && e.n < 4) { e.sc = 0.25; e.n++; const a = angleTo(e, p); for (let i = -1; i <= 1; i++) g.enemyShot(e.x, e.y - 30, Math.cos(a + i * 0.15) * 190, Math.sin(a + i * 0.15) * 190); sfx('eshoot'); } if (e.st <= 0) { e.state = 'under'; e.st = 2; } }
  },
  draw(ctx, e) {
    if (e.state === 'under' || e.state === 'emerge') { // 흙더미
      const s = e.state === 'emerge' ? 1.3 + Math.sin(e.t * 40) * 0.1 : 1;
      ellipse(ctx, e.x, e.y + 6, 20 * s, 9 * s, '#5a3e2a', '#2a1a10', 2); for (let i = 0; i < 4; i++) ellipse(ctx, e.x + Math.cos(i * 1.7 + e.t * 5) * 12, e.y + 4 + Math.sin(i * 2.1) * 4, 3, 3, '#7a5a3a', null); return;
    }
    shadow(ctx, e.x, e.y + 8, 22, 7); ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2.2)';
    ellipse(ctx, e.x, e.y + 6, 22, 9, '#5a3e2a', '#2a1a10', 2);
    const segs = 5; for (let i = segs; i >= 0; i--) { const yy = e.y - i * 9; const xx = e.x + Math.sin(e.t * 4 + i * 0.6) * (i * 1.5); ellipse(ctx, xx, yy, 17 - i * 0.6, 11, i % 2 ? '#c4707a' : '#d8848c', '#1a1013', 2); }
    const hy = e.y - segs * 9 - 6, hx = e.x + Math.sin(e.t * 4 + segs * 0.6) * segs * 1.5; ellipse(ctx, hx, hy, 18, 15, '#d8848c', '#1a1013', 3);
    ellipse(ctx, hx, hy + 2, 10, e.state === 'spit' || e.state === 'lunge' ? 9 : 5, '#3a0812', '#1a1013', 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.fillStyle = '#f4ece0'; ctx.beginPath(); ctx.arc(hx + Math.cos(a) * 8, hy + 2 + Math.sin(a) * 6, 1.6, 0, 7); ctx.fill(); }
    eye(ctx, hx - 9, hy - 9, 3.5); eye(ctx, hx + 9, hy - 9, 3.5); ctx.restore();
  },
};

// ---------------------------------------------------------------
// 쌍둥이 침뱉이 : 둘이 번갈아 공격. 한쪽 죽으면 다른 쪽 분노
// ---------------------------------------------------------------
const TWIN = {
  update(e, g, dt) {
    const p = g.player; e.t += dt; e.st -= dt; const mate = e.brain.list.find(o => o !== e && !o.dead); const rage = !mate;
    const a = e.t * 0.6 + e.ph; const cx = mate ? W / 2 : p.x, cy = mate ? OY + 140 : p.y;
    if (e.state === 'idle') { const tx = clamp(cx + Math.cos(a) * 150, RX0 + 30, RX1 - 30), ty = clamp(cy + Math.sin(a) * 80, RY0 + 30, RY1 - 30); e.x += (tx - e.x) * dt * (rage ? 1.6 : 1); e.y += (ty - e.y) * dt * (rage ? 1.6 : 1);
      if (e.st <= 0 && (rage || e.brain.turn === e.idx)) { e.brain.turn = 1 - e.idx; e.state = 'atk'; e.k = 0; e.n = 0; e.puff = 0.3; } }
    else if (e.state === 'atk') { e.k += dt; e.sc = (e.sc || 0) - dt;
      if (e.idx === 0) { if (e.sc <= 0 && e.n < (rage ? 5 : 3)) { e.sc = 0.35; e.n++; const a0 = angleTo(e, p); for (let i = -1; i <= 1; i++) g.enemyShot(e.x, e.y, Math.cos(a0 + i * 0.25) * 170, Math.sin(a0 + i * 0.25) * 170); sfx('eshoot'); e.puff = 0.2; } }
      else if (e.sc <= 0 && e.n < (rage ? 3 : 2)) { e.sc = 0.6; e.n++; ring(g, e.x, e.y, 10, 120, e.n * 0.3); sfx('eshoot'); e.puff = 0.2; }
      if (e.k > 1.6) { e.state = 'idle'; e.st = rage ? 0.6 : 1.4; } }
    e.puff = Math.max(0, (e.puff || 0) - dt); e.z = 8 + Math.sin(e.t * 3 + e.ph) * 3;
  },
  draw(ctx, e) {
    shadow(ctx, e.x, e.y + 24, 22, 7); const y = e.y - e.z; const p = e.puff > 0 ? 1.15 : 1; ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2.2)';
    const col = e.idx === 0 ? '#5a8ac8' : '#c85a8a';
    ellipse(ctx, e.x, y, 24 * p, 22, col, '#1a1013', 3); ellipse(ctx, e.x - 9, y - 10, 6, 4, 'rgba(255,255,255,.3)', null);
    eye(ctx, e.x - 8, y - 6, 5, 0, 0.3); eye(ctx, e.x + 8, y - 6, 5, 0, 0.3); ellipse(ctx, e.x, y + 9, 8 * p, 6 * p, '#2a0810', '#1a1013', 2);
    ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x - 14, y - 16); ctx.lineTo(e.x - 3, y - 11); ctx.moveTo(e.x + 14, y - 16); ctx.lineTo(e.x + 3, y - 11); ctx.stroke(); ctx.restore();
  },
};

// ---------------------------------------------------------------
// 심연의 눈 (최종 보스)
// ---------------------------------------------------------------
const EYE = {
  update(e, g, dt) {
    const p = g.player; e.t += dt; e.st -= dt; const ph2 = e.hp < e.maxHp * 0.5; e.look = angleTo(e, p);
    if (ph2 && !e.ph2) { e.ph2 = true; sfx('roar'); g.shake(12); g.flash('#600010', 0.5); }
    if (e.state === 'idle') { const tx = W / 2 + Math.sin(e.t * 0.5) * 140, ty = OY + 120 + Math.sin(e.t * 0.9) * 40; e.x += (tx - e.x) * dt; e.y += (ty - e.y) * dt;
      if (e.st <= 0) { e.k = 0; e.n = 0; const opts = ph2 ? ['spiral', 'cross', 'rain', 'summon', 'burst'] : ['spiral', 'cross', 'burst', 'summon']; e.state = R.pick(opts); } }
    else if (e.state === 'spiral') { e.k += dt; e.sc = (e.sc || 0) - dt; if (e.sc <= 0) { e.sc = ph2 ? 0.07 : 0.1; const arms = ph2 ? 5 : 4; for (let i = 0; i < arms; i++) { const a = e.k * 2.2 + i * TAU / arms; g.enemyShot(e.x, e.y, Math.cos(a) * 120, Math.sin(a) * 120, { color: '#a030ff' }); } } if (e.k > 2.6) { e.state = 'idle'; e.st = 1.2; } }
    else if (e.state === 'cross') { e.k += dt; e.sc = (e.sc || 0) - dt; if (e.sc <= 0 && e.n < 6) { e.sc = 0.3; e.n++; ring(g, e.x, e.y, ph2 ? 12 : 8, 150, e.n % 2 ? Math.PI / (ph2 ? 12 : 8) : 0, { color: '#ff3060' }); sfx('eshoot'); } if (e.k > 2.2) { e.state = 'idle'; e.st = 1.1; } }
    else if (e.state === 'burst') { e.k += dt; if (e.k > 0.6 && e.n === 0) { e.n = 1; for (let i = 0; i < 14; i++) { const a = e.look + R.range(-0.35, 0.35); const sp = R.range(140, 240); g.enemyShot(e.x, e.y, Math.cos(a) * sp, Math.sin(a) * sp, { color: '#ff3060', r: R.range(4, 7) }); } sfx('roar'); g.shake(5); } if (e.k > 1.4) { e.state = 'idle'; e.st = 0.9; } }
    else if (e.state === 'rain') { e.k += dt; e.sc = (e.sc || 0) - dt; if (e.sc <= 0) { e.sc = 0.09; g.enemyShot(R.range(RX0 + 10, RX1 - 10), RY0 + 2, R.range(-20, 20), R.range(120, 170), { color: '#a030ff' }); } if (e.k > 2.8) { e.state = 'idle'; e.st = 1; } }
    else if (e.state === 'summon') { e.k += dt; if (e.n === 0 && e.k > 0.5) { e.n = 1; if (g.room.enemies.length < 6) for (let i = 0; i < 2; i++) g.spawnEnemy(R.pick(['ghost', 'hornet', 'spider']), e.x + R.range(-60, 60), e.y + 40, { noDelay: true }); sfx('roar'); } if (e.k > 1.2) { e.state = 'idle'; e.st = 1; } }
    e.z = 20 + Math.sin(e.t * 2) * 6;
  },
  draw(ctx, e) {
    shadow(ctx, e.x, e.y + 44, 40, 12, 0.4); const y = e.y - e.z; const R0 = 38;
    ctx.save(); if (e.flash > 0) ctx.filter = 'brightness(2)';
    ctx.strokeStyle = '#4a0a1a'; ctx.lineWidth = 4; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.sin(e.t + i) * 0.2; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * R0, y + Math.sin(a) * R0); ctx.quadraticCurveTo(e.x + Math.cos(a + 0.3) * (R0 + 18), y + Math.sin(a + 0.3) * (R0 + 18), e.x + Math.cos(a + Math.sin(e.t * 2 + i) * 0.4) * (R0 + 30), y + Math.sin(a) * (R0 + 30)); ctx.stroke(); }
    ellipse(ctx, e.x, y, R0, R0, '#efe4dc', '#1a1013', 4);
    ctx.strokeStyle = '#c83040'; ctx.lineWidth = 1.5; for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * R0, y + Math.sin(a) * R0); ctx.lineTo(e.x + Math.cos(a + 0.2) * R0 * 0.6, y + Math.sin(a + 0.2) * R0 * 0.6); ctx.stroke(); }
    const lx = Math.cos(e.look) * 14, ly = Math.sin(e.look) * 14;
    ellipse(ctx, e.x + lx, y + ly, 18, 18, e.ph2 ? '#c01030' : '#7a2ac0', '#1a1013', 2); ellipse(ctx, e.x + lx * 1.15, y + ly * 1.15, 8, 11, '#0a0006', null);
    ellipse(ctx, e.x + lx - 6, y + ly - 7, 4, 3, 'rgba(255,255,255,.8)', null); ctx.restore();
  },
};

export const BOSS_DEFS = {
  dg_face: { name: '동규', ...DG_FACE }, dg_hand: { name: '동규의 손', ...DG_HAND },
  kingblob: { name: '덩어리왕', ...KINGBLOB }, flyqueen: { name: '파리여왕', ...FLYQUEEN }, worm: { name: '대왕 지렁이', ...WORM },
  twin: { name: '쌍둥이 침뱉이', ...TWIN }, eye: { name: '심연의 눈', ...EYE },
};
export const BOSS_TITLES = { donggyu: '동규', kingblob: '덩어리왕', flyqueen: '파리여왕', worm: '대왕 지렁이', twin: '쌍둥이 침뱉이', eye: '심연의 눈' };

export function spawnBoss(id, g) {
  const m = 1 + g.floorIdx * 0.15; const cx = W / 2, cy = OY + 110;
  switch (id) {
    case 'donggyu': return spawnDonggyu(g);
    case 'kingblob': return [boss('kingblob', cx, cy, 240 * m, 30, { flying: false, st: 1.2 })];
    case 'flyqueen': return [boss('flyqueen', cx, cy, 260 * m, 28, { st: 1.2 })];
    case 'worm': return [boss('worm', cx, cy, 330 * m, 24, { st: 1.5 })];
    case 'twin': { const brain = { turn: 0, list: [] }; const a = boss('twin', cx - 100, cy, 180 * m, 22, { brain, idx: 0, ph: 0, st: 1 }), b = boss('twin', cx + 100, cy, 180 * m, 22, { brain, idx: 1, ph: Math.PI, st: 1.6 }); brain.list = [a, b]; return [a, b]; }
    case 'eye': return [boss('eye', cx, cy, 650 * m, 36, { st: 1.5 })];
  }
}
