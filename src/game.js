// ===== 게임 핵심 로직 =====
import { T, COLS, ROWS, OX, OY, W, H, RX0, RY0, RX1, RY1, TILE, SOLID, BLOCKS_SHOT, R, clamp, dist, angleTo, tileCenter, toTile, circleRectPush, OPP } from './util.js';
import { ENEMIES, makeEnemy } from './enemies.js';
import { BOSS_DEFS, BOSS_TITLES, spawnBoss, DONGGYU_LINES } from './bosses.js';
import { ITEMS, poolOf } from './items.js';
import { FLOORS, generateFloor } from './dungeon.js';
import { sfx, playMusic } from './audio.js';

const DOOR_POS = { up: { x: W / 2, y: OY }, down: { x: W / 2, y: RY1 }, left: { x: OX, y: OY + ROWS * T / 2 }, right: { x: RX1, y: OY + ROWS * T / 2 } };
export { DOOR_POS };

export function newPlayer() {
  return {
    x: W / 2, y: H / 2 + 20, vx: 0, vy: 0, r: 11, face: 'down', t: 0, walkT: 0,
    maxHearts: 6, hearts: 6, soul: 0, coins: 0, bombs: 1, keys: 0,
    stats: { damage: 3.5, dmgMult: 1, tears: 0, tearMult: 1, shotSpeed: 1, range: 1, speed: 1, luck: 0 },
    items: [], active: null, charge: 0, cool: 0, iframes: 0, iframeBonus: 0, knockback: 0,
    homing: false, piercing: false, spectral: false, flight: false, multishot: 1, tearScale: 1, tearColor: null, tearAlpha: 1, tearStyle: null,
    orbitals: [], hold: null, shootDir: null, recoil: 0, dead: false, killer: '', mapReveal: false,
  };
}
export function pStats(p) {
  const s = p.stats;
  return {
    damage: Math.max(0.5, s.damage * s.dmgMult),
    rate: clamp((2.5 + s.tears * 0.85) * s.tearMult, 1, 9),
    shotSpeed: 290 * clamp(s.shotSpeed, 0.6, 2.2),
    range: 220 * clamp(s.range, 0.5, 3),
    speed: 135 * clamp(s.speed, 0.5, 2),
    luck: s.luck,
  };
}

export class Game {
  constructor() { this.state = 'title'; this.effects = []; this.texts = []; this.shakeAmt = 0; this.flashC = null; this.flashT = 0; this.freezeTimer = 0; this.time = 0; this.banner = null; this.bubbles = []; }

  // ---------------- 런 시작 ----------------
  newRun(seed = (Math.random() * 1e9) | 0) {
    this.seed = seed; this.player = newPlayer(); this.floorIdx = 0; this.seenItems = new Set(); this.usedBosses = [];
    this.runTime = 0; this.kills = 0;
    this.loadFloor(0);
  }
  loadFloor(idx) {
    this.floorIdx = idx; this.dungeon = generateFloor(idx, this.seed, this.usedBosses); this.usedBosses.push(this.dungeon.bossId);
    const p = this.player; p.x = W / 2; p.y = H / 2 + 20;
    this.enterRoom(this.dungeon.start, null);
    if (p.mapReveal) this.revealMap();
    this.floorBanner = { t: 3.2, name: this.dungeon.floor.name, idx };
    playMusic(this.dungeon.floor.music);
  }
  revealMap() { if (!this.dungeon) return; for (const r of this.dungeon.rooms.values()) if (r.type !== 'secret') r.seen = true; }

  get floor() { return FLOORS[this.floorIdx]; }

