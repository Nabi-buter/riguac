// ===== 층 구성 & 맵 생성 =====
import { COLS, ROWS, TILE, SOLID, makeRng } from './util.js';

// 층 정보 (이름/순서 수정 가능)
export const FLOORS = [
  { name: '학교 지하창고 I', chapter: 1, theme: 'basement', music: 'basement', bossPool: ['kingblob', 'flyqueen'], rooms: [7, 9],
    enemies: ['fly', 'fly', 'hornet', 'blob', 'gaper', 'spitter', 'spider', 'hopper'] },
  // ★ 첫 번째 챕터 보스 전에 추가된 새 스테이지
  { name: '★ 동규의 교실', chapter: 1, theme: 'classroom', music: 'classroom', bossPool: ['donggyu'], rooms: [8, 10], special: true,
    enemies: ['fly', 'hornet', 'gaper', 'spitter', 'spider', 'hopper', 'charger', 'bloater'] },
  { name: '학교 지하창고 II', chapter: 1, theme: 'basement', music: 'basement', bossPool: ['kingblob', 'flyqueen'], rooms: [9, 11], chapterBoss: true,
    enemies: ['hornet', 'blob', 'gaper', 'spitter', 'spider', 'hopper', 'charger', 'bloater', 'splitter', 'turret'] },
  { name: '하수도 I', chapter: 2, theme: 'sewer', music: 'sewer', bossPool: ['worm', 'twin'], rooms: [10, 12],
    enemies: ['hornet', 'gaper', 'charger', 'bloater', 'splitter', 'turret', 'ghost', 'fatspit', 'spider'] },
  { name: '하수도 II', chapter: 2, theme: 'sewer', music: 'sewer', bossPool: ['worm', 'twin'], rooms: [11, 13], chapterBoss: true,
    enemies: ['hornet', 'gaper', 'charger', 'bloater', 'splitter', 'turret', 'ghost', 'fatspit', 'hopper'] },
  { name: '심연', chapter: 3, theme: 'abyss', music: 'abyss', bossPool: ['eye'], rooms: [12, 14], final: true,
    enemies: ['hornet', 'ghost', 'fatspit', 'splitter', 'turret', 'charger', 'bloater', 'gaper', 'spider'] },
];

export const THEMES = {
  basement: { floor: '#6b4f3a', floor2: '#5a412f', wall: '#4a3426', wallTop: '#2e2018', rock: '#8a8580', rock2: '#6a6560', dark: 'rgba(10,4,0,', accent: '#3a2a20' },
  classroom: { floor: '#7d8a6a', floor2: '#6c7a5c', wall: '#5a6b74', wallTop: '#3a4650', rock: '#8a6a4a', rock2: '#6a4e34', dark: 'rgba(4,8,10,', accent: '#4a5a40', desk: true },
  sewer: { floor: '#3f5a52', floor2: '#344c45', wall: '#2c403b', wallTop: '#1a2825', rock: '#6a7a72', rock2: '#4f5e57', dark: 'rgba(0,8,6,', accent: '#22332e' },
  abyss: { floor: '#4a1e24', floor2: '#3c171c', wall: '#30101a', wallTop: '#1a060c', rock: '#5a3a40', rock2: '#40262c', dark: 'rgba(8,0,2,', accent: '#2a0a10' },
};

// 방 배치 템플릿 13x7 — . 빈칸 # 바위 o 항아리 p 구덩이 ^ 가시 m 쇠블록 t 색바위(폭탄시 보상) e 몬스터
const L = [
`.............
..e.......e..
.............
......e......
.............
..e.......e..
.............`,
`.............
.##.......##.
.#..e...e..#.
.............
.#..e...e..#.
.##.......##.
.............`,
`.............
.....###.....
..e..#.#..e..
.............
..e..#.#..e..
.....###.....
.............`,
`.............
.e.#.....#.e.
...#.....#...
.............
...#.....#...
.e.#.....#.e.
.............`,
`.............
..ppp...ppp..
..p.....e.p..
......e......
..p.e.....p..
..ppp...ppp..
.............`,
`.............
.o.........o.
....e...e....
.............
....e...e....
.o.........o.
.............`,
`......t......
.....#.#.....
....#.e.#....
..e.......e..
....#.e.#....
.....#.#.....
.............`,
`.............
.^^.......^^.
.^...e.e...^.
.............
.^...e.e...^.
.^^.......^^.
.............`,
`.............
.mm..e.e..mm.
.............
.....ooo.....
.............
.mm..e.e..mm.
.............`,
`.............
.............
...#######...
...e.....e...
...#######...
.............
.............`,
`.............
.e...#.#...e.
.....#.#.....
.###.....###.
.....#.#.....
.e...#.#...e.
.............`,
`.............
.............
..e.o.o.o.e..
.............
..e.o.o.o.e..
.............
.............`,
`.............
...p.....p...
..ppp.e.ppp..
.............
..ppp.e.ppp..
...p.....p...
.............`,
`.............
.#.#.#.#.#.#.
.............
.e.e.....e.e.
.............
.#.#.#.#.#.#.
.............`,
`.............
.....e.e.....
.#.........#.
.##..ttt..##.
.#.........#.
.....e.e.....
.............`,
`.............
.ee.......ee.
.............
.............
.............
.ee.......ee.
.............`,
`.............
...o.....o...
.o.........o.
....e.e.e....
.o.........o.
...o.....o...
.............`,
`.............
.##^^...^^##.
.#..e...e..#.
.............
.#..e...e..#.
.##^^...^^##.
.............`,
];
const EMPTY = `.............\n.............\n.............\n.............\n.............\n.............\n.............`;
const CHAR = { '.': TILE.EMPTY, '#': TILE.ROCK, 'o': TILE.POT, 'p': TILE.PIT, '^': TILE.SPIKE, 'm': TILE.METAL, 't': TILE.TINTED, 'e': TILE.EMPTY };
const DOOR_CELLS = { up: [6, 0], down: [6, 6], left: [0, 3], right: [12, 3] };

