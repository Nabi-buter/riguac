// 이미지 로딩 + 절차적으로 그리는 그래픽(픽업, 아이템 아이콘, 몬스터 도우미)
export const IMG = {};
const LIST = ['rigun_down', 'rigun_up', 'rigun_left', 'rigun_right', 'donggyu_face', 'donggyu_fist', 'donggyu_finger',
  'item_pad', 'item_egg', 'item_hoodie', 'item_fist', 'item_medicine', 'item_bug'];
export function loadImages() {
  return Promise.all(LIST.map(n => new Promise((res, rej) => {
    const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => rej(new Error('load ' + n)); im.src = `assets/${n}.png`;
  })));
}

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// 흰색 섬광용 실루엣 캐시
const flashCache = new Map();
export function whiteOf(img) {
  let c = flashCache.get(img); if (c) return c;
  c = canvas(img.width, img.height); const x = c.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  flashCache.set(img, c); return c;
}
const tintCache = new Map();
export function tintOf(img, color) {
  const k = img.src + color; let c = tintCache.get(k); if (c) return c;
  c = canvas(img.width, img.height); const x = c.getContext('2d');
  x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  tintCache.set(k, c); return c;
}

// 외곽선 추가 (아이작풍 아이콘 느낌)
export function outlined(src, w = 2, color = '#140e12') {
  const c = canvas(src.width + w * 2, src.height + w * 2); const x = c.getContext('2d');
  const sil = canvas(src.width, src.height); const sx = sil.getContext('2d');
  sx.drawImage(src, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = color; sx.fillRect(0, 0, sil.width, sil.height);
  for (let dx = -w; dx <= w; dx++) for (let dy = -w; dy <= w; dy++) if (dx * dx + dy * dy <= w * w + 1) x.drawImage(sil, w + dx, w + dy);
  x.drawImage(src, w, w); return c;
}

// 그림 함수를 아이콘 캔버스로 (64x64에서 그림, 외곽선)
export function makeIcon(fn, size = 64) {
  const c = canvas(size, size); const x = c.getContext('2d'); x.lineJoin = 'round'; x.lineCap = 'round';
  fn(x, size); return outlined(c, 3);
}

// ---------- 공용 그리기 도우미 ----------
export function ellipse(ctx, x, y, rx, ry, fill, stroke = '#1a1013', lw = 2) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
export function shadow(ctx, x, y, rx, ry = rx * 0.4, a = 0.35) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
export function eye(ctx, x, y, r, lookX = 0, lookY = 0, white = '#f4eee4', pupil = '#120a0a') {
  ellipse(ctx, x, y, r, r * 1.1, white, '#1a1013', 1.5);
  ellipse(ctx, x + lookX * r * 0.4, y + lookY * r * 0.4, r * 0.5, r * 0.55, pupil, null);
}

// ---------- 픽업 그림 ----------
export function drawHeart(ctx, x, y, s, fill, half = false, outline = '#1a1013') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 16, s / 16);
  const path = () => {
    ctx.beginPath(); ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-9, -1, -8, -9, -3.5, -8); ctx.bezierCurveTo(-1.5, -7.5, 0, -6, 0, -4.5);
    ctx.bezierCurveTo(0, -6, 1.5, -7.5, 3.5, -8); ctx.bezierCurveTo(8, -9, 9, -1, 0, 6); ctx.closePath();
  };
  path(); ctx.fillStyle = '#2a1418'; ctx.fill();
  if (fill) {
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = fill; ctx.fillRect(-10, -10, half ? 10 : 20, 20);
    ctx.globalAlpha = 0.45; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-3.5, -5, 1.8, 1.2, -0.5, 0, 7); ctx.fill();
    ctx.restore();
  }
  path(); ctx.lineWidth = 2; ctx.strokeStyle = outline; ctx.stroke(); ctx.restore();
}
export function drawCoin(ctx, x, y, t = 0, color = '#f2c43a') {
  const sx = Math.abs(Math.cos(t * 3)) * 0.7 + 0.3;
  ellipse(ctx, x, y, 6 * sx, 6, color, '#5a3a08', 2);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x - 1.5 * sx, y - 3, 2 * sx, 4);
}
export function drawBomb(ctx, x, y, s = 1, lit = false, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ellipse(ctx, 0, 1, 8, 8, '#3a3a44', '#0d0d10', 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-3, -2, 2.5, 1.8, -0.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b6b75'; ctx.fillRect(-3, -9, 6, 4); ctx.strokeStyle = '#0d0d10'; ctx.lineWidth = 1.5; ctx.strokeRect(-3, -9, 6, 4);
  ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(3, -14, 6, -12); ctx.stroke();
  if (lit) { ctx.fillStyle = t % 0.2 < 0.1 ? '#ffe36b' : '#ff7a2e'; ctx.beginPath(); ctx.arc(6, -12, 3, 0, 7); ctx.fill(); }
  ctx.restore();
}
export function drawKey(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.6);
  ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -6, 4, 0, 7); ctx.moveTo(0, -2); ctx.lineTo(0, 9); ctx.moveTo(0, 5); ctx.lineTo(4, 5); ctx.moveTo(0, 8); ctx.lineTo(3, 8); ctx.stroke();
  ctx.strokeStyle = '#d8d8de'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -6, 4, 0, 7); ctx.moveTo(0, -2); ctx.lineTo(0, 9); ctx.moveTo(0, 5); ctx.lineTo(4, 5); ctx.moveTo(0, 8); ctx.lineTo(3, 8); ctx.stroke();
  ctx.restore();
}
export function drawPill(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(0.6);
  ctx.fillStyle = '#e8e2d6'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-8, -4, 16, 8, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5ec27a'; ctx.beginPath(); ctx.roundRect(0, -3, 7, 6, 3); ctx.fill();
  ctx.restore();
}
export function drawChest(ctx, x, y, open = false) {
  ctx.fillStyle = '#7b4a22'; ctx.strokeStyle = '#1a1013'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 11, y - 6, 22, 13, 2); ctx.fill(); ctx.stroke();
  if (!open) { ctx.fillStyle = '#93592a'; ctx.beginPath(); ctx.roundRect(x - 12, y - 11, 24, 7, 3); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#e8c04a'; ctx.fillRect(x - 2, y - 5, 4, 5); ctx.strokeRect(x - 2, y - 5, 4, 5);
}