  // ---------------- 방 ----------------
  enterRoom(room, fromDir) {
    this.room = room; room.visited = true; room.seen = true;
    for (const d of Object.values(room.doors)) if (!d.hidden) d.to.seen = true;
    room.enemies = []; room.eShots = []; room.tears = []; room.bombs = room.bombs || []; room.bombs.length = 0; this.effects = []; this.bubbles = [];
    const p = this.player;
    if (fromDir) { const d = DOOR_POS[OPP[fromDir]]; const inward = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[OPP[fromDir]];
      p.x = d.x + inward[0] * 34; p.y = d.y + inward[1] * 30 + (OPP[fromDir] === 'up' ? 4 : 0); }
    p.tears = [];
    if (!room.cleared) {
      if (room.type === 'boss') this.startBoss(room);
      else for (const s of room.spawn) { const c = tileCenter(s.c, s.r); const e = makeEnemy(s.type, c.x + (s.ox || 0), c.y, this.floorIdx); e.def = ENEMIES[s.type]; room.enemies.push(e); }
      // 문 앞에 바로 적이 붙지 않게
      for (const e of room.enemies) if (!e.boss && dist(e, p) < 70) { const a = angleTo(p, e); e.x = clamp(p.x + Math.cos(a) * 80, RX0 + 20, RX1 - 20); e.y = clamp(p.y + Math.sin(a) * 80, RY0 + 20, RY1 - 20); }
      if (room.enemies.length) sfx('door');
    }
    if (room.type === 'treasure' || room.type === 'treasure2') this.stockTreasure(room);
    if (room.type === 'shop') this.stockShop(room);
    if (room.type === 'secret') this.stockSecret(room);
    if (room.type === 'boss' && room.cleared) playMusic(this.floor.music);
    this.computeFlow(true);
  }
  startBoss(room) {
    const id = this.dungeon.bossId;
    if (id === 'donggyu') { for (let c = 0; c < COLS; c++) room.tiles[0][c] = TILE.WALL; }
    const parts = spawnBoss(id, this); for (const e of parts) { e.def = BOSS_DEFS[e.type]; room.enemies.push(e); }
    this.bossIntro = { t: 2.4, id }; this.bossId = id;
    playMusic(id === 'donggyu' ? 'donggyu' : 'boss'); sfx('boss');
    if (id === 'donggyu') setTimeout(() => { const f = room.enemies.find(e => e.part === 'face'); if (f) this.bubble(f, DONGGYU_LINES.intro, 2.4); }, 2300);
  }
  pickItem(pool) {
    let ids = poolOf(pool).filter(id => !this.seenItems.has(id)); if (!ids.length) ids = poolOf('treasure').filter(id => !this.seenItems.has(id));
    if (!ids.length) return null; const id = R.pick(ids); this.seenItems.add(id); return id;
  }
  stockTreasure(room) { if (room.stocked) return; room.stocked = true; const id = this.pickItem('treasure'); if (id) room.pedestals.push({ x: W / 2, y: OY + 3 * T + 20, item: id }); }
  stockShop(room) {
    if (room.stocked) return; room.stocked = true; const y = OY + 3 * T + 20;
    const a = this.pickItem('shop'), b = this.pickItem('shop');
    if (a) room.pedestals.push({ x: W / 2 - 80, y, item: a, price: 15 });
    if (b) room.pedestals.push({ x: W / 2 + 80, y, item: b, price: 15 });
    const kinds = R.shuffle([['heart', 3], ['bomb', 5], ['key', 5], ['soul', 5], ['bomb', 5]]).slice(0, 3);
    kinds.forEach(([k, pr], i) => room.pickups.push(this.mkPickup(k, W / 2 - 60 + i * 60, y + 70, pr)));
  }
  stockSecret(room) {
    if (room.stocked) return; room.stocked = true;
    if (R.chance(0.5)) { const id = this.pickItem('treasure'); if (id) { room.pedestals.push({ x: W / 2, y: H / 2, item: id }); return; } }
    for (let i = 0; i < 6; i++) room.pickups.push(this.mkPickup(R.pick(['coin', 'coin', 'coin', 'bomb', 'key', 'soul']), W / 2 + R.range(-60, 60), H / 2 + R.range(-30, 30)));
  }

  // ---------------- 픽업 ----------------
  mkPickup(type, x, y, price = 0) { return { type, x, y, vx: 0, vy: 0, price, t: R() * 5, z: 0 }; }
  dropPickup(type, x, y, burst = true) {
    const pk = this.mkPickup(type, x, y); if (burst) { const a = R() * Math.PI * 2; pk.vx = Math.cos(a) * 90; pk.vy = Math.sin(a) * 90; }
    this.room.pickups.push(pk); return pk;
  }
  randomDrop(x, y) {
    const r = R(); const t = r < 0.4 ? 'coin' : r < 0.62 ? (R.chance(0.5) ? 'heart' : 'halfheart') : r < 0.74 ? 'bomb' : r < 0.86 ? 'key' : r < 0.93 ? 'chest' : 'soul';
    this.dropPickup(t, x, y);
  }