function parse(tpl, rng) {
  const rows = tpl.trim().split('\n').map(r => r.trim());
  const flipX = rng.chance(0.5), flipY = rng.chance(0.5);
  const tiles = [], slots = [];
  for (let r = 0; r < ROWS; r++) { tiles.push([]); for (let c = 0; c < COLS; c++) {
    const ch = rows[flipY ? ROWS - 1 - r : r][flipX ? COLS - 1 - c : c];
    tiles[r].push(CHAR[ch] ?? 0); if (ch === 'e') slots.push({ c, r });
  } }
  return { tiles, slots };
}

function connected(tiles) {
  // 모든 문 칸과 빈 칸들이 서로 이어지는지 확인
  const free = (c, r) => !SOLID.has(tiles[r][c]);
  const start = DOOR_CELLS.up; const seen = new Set([start.join()]); const q = [start];
  while (q.length) { const [c, r] = q.pop(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue; const k = nc + ',' + nr; if (!seen.has(k) && free(nc, nr)) { seen.add(k); q.push([nc, nr]); } } }
  for (const d of Object.values(DOOR_CELLS)) if (!seen.has(d.join())) return false;
  let total = 0; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (free(c, r)) total++;
  return seen.size >= total - 2; // 거의 모든 빈 칸 도달
}

function clearDoors(tiles) {
  for (const [c, r] of Object.values(DOOR_CELLS)) { tiles[r][c] = TILE.EMPTY; }
  tiles[1][6] = tiles[1][6] === TILE.SPIKE ? TILE.EMPTY : tiles[1][6]; tiles[5][6] = tiles[5][6] === TILE.SPIKE ? TILE.EMPTY : tiles[5][6];
  tiles[3][1] = tiles[3][1] === TILE.SPIKE ? TILE.EMPTY : tiles[3][1]; tiles[3][11] = tiles[3][11] === TILE.SPIKE ? TILE.EMPTY : tiles[3][11];
}

export function emptyTiles() { return parse(EMPTY, makeRng(1)).tiles; }

function makeLayout(rng, floor) {
  for (let tries = 0; tries < 12; tries++) {
    const { tiles, slots } = parse(rng.pick(L), rng); clearDoors(tiles);
    if (!connected(tiles)) continue;
    // 몬스터 배정: 방마다 1~2종으로 통일감
    const pool = floor.enemies; const a = rng.pick(pool), b = rng.pick(pool);
    let use = slots.slice(); if (use.length > 6) use = rng.shuffle(use).slice(0, 6);
    if (use.length === 0) { const free = []; for (let r = 1; r < ROWS - 1; r++) for (let c = 2; c < COLS - 2; c++) if (tiles[r][c] === 0) free.push({ c, r }); use = rng.shuffle(free).slice(0, rng.int(3, 5)); }
    const enemies = use.map((s, i) => ({ type: ['turret'].includes(i % 2 ? b : a) && rng.chance(0.5) ? 'spitter' : (i % 2 ? b : a), c: s.c, r: s.r }));
    // 파리류는 무리로
    for (const e of enemies) if (e.type === 'fly' && rng.chance(0.5)) enemies.push({ type: 'fly', c: e.c, r: e.r, ox: 12 });
    return { tiles, enemies };
  }
  return { tiles: emptyTiles(), enemies: [{ type: rng.pick(floor.enemies), c: 6, r: 3 }] };
}

