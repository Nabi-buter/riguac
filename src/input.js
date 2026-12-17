// 키보드 / 게임패드 / 터치 입력
const keys = new Set();
const pressed = new Set();
export const touch = { enabled: false, move: { x: 0, y: 0 }, shoot: { x: 0, y: 0 }, sticks: {}, buttons: {} };

addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

let padPrev = {};
function pad() {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const g of gps) if (g && g.connected) return g;
  return null;
}

export const input = {
  down: c => keys.has(c),
  hit(c) { return pressed.has(c); },
  // 이동 벡터
  move() {
    let x = 0, y = 0;
    if (keys.has('KeyA')) x--; if (keys.has('KeyD')) x++;
    if (keys.has('KeyW')) y--; if (keys.has('KeyS')) y++;
    const g = pad();
    if (g) { const ax = g.axes[0], ay = g.axes[1]; if (Math.hypot(ax, ay) > 0.25) { x = ax; y = ay; } }
    if (touch.enabled && (touch.move.x || touch.move.y)) { x = touch.move.x; y = touch.move.y; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  },
  // 발사 방향 (아이작처럼 4방향 우선)
  shoot() {
    let x = 0, y = 0;
    if (keys.has('ArrowLeft')) x--; if (keys.has('ArrowRight')) x++;
    if (keys.has('ArrowUp')) y--; if (keys.has('ArrowDown')) y++;
    const g = pad();
    if (g) {
      const ax = g.axes[2] || 0, ay = g.axes[3] || 0;
      if (Math.hypot(ax, ay) > 0.4) { if (Math.abs(ax) > Math.abs(ay)) x = Math.sign(ax); else y = Math.sign(ay); }
      if (g.buttons[0]?.pressed) y = 1; if (g.buttons[3]?.pressed) y = -1;
      if (g.buttons[2]?.pressed) x = -1; if (g.buttons[1]?.pressed) x = 1;
    }
    if (touch.enabled && (touch.shoot.x || touch.shoot.y)) {
      if (Math.abs(touch.shoot.x) > Math.abs(touch.shoot.y)) { x = Math.sign(touch.shoot.x); y = 0; } else { y = Math.sign(touch.shoot.y); x = 0; }
    }
    if (x && y) y = 0; // 대각선 키 동시 입력 시 가로 우선
    return { x, y };
  },
  bomb() { return pressed.has('KeyE') || this._padHit(5) || touch.buttons.bomb === 1; },
  active() { return pressed.has('Space') || pressed.has('KeyQ') || this._padHit(4) || touch.buttons.active === 1; },
  pause() { return pressed.has('Escape') || pressed.has('KeyP') || this._padHit(9) || touch.buttons.pause === 1; },
  confirm() { return pressed.has('Enter') || pressed.has('Space') || this._padHit(0) || touch.buttons.tap === 1; },
  anyKey() { return pressed.size > 0 || this._padHit(0) || this._padHit(9) || touch.buttons.tap === 1; },
  _padHit(i) { const g = pad(); if (!g) return false; return !!(g.buttons[i]?.pressed && !padPrev[i]); },
  endFrame() {
    pressed.clear();
    const g = pad(); padPrev = {}; if (g) g.buttons.forEach((b, i) => padPrev[i] = b.pressed);
    for (const k in touch.buttons) if (touch.buttons[k] === 1) touch.buttons[k] = 2;
  },
};

// ---------- 터치 컨트롤 ----------
export function setupTouch(root) {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (!isTouch) return;
  touch.enabled = true;
  root.classList.add('touch');
  const ids = {};
  const R = 55;
  function stickEl(side) {
    const base = document.createElement('div'); base.className = 'stick ' + side; base.style.display = 'none';
    const knob = document.createElement('div'); knob.className = 'knob'; base.appendChild(knob); root.appendChild(base);
    return { base, knob };
  }
  const sticks = { move: stickEl('left'), shoot: stickEl('right') };
  function btn(name, label) {
    const b = document.createElement('div'); b.className = 'tbtn ' + name; b.textContent = label; root.appendChild(b);
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); touch.buttons[name] = 1; }, { passive: false });
    b.addEventListener('touchend', e => { e.preventDefault(); e.stopPropagation(); touch.buttons[name] = 0; }, { passive: false });
  }
  btn('bomb', '💣'); btn('active', '★'); btn('pause', 'II');
  root.addEventListener('touchstart', e => {
    e.preventDefault();
    touch.buttons.tap = 1;
    for (const t of e.changedTouches) {
      const side = t.clientX < innerWidth / 2 ? 'move' : 'shoot';
      if (Object.values(ids).some(v => v.side === side)) continue;
      ids[t.identifier] = { side, ox: t.clientX, oy: t.clientY };
      const s = sticks[side]; s.base.style.display = 'block';
      s.base.style.left = (t.clientX - R) + 'px'; s.base.style.top = (t.clientY - R) + 'px'; s.knob.style.transform = 'translate(0px,0px)';
    }
  }, { passive: false });
  root.addEventListener('touchmove', e => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      const d = ids[t.identifier]; if (!d) continue;
      let dx = t.clientX - d.ox, dy = t.clientY - d.oy; const l = Math.hypot(dx, dy);
      if (l > R) { dx = dx / l * R; dy = dy / l * R; }
      sticks[d.side].knob.style.transform = `translate(${dx}px,${dy}px)`;
      const v = l < 10 ? { x: 0, y: 0 } : { x: dx / R, y: dy / R };
      touch[d.side] = v;
    }
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      const d = ids[t.identifier]; if (!d) continue;
      touch[d.side] = { x: 0, y: 0 }; sticks[d.side].base.style.display = 'none'; delete ids[t.identifier];
    }
    touch.buttons.tap = 0;
  };
  root.addEventListener('touchend', end); root.addEventListener('touchcancel', end);
}
