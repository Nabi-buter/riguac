// 공용 상수 & 유틸
export const T = 40;            // 타일 크기
export const COLS = 13, ROWS = 7; // 방 내부 타일 수
export const OX = 40, OY = 40;  // 방 내부 시작 좌표
export const W = 600, H = 360;  // 화면(논리) 크기
export const RX0 = OX, RY0 = OY, RX1 = OX + COLS * T, RY1 = OY + ROWS * T;
export const DT = 1 / 60;

export const TILE = { EMPTY: 0, ROCK: 1, PIT: 2, SPIKE: 3, CRATE: 4, METAL: 5, WALL: 6, TINTED: 7, POT: 8 };
export const SOLID = new Set([TILE.ROCK, TILE.PIT, TILE.CRATE, TILE.METAL, TILE.WALL, TILE.TINTED, TILE.POT]);
export const BLOCKS_SHOT = new Set([TILE.ROCK, TILE.CRATE, TILE.METAL, TILE.WALL, TILE.TINTED, TILE.POT]);

export const DIRS = {
  up: { dx: 0, dy: -1 }, down: { dx: 0, dy: 1 }, left: { dx: -1, dy: 0 }, right: { dx: 1, dy: 0 },
};
export const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function angleTo(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
export function tileCenter(c, r) { return { x: OX + c * T + T / 2, y: OY + r * T + T / 2 }; }
export function toTile(x, y) { return { c: Math.floor((x - OX) / T), r: Math.floor((y - OY) / T) }; }

// 시드 기반 난수
export function makeRng(seed) {
  let s = seed >>> 0;
  const f = () => {
    s |= 0; s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p;
  f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  f.range = (a, b) => a + f() * (b - a);
  return f;
}
// 전투용 난수(시드와 무관)
export const R = makeRng((Math.random() * 1e9) | 0);

// 원 vs 사각형 충돌: 밀어낼 벡터 반환
export function circleRectPush(cx, cy, r, rx, ry, rw, rh) {
  const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
  let dx = cx - nx, dy = cy - ny; const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return null;
  if (d2 === 0) { // 중심이 사각형 내부
    const l = cx - rx, rr = rx + rw - cx, t = cy - ry, b = ry + rh - cy; const m = Math.min(l, rr, t, b);
    if (m === l) return { x: -(l + r), y: 0 }; if (m === rr) return { x: rr + r, y: 0 };
    if (m === t) return { x: 0, y: -(t + r) }; return { x: 0, y: b + r };
  }
  const d = Math.sqrt(d2); const p = r - d; return { x: dx / d * p, y: dy / d * p };
}