  // ---------------- 공용 API (몬스터/보스가 사용) ----------------
  enemyShot(x, y, vx, vy, o = {}) { this.room.eShots.push({ x, y, vx, vy, r: o.r || 5, color: o.color || '#c0202a', life: 6, dmg: o.dmg || this.dmgUnit() }); }
  spawnEnemy(type, x, y, o = {}) { const e = makeEnemy(type, clamp(x, RX0 + 12, RX1 - 12), clamp(y, RY0 + 12, RY1 - 12), this.floorIdx, o); e.def = ENEMIES[type]; this.room.enemies.push(e); return e; }
  shake(n) { this.shakeAmt = Math.max(this.shakeAmt, n); }
  flash(c, t) { this.flashC = c; this.flashT = t; this.flashT0 = t; }
  bubble(e, text, t = 1.6) { this.bubbles = this.bubbles.filter(b => b.e !== e); this.bubbles.push({ e, text, t }); }
  dmgUnit() { return this.floorIdx >= 3 ? 2 : 1; }
  hurtPlayerArea(x, y, r, dmg) { const p = this.player; if (Math.hypot(p.x - x, p.y - y) < r + p.r) this.hurtPlayer(Math.max(dmg, this.dmgUnit()), this.bossName()); }
  bossName() { return BOSS_TITLES[this.bossId] || '보스'; }
  dust(x, y, n) { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = R.range(20, 90); this.effects.push({ k: 'dust', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5, t: 0, life: R.range(0.4, 0.8), r: R.range(3, 7) }); } }
  gore(x, y, n, color = '#9a1020') { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, s = R.range(40, 160); this.effects.push({ k: 'gib', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 10, vz: R.range(60, 160), t: 0, life: R.range(0.5, 1), r: R.range(2, 4.5), color }); }
    this.room.stains = this.room.stains || []; if (this.room.stains.length < 40) this.room.stains.push({ x: x + R.range(-6, 6), y: y + R.range(-4, 8), r: R.range(6, 13), color }); }
  text(x, y, s, color = '#fff') { this.texts.push({ x, y, s, color, t: 0 }); }

  // ---------------- 타일/충돌 ----------------
  tileAt(c, r) { if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return TILE.WALL; return this.room.tiles[r][c]; }
  solidFor(e, tile) {
    if (tile === TILE.WALL) return true;
    if (e.flying || e.spectral) return false;
    return SOLID.has(tile);
  }
  moveBody(e, dx, dy, isPlayer = false) {
    e.bonked = false;
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6) || 1;
    for (let i = 0; i < steps; i++) {
      e.x += dx / steps; e.y += dy / steps;
      const { c, r } = toTile(e.x, e.y);
      for (let rr = r - 1; rr <= r + 1; rr++) for (let cc = c - 1; cc <= c + 1; cc++) {
        if (cc < 0 || rr < 0 || cc >= COLS || rr >= ROWS) continue;
        if (!this.solidFor(e, this.room.tiles[rr][cc])) continue;
        const push = circleRectPush(e.x, e.y, e.r * (isPlayer ? 0.9 : 0.8), OX + cc * T, OY + rr * T, T, T);
        if (push) { e.x += push.x; e.y += push.y; e.bonked = true; }
      }
    }
    // 방 경계
    let x0 = RX0 + e.r, x1 = RX1 - e.r, y0 = RY0 + e.r * 0.6, y1 = RY1 - e.r * 0.4;
    if (isPlayer) {
      const open = this.doorsOpen();
      for (const [d, door] of Object.entries(this.room.doors)) {
        if (door.hidden || door.locked || !open) continue; const dp = DOOR_POS[d];
        if ((d === 'up' || d === 'down') && Math.abs(e.x - dp.x) < 16) { if (d === 'up') y0 = RY0 - 30; else y1 = RY1 + 30; }
        if ((d === 'left' || d === 'right') && Math.abs(e.y - dp.y) < 16) { if (d === 'left') x0 = RX0 - 30; else x1 = RX1 + 30; }
      }
      // 문 통로 안에서는 옆으로 못 빠지게
      if (e.y < RY0 || e.y > RY1) { x0 = Math.max(x0, W / 2 - 16); x1 = Math.min(x1, W / 2 + 16); }
      if (e.x < RX0 || e.x > RX1) { y0 = Math.max(y0, DOOR_POS.left.y - 16); y1 = Math.min(y1, DOOR_POS.left.y + 16); }
    }
    if (e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) e.bonked = true;
    e.x = clamp(e.x, x0, x1); e.y = clamp(e.y, y0, y1);
  }
  lineClear(a, b) {
    const d = dist(a, b); const n = Math.ceil(d / 10);
    for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n; const { c, r } = toTile(x, y); if (SOLID.has(this.tileAt(c, r))) return false; }
    return true;
  }
  computeFlow(force) {
    this.flowT = (this.flowT || 0) - 1; if (!force && this.flowT > 0) return; this.flowT = 10;
    const p = this.player; const s = toTile(p.x, p.y); const D = []; for (let r = 0; r < ROWS; r++) D.push(new Array(COLS).fill(1e9));
    const sc = clamp(s.c, 0, COLS - 1), sr = clamp(s.r, 0, ROWS - 1); D[sr][sc] = 0; const q = [[sc, sr]];
    while (q.length) { const [c, r] = q.shift(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue; if (SOLID.has(this.room.tiles[nr][nc]) || D[nr][nc] <= D[r][c] + 1) continue; D[nr][nc] = D[r][c] + 1; q.push([nc, nr]); } }
    this.flow = D;
  }
  pathDir(e) {
    const p = this.player;
    if (e.flying || this.lineClear(e, p)) { const a = angleTo(e, p); return { x: Math.cos(a), y: Math.sin(a) }; }
    const { c, r } = toTile(e.x, e.y); let best = null, bd = this.flow?.[r]?.[c] ?? 1e9;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = this.flow?.[r + dr]?.[c + dc]; if (v !== undefined && v < bd) { bd = v; best = [c + dc, r + dr]; } }
    if (!best) { const a = angleTo(e, p); return { x: Math.cos(a), y: Math.sin(a) }; }
    const t = tileCenter(best[0], best[1]); const a = angleTo(e, t); return { x: Math.cos(a), y: Math.sin(a) };
  }
  doorsOpen() { return this.room.enemies.length === 0 || this.room.cleared; }

  // ---------------- 플레이어 ----------------
  hurtPlayer(n, by = '') {
    const p = this.player; if (p.iframes > 0 || p.dead || this.state !== 'play') return;
    while (n > 0) { if (p.soul > 0) p.soul--; else p.hearts--; n--; }
    p.iframes = 1.0 + p.iframeBonus; this.shake(6); sfx('hurt'); this.flash('#c00000', 0.18); this.gore(p.x, p.y, 6);
    if (p.hearts <= 0 && p.soul <= 0) { p.hearts = 0; p.dead = true; p.killer = by; this.state = 'dying'; this.dieT = 0; sfx('death'); playMusic(null); }
  }
  firePlayerTear(dx, dy, o = {}) {
    const p = this.player; const st = pStats(p);
    const sp = st.shotSpeed; let vx = dx * sp + p.vx * 0.3, vy = dy * sp + p.vy * 0.3;
    p.tears.push({ x: p.x + dx * 6, y: p.y + dy * 4, vx, vy, h: 18, dmg: st.damage * (o.dmgMult || 1), life: st.range / sp, t: 0, r: 5 * p.tearScale * (o.scale || 1), hit: new Set() });
  }
  shoot(dir) {
    const p = this.player; const n = p.multishot;
    if (n === 1) this.firePlayerTear(dir.x, dir.y);
    else { const base = Math.atan2(dir.y, dir.x); for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.16; this.firePlayerTear(Math.cos(a), Math.sin(a)); } }
    sfx('shoot'); p.recoil = 0.1;
  }
  updatePlayer(dt) {
    const p = this.player; const st = pStats(p); p.t += dt;
    if (p.hold) { p.hold.t -= dt; p.vx = p.vy = 0; if (p.hold.t <= 0) p.hold = null; return; }
    const mv = this.input.move();
    const acc = 14; p.vx += (mv.x * st.speed - p.vx) * Math.min(1, acc * dt); p.vy += (mv.y * st.speed - p.vy) * Math.min(1, acc * dt);
    const moving = Math.hypot(p.vx, p.vy) > 15;
    if (moving) p.walkT += dt;
    const flyer = p.flight; p.flying = flyer;
    this.moveBody(p, p.vx * dt, p.vy * dt, true);
    // 방향/사격
    const sd = this.input.shoot(); p.cool -= dt; p.recoil = Math.max(0, p.recoil - dt);
    if (sd.x || sd.y) { p.face = sd.x < 0 ? 'left' : sd.x > 0 ? 'right' : sd.y < 0 ? 'up' : 'down'; if (p.cool <= 0) { p.cool = 1 / st.rate; this.shoot(sd); } }
    else if (moving) { if (Math.abs(mv.x) > Math.abs(mv.y)) p.face = mv.x < 0 ? 'left' : 'right'; else if (mv.y) p.face = mv.y < 0 ? 'up' : 'down'; }
    p.iframes = Math.max(0, p.iframes - dt);
    // 가시
    if (!p.flight) { const { c, r } = toTile(p.x, p.y + 6); if (this.tileAt(c, r) === TILE.SPIKE) this.hurtPlayer(1, '가시'); }
    // 폭탄
    if (this.input.bomb() && p.bombs > 0) { p.bombs--; this.room.bombs.push({ x: p.x, y: p.y + 4, t: 1.5 }); sfx('fuse'); }
    // 액티브
    if (this.input.active() && p.active) {
      const it = ITEMS[p.active];
      if (p.charge >= it.charge) { if (it.use(p, this) !== false) { p.charge = 0; sfx('active'); this.text(p.x, p.y - 40, it.name + '!', '#ffe36b'); } }
      else sfx('tink');
    }
    // 오비탈 (알)
    for (const [i, o] of p.orbitals.entries()) {
      o.a = p.t * 2.6 + i * Math.PI * 2 / p.orbitals.length; o.x = p.x + Math.cos(o.a) * 30; o.y = p.y - 8 + Math.sin(o.a) * 30;
      for (const s of this.room.eShots) if (Math.hypot(s.x - o.x, s.y - o.y) < s.r + 8) s.dead = true;
      o.cd = Math.max(0, (o.cd || 0) - dt);
      if (o.cd <= 0) for (const e of this.room.enemies) if (!e.invuln && Math.hypot(e.x - o.x, e.y - e.z - o.y) < e.r + 8) { this.damageEnemy(e, 4, 0, 0); o.cd = 0.25; break; }
    }
    // 문 통과
    if (p.y < RY0 - 14) this.goDoor('up'); else if (p.y > RY1 + 14) this.goDoor('down');
    else if (p.x < RX0 - 14) this.goDoor('left'); else if (p.x > RX1 + 14) this.goDoor('right');
    // 잠긴 문 열기
    for (const [d, door] of Object.entries(this.room.doors)) {
      if (!door.locked || door.hidden || !this.doorsOpen()) continue; const dp = DOOR_POS[d];
      if (Math.hypot(p.x - dp.x, p.y - dp.y) < 34) {
        if (p.keys > 0) { p.keys--; door.locked = false; const back = door.to.doors[OPP[d]]; if (back) back.locked = false; sfx('unlock'); }
        else if (!this.lockMsgT || this.time - this.lockMsgT > 1.5) { this.lockMsgT = this.time; this.text(dp.x, dp.y + 30, '열쇠가 필요해', '#ffd'); }
      }
    }
  }
  goDoor(dir) {
    const door = this.room.doors[dir]; if (!door) return;
    this.trans = { dir, t: 0, from: this.room }; this.onTransition && this.onTransition(dir);
    this.enterRoom(door.to, dir);
    sfx('door');
  }

  // ---------------- 피해 처리 ----------------
  damageEnemy(e, dmg, kx, ky) {
    if (e.dead) return;
    if (e.invuln) { sfx('tink'); return; }
    e.hp -= dmg; e.flash = 0.12; sfx('hit');
    if (!e.boss && !e.still) { const kb = (1 + this.player.knockback) * 60 / (e.weight || 1); e.kx = (e.kx || 0) + kx * kb; e.ky = (e.ky || 0) + ky * kb; }
    if (e.hp <= 0) this.killEnemy(e);
  }
  killEnemy(e) {
    if (e.dead) return; e.dead = true; this.kills++;
    sfx('die'); this.gore(e.x, e.y - (e.z || 0), e.boss ? 30 : 10, e.type === 'ghost' ? '#cfd8ea' : e.type === 'dg_hand' ? '#e9c9b8' : '#9a1020');
    if (e.boss) this.shake(8);
    e.def.onDeath && e.def.onDeath(e, this);
  }

  // ---------------- 갱신 ----------------
  update(dt) {
    this.time += dt;
    if (this.state !== 'play' && this.state !== 'dying') return;
    this.runTime += dt;
    if (this.floorBanner) { this.floorBanner.t -= dt; if (this.floorBanner.t <= 0) this.floorBanner = null; }
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    if (this.bossIntro) { this.bossIntro.t -= dt; if (this.bossIntro.t <= 0) this.bossIntro = null; else return; }
    if (this.trans) { this.trans.t += dt; if (this.trans.t > 0.28) this.trans = null; }
    if (this.state === 'dying') { this.dieT += dt; this.updateFx(dt); if (this.dieT > 2.2) { this.state = 'dead'; this.onDeath && this.onDeath(); } return; }
    const room = this.room, p = this.player;
    this.updatePlayer(dt);
    if (this.room !== room) return; // 방 이동함
    this.computeFlow(false);
    const frozen = this.freezeTimer > 0; this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    // 몬스터
    for (const e of room.enemies) {
      e.flash = Math.max(0, e.flash - dt);
      if (e.spawn > 0) { e.spawn -= dt; continue; }
      if (frozen) continue;
      const ox = e.x, oy = e.y;
      e.def.update.call(e.def, e, this, dt);
      if (!e.boss) {
        e.kx = (e.kx || 0) * 0.86; e.ky = (e.ky || 0) * 0.86;
        if (!e.still) this.moveBody(e, (e.vx + e.kx) * dt, (e.vy + e.ky) * dt);
      } else if (e.vx || e.vy) { this.moveBody(e, e.vx * dt, e.vy * dt); }
      // 접촉 피해
      if (!e.noContact && (e.z || 0) < 14 && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 2) this.hurtPlayer(this.dmgUnit() * (e.boss ? 1 : 1), e.def.name);
    }
    // 몬스터끼리 살짝 밀어내기
    const en = room.enemies; for (let i = 0; i < en.length; i++) for (let j = i + 1; j < en.length; j++) { const a = en[i], b = en[j]; if (a.boss || b.boss) continue; const d = Math.hypot(a.x - b.x, a.y - b.y), m = (a.r + b.r) * 0.8; if (d < m && d > 0.01) { const k = (m - d) / d * 0.25; a.x += (a.x - b.x) * k; a.y += (a.y - b.y) * k; b.x -= (a.x - b.x) * k; b.y -= (a.y - b.y) * k; } }
    room.enemies = room.enemies.filter(e => !e.dead);
    // 클리어
    if (!room.cleared && room.enemies.length === 0) this.clearRoom(room);
    this.updateTears(dt);
    if (!frozen) this.updateEShots(dt);
    this.updateBombs(dt);
    this.updatePickups(dt);
    this.updateFx(dt);
  }
  clearRoom(room) {
    room.cleared = true; sfx('doorOpen'); room.eShots.length = 0;
    const p = this.player; if (p.active && p.charge < ITEMS[p.active].charge) { p.charge++; }
    if (room.type === 'boss') {
      sfx('fanfare'); playMusic(this.floor.music);
      if (this.floor.final) { this.victoryT = 3; this.bossDefeated = true; }
      else {
        const id = this.pickItem('boss') || this.pickItem('treasure');
        if (id) room.pedestals.push({ x: W / 2, y: OY + 2 * T, item: id });
        room.trapdoor = { x: W / 2, y: OY + 5 * T };
        this.dropPickup('heart', W / 2 + 60, OY + 3 * T); if (this.bossId === 'donggyu') this.dropPickup('soul', W / 2 - 60, OY + 3 * T);
        if (p.active) p.charge = Math.min(ITEMS[p.active].charge, p.charge + 1);
      }
      if (this.bossId === 'donggyu') { for (let c = 0; c < COLS; c++) room.tiles[0][c] = TILE.EMPTY; }
      return;
    }
    sfx('clear');
    const luck = pStats(p).luck;
    if (R() < 0.33 + luck * 0.04) {
      // 빈 칸 근처 중앙에 보상
      let best = { x: W / 2, y: H / 2 };
      for (let k = 0; k < 20; k++) { const c = R.int(3, 9), r = R.int(2, 4); if (room.tiles[r][c] === TILE.EMPTY) { best = tileCenter(c, r); break; } }
      this.randomDrop(best.x, best.y);
    }
  }
  updateTears(dt) {
    const p = this.player, room = this.room;
    for (const t of p.tears) {
      t.t += dt;
      if (p.homing && room.enemies.length) { let tg = null, bd = 160; for (const e of room.enemies) { if (e.invuln || e.spawn > 0) continue; const d = Math.hypot(e.x - t.x, e.y - t.y); if (d < bd) { bd = d; tg = e; } }
        if (tg) { const sp = Math.hypot(t.vx, t.vy); const a = Math.atan2(t.vy, t.vx); const b = Math.atan2(tg.y - t.y, tg.x - t.x); let da = b - a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; const na = a + clamp(da, -5 * dt, 5 * dt); t.vx = Math.cos(na) * sp; t.vy = Math.sin(na) * sp; } }
      t.x += t.vx * dt; t.y += t.vy * dt;
      const remain = t.life - t.t; if (remain < 0.15) t.h -= 120 * dt;
      if (t.h <= 0) { this.splash(t); continue; }
      // 벽
      if (t.x < RX0 - 4 || t.x > RX1 + 4 || t.y < RY0 - 4 || t.y > RY1 + 4) { this.splash(t); continue; }
      // 타일
      const { c, r } = toTile(t.x, t.y); const tile = this.tileAt(c, r);
      if (tile === TILE.WALL || (!p.spectral && BLOCKS_SHOT.has(tile))) {
        if (tile === TILE.POT || tile === TILE.CRATE) this.hitPot(c, r);
        this.splash(t); continue;
      }
      // 몬스터
      for (const e of room.enemies) {
        if (e.dead || e.spawn > 0 || t.hit.has(e)) continue;
        if ((e.z || 0) > 30 && !e.invuln) continue;
        const ey = e.y - (e.z || 0) * (e.part ? 1 : 0.5);
        if (Math.hypot(e.x - t.x, ey - t.y) < e.r + t.r) {
          const sp = Math.hypot(t.vx, t.vy) || 1; this.damageEnemy(e, t.dmg, t.vx / sp, t.vy / sp); t.hit.add(e);
          if (!p.piercing || e.invuln) { this.splash(t); break; }
        }
      }
    }
    p.tears = p.tears.filter(t => !t.dead);
  }
  splash(t) { t.dead = true; sfx('splat'); for (let i = 0; i < 5; i++) { const a = R() * Math.PI * 2; this.effects.push({ k: 'drop', x: t.x, y: t.y - t.h, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, t: 0, life: 0.25, r: 2, color: this.player.tearColor || '#8ccfff' }); } }
  hitPot(c, r) {
    const room = this.room; room.potHp = room.potHp || {}; const k = c + ',' + r; room.potHp[k] = (room.potHp[k] ?? 3) - 1;
    if (room.potHp[k] <= 0) { room.tiles[r][c] = TILE.EMPTY; const cc = tileCenter(c, r); this.dust(cc.x, cc.y, 8); sfx('die'); this.debris(cc.x, cc.y, '#a0603a'); if (R() < 0.3) this.randomDrop(cc.x, cc.y); this.computeFlow(true); }
  }
  debris(x, y, color) { for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, s = R.range(40, 130); this.effects.push({ k: 'gib', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 8, vz: R.range(60, 150), t: 0, life: 0.8, r: R.range(2, 4), color }); } }
  updateEShots(dt) {
    const p = this.player;
    for (const s of this.room.eShots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0 || s.x < RX0 - 6 || s.x > RX1 + 6 || s.y < RY0 - 10 || s.y > RY1 + 6) { s.dead = true; continue; }
      const { c, r } = toTile(s.x, s.y); const tl = this.tileAt(c, r); if (BLOCKS_SHOT.has(tl) && tl !== TILE.WALL) { s.dead = true; this.effects.push({ k: 'drop', x: s.x, y: s.y, vx: 0, vy: 0, t: 0, life: 0.2, r: 4, color: s.color }); continue; }
      if (Math.hypot(s.x - p.x, s.y - (p.y - 10)) < s.r + 9) { s.dead = true; this.hurtPlayer(s.dmg, this.room.type === 'boss' ? this.bossName() : '적의 탄환'); }
    }
    this.room.eShots = this.room.eShots.filter(s => !s.dead);
  }
  updateBombs(dt) {
    for (const b of this.room.bombs) { b.t -= dt; if (b.t <= 0) { b.dead = true; this.explode(b.x, b.y); } else if (Math.random() < 0.1) sfx('fuse'); }
    this.room.bombs = this.room.bombs.filter(b => !b.dead);
  }
  explode(x, y) {
    const RAD = 62; sfx('explode'); this.shake(12); this.flash('#fff2c0', 0.12);
    this.effects.push({ k: 'boom', x, y, t: 0, life: 0.45 }); this.dust(x, y, 18);
    const room = this.room; room.scorch = room.scorch || []; room.scorch.push({ x, y });
    for (const e of room.enemies) if (Math.hypot(e.x - x, e.y - y) < RAD + e.r && !(e.z > 60)) { const a = angleTo({ x, y }, e); this.damageEnemy(e, 60, Math.cos(a) * 2, Math.sin(a) * 2); }
    const p = this.player; if (Math.hypot(p.x - x, p.y - y) < RAD) this.hurtPlayer(2, '자기 폭탄');
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = room.tiles[r][c]; const cc = tileCenter(c, r); if (Math.hypot(cc.x - x, cc.y - y) > RAD + 8) continue;
      if (t === TILE.ROCK || t === TILE.POT || t === TILE.CRATE || t === TILE.TINTED) {
        room.tiles[r][c] = TILE.EMPTY; this.debris(cc.x, cc.y, t === TILE.POT ? '#a0603a' : '#8a8580');
        if (t === TILE.TINTED) { this.dropPickup('soul', cc.x, cc.y); this.dropPickup(R.pick(['bomb', 'key', 'coin']), cc.x, cc.y); sfx('secret'); }
        else if (t === TILE.POT && R() < 0.3) this.randomDrop(cc.x, cc.y);
      }
    }
    this.computeFlow(true);
    // 비밀 문
    for (const [d, door] of Object.entries(room.doors)) { if (!door.hidden) continue; const dp = DOOR_POS[d]; if (Math.hypot(dp.x - x, dp.y - y) < RAD + 30) { door.hidden = false; const back = door.to.doors[OPP[d]]; if (back) back.hidden = false; door.to.seen = true; sfx('secret'); this.text(dp.x, dp.y + 30, '비밀 방!', '#ffe36b'); } }
    // 픽업 밀기
    for (const pk of room.pickups) { const d = Math.hypot(pk.x - x, pk.y - y); if (d < RAD + 20 && !pk.price) { const a = angleTo({ x, y }, pk); pk.vx += Math.cos(a) * 200; pk.vy += Math.sin(a) * 200; } }
  }
  updatePickups(dt) {
    const p = this.player, room = this.room;
    for (const pk of room.pickups) {
      pk.t += dt;
      if (pk.vx || pk.vy) { this.moveBody(Object.assign(pk, { r: 7 }), pk.vx * dt, pk.vy * dt); pk.vx *= 0.9; pk.vy *= 0.9; if (Math.abs(pk.vx) < 2 && Math.abs(pk.vy) < 2) pk.vx = pk.vy = 0; }
      if (pk.t < 0.3 && !pk.price) continue;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) > 18) continue;
      if (pk.price && p.coins < pk.price) continue;
      if (this.collect(pk)) { pk.dead = true; if (pk.price) { p.coins -= pk.price; sfx('coin'); } }
    }
    room.pickups = room.pickups.filter(pk => !pk.dead);
    // 받침대 아이템
    for (const ped of room.pedestals) {
      const near = Math.hypot(ped.x - p.x, ped.y + 6 - p.y) < 22;
      if (ped.block) { if (!near) ped.block = false; continue; }
      if (!ped.item || !near || p.hold) continue;
      if (ped.price && p.coins < ped.price) continue;
      if (ped.price) { p.coins -= ped.price; ped.price = 0; }
      this.giveItem(ped.item, ped);
    }
    // 트랩도어
    if (room.trapdoor && Math.hypot(room.trapdoor.x - p.x, room.trapdoor.y - p.y) < 16 && !p.hold) { room.trapdoor = null; this.nextFloor(); }
  }
  collect(pk) {
    const p = this.player;
    switch (pk.type) {
      case 'coin': if (p.coins >= 99) return false; p.coins++; sfx('coin'); return true;
      case 'heart': if (p.hearts >= p.maxHearts) return false; p.hearts = Math.min(p.maxHearts, p.hearts + 2); sfx('heart'); return true;
      case 'halfheart': if (p.hearts >= p.maxHearts) return false; p.hearts = Math.min(p.maxHearts, p.hearts + 1); sfx('heart'); return true;
      case 'soul': if (p.maxHearts + p.soul >= 24) return false; p.soul += 2; sfx('heart'); return true;
      case 'bomb': if (p.bombs >= 99) return false; p.bombs++; sfx('pickup'); return true;
      case 'key': if (p.keys >= 99) return false; p.keys++; sfx('key'); return true;
      case 'chest': { sfx('unlock'); const n = R.int(2, 4); for (let i = 0; i < n; i++) this.randomDrop(pk.x, pk.y); if (R() < 0.08) { const id = this.pickItem('treasure'); if (id) this.room.pedestals.push({ x: pk.x, y: pk.y, item: id }); } return true; }
    }
    return false;
  }
  giveItem(id, ped) {
    const p = this.player; const it = ITEMS[id];
    if (it.type === 'active') { const old = p.active; p.active = id; p.charge = it.charge; ped.item = old; ped.block = true; }
    else { ped.item = null; ped.shopTaken = true; p.items.push(id); it.apply(p, this); }
    p.hold = { id, t: 1.0 }; this.banner = { name: it.name, desc: it.desc, t: 3 }; sfx('item');
    p.hearts = Math.min(p.hearts, p.maxHearts); p.maxHearts = Math.min(24, p.maxHearts);
    if (p.maxHearts + p.soul > 24) p.soul = 24 - p.maxHearts;
  }
  nextFloor() {
    if (this.floorIdx + 1 >= FLOORS.length) return;
    this.state = 'floorTrans'; this.ftT = 0; sfx('jump');
  }
  updateFx(dt) {
    for (const f of this.effects) { f.t += dt; if (f.k === 'gib') { f.vz -= 500 * dt; f.z = Math.max(0, f.z + f.vz * dt); if (f.z <= 0) { f.vx *= 0.8; f.vy *= 0.8; } } f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt; }
    this.effects = this.effects.filter(f => f.t < f.life);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < 1.2);
    for (const b of this.bubbles) b.t -= dt; this.bubbles = this.bubbles.filter(b => b.t > 0);
    this.shakeAmt *= 0.86; if (this.flashT > 0) this.flashT -= dt;
    if (this.victoryT !== undefined && this.victoryT > 0) { this.victoryT -= dt; if (this.victoryT <= 0) { this.state = 'ending'; this.onWin && this.onWin(); } }
  }
}