export function generateFloor(floorIdx, seed, prevBosses = []) {
  const floor = FLOORS[floorIdx]; const rng = makeRng(seed + floorIdx * 7919);
  const GW = 9, GH = 8, sx = 4, sy = 4;
  let grid, cells, dead;
  for (let attempt = 0; attempt < 200; attempt++) {
    const target = rng.int(floor.rooms[0], floor.rooms[1]);
    grid = new Map(); const key = (x, y) => x + ',' + y; grid.set(key(sx, sy), { gx: sx, gy: sy }); cells = [[sx, sy]];
    const q = [[sx, sy]];
    const nCount = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => grid.has(key(x + dx, y + dy))).length;
    let guard = 0;
    while (q.length && cells.length < target && guard++ < 500) {
      const [x, y] = q.shift();
      for (const [dx, dy] of rng.shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
        if (grid.has(key(nx, ny)) || cells.length >= target) continue;
        if (nCount(nx, ny) > 1) continue; if (rng.chance(0.5)) continue;
        grid.set(key(nx, ny), { gx: nx, gy: ny }); cells.push([nx, ny]); q.push([nx, ny]);
      }
      if (!q.length && cells.length < target) q.push(rng.pick(cells));
    }
    if (cells.length < target) continue;
    dead = cells.filter(([x, y]) => !(x === sx && y === sy) && nCount(x, y) === 1);
    if (dead.length >= 3) break;
  }
  // 거리 계산(BFS)
  const key = (x, y) => x + ',' + y; const distM = new Map([[key(sx, sy), 0]]); const q = [[sx, sy]];
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + dx, y + dy); if (grid.has(k) && !distM.has(k)) { distM.set(k, distM.get(key(x, y)) + 1); q.push([x + dx, y + dy]); } } }
  dead.sort((a, b) => distM.get(key(...b)) - distM.get(key(...a)));
  let pool = floor.bossPool.filter(b => !prevBosses.includes(b)); if (!pool.length) pool = floor.bossPool;
  const bossId = rng.pick(pool);
  // 동규 방은 위쪽 벽에 얼굴이 있으므로 위쪽 문이 없는 막다른 방을 고른다
  let bi = 0;
  if (bossId === 'donggyu') { const k = dead.findIndex(([x, y]) => !grid.has(key(x, y - 1))); if (k >= 0) bi = k; }
  const bossCell = dead[bi]; const rest = rng.shuffle(dead.filter((_, i) => i !== bi));
  const rooms = new Map();
  for (const [x, y] of cells) rooms.set(key(x, y), { gx: x, gy: y, type: 'normal', doors: {}, visited: false, seen: false, cleared: false, pickups: [], pedestals: [], dist: distM.get(key(x, y)) });
  rooms.get(key(sx, sy)).type = 'start'; rooms.get(key(...bossCell)).type = 'boss';
  rooms.get(key(...rest[0])).type = 'treasure'; rooms.get(key(...rest[1])).type = 'shop';
  if (rest[2] && rng.chance(0.4)) rooms.get(key(...rest[2])).type = 'treasure2';
  // 비밀방
  let best = null, bestN = 0;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (grid.has(key(x, y))) continue; let n = 0, bad = false;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const r = rooms.get(key(x + dx, y + dy)); if (r) { if (r.type === 'boss') bad = true; n++; } }
    if (!bad && n > bestN || (n === bestN && n > 0 && rng.chance(0.3) && !bad)) { best = [x, y]; bestN = n; }
  }
  if (best && bestN >= 2) rooms.set(key(...best), { gx: best[0], gy: best[1], type: 'secret', doors: {}, visited: false, seen: false, cleared: true, pickups: [], pedestals: [] });
  // 문 연결
  const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }; const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  for (const r of rooms.values()) for (const [d, [dx, dy]] of Object.entries(D)) {
    const o = rooms.get(key(r.gx + dx, r.gy + dy)); if (!o) continue;
    const secret = r.type === 'secret' || o.type === 'secret';
    const locked = (o.type === 'shop' && floorIdx > 0) || ((o.type === 'treasure' || o.type === 'treasure2') && floorIdx > 0);
    r.doors[d] = { to: o, hidden: secret, locked: locked && !secret, kind: o.type === 'normal' || o.type === 'start' ? r.type : o.type };
  }
  // 방 내용
  for (const r of rooms.values()) {
    if (r.type === 'normal') { const lay = makeLayout(rng, floor); r.tiles = lay.tiles; r.spawn = lay.enemies; }
    else { r.tiles = emptyTiles(); r.spawn = []; if (r.type !== 'boss') r.cleared = true; }
    if (r.type === 'start' || r.type === 'treasure' || r.type === 'treasure2' || r.type === 'shop' || r.type === 'secret') r.cleared = true;
  }
  return { floor, rooms, start: rooms.get(key(sx, sy)), bossId, rng, key };
}
