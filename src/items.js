// ===== 아이템 정의 =====
// 이름(name)과 설명(desc)은 자유롭게 바꿔도 됩니다.
import { IMG, makeIcon, outlined, ellipse, canvas } from './art.js';

export const ITEMS = {
  // ---------- 친구들이 그린 아이템 6종 ----------
  pad: {
    name: '패드', desc: '모두 멈춰!', type: 'active', charge: 3, img: 'item_pad',
    detail: '사용 시 방 안의 모든 적과 탄환이 4초간 멈춘다',
    use(p, g) { g.freezeTimer = 4; g.flash('#9fd7ff', 0.3); return true; },
  },
  egg: {
    name: '훔친 알', desc: '이건 원래 동규 거야', type: 'passive', img: 'item_egg', pool: ['treasure', 'boss'],
    detail: '최대 체력 +1, 탄환을 막아주는 알이 주위를 돈다',
    apply(p) { p.maxHearts += 2; p.hearts += 2; p.orbitals.push({ kind: 'egg', a: 0 }); },
  },
  hoodie: {
    name: '후드티', desc: '포근하고 단단하다', type: 'passive', img: 'item_hoodie', pool: ['treasure', 'shop'],
    detail: '소울 하트 +2, 피격 후 무적 시간 증가, 이동 속도 +0.1',
    apply(p) { p.soul += 4; p.iframeBonus += 0.6; p.stats.speed += 0.1; },
  },
  fist: {
    name: '주먹', desc: '한 방이면 된다', type: 'passive', img: 'item_fist', pool: ['treasure', 'boss'],
    detail: '공격력 +1.5, 눈물이 적을 강하게 밀쳐낸다',
    apply(p) { p.stats.damage += 1.5; p.knockback += 1.2; p.tearStyle = 'fist'; },
  },
  medicine: {
    name: '약', desc: '몸에 좋은 거겠지?', type: 'passive', img: 'item_medicine', pool: ['treasure', 'shop', 'boss'],
    detail: '모든 능력치 소폭 증가 + 체력 모두 회복',
    apply(p) { p.stats.damage += 0.5; p.stats.tears += 0.4; p.stats.speed += 0.1; p.stats.range += 0.15; p.stats.shotSpeed += 0.1; p.stats.luck += 1; p.hearts = p.maxHearts; },
  },
  bug: {
    name: '벌레', desc: '알아서 찾아간다', type: 'passive', img: 'item_bug', pool: ['treasure'],
    detail: '눈물이 적을 따라간다(유도) + 공격력 +0.5',
    apply(p) { p.homing = true; p.stats.damage += 0.5; p.tearColor = '#c48a5a'; },
  },

  // ---------- 오리지널 추가 아이템 ----------
  tteok: {
    name: '매운 떡볶이', desc: '공격력 업', type: 'passive', pool: ['treasure', 'boss'], detail: '공격력 +1, 눈물이 빨갛게 변한다',
    draw(x) { x.fillStyle = '#e8e3da'; x.beginPath(); x.ellipse(32, 40, 24, 12, 0, 0, 7); x.fill();
      x.fillStyle = '#d8371f'; x.beginPath(); x.ellipse(32, 37, 19, 8, 0, 0, 7); x.fill();
      x.fillStyle = '#f7d6c0'; for (const [a, b] of [[22, 33], [32, 31], [40, 36], [27, 40], [37, 41]]) { x.save(); x.translate(a, b); x.rotate(0.6); x.fillRect(-6, -2.5, 12, 5); x.restore(); }
      x.strokeStyle = '#1a1013'; x.lineWidth = 2; x.beginPath(); x.ellipse(32, 40, 24, 12, 0, 0, 7); x.stroke(); },
    apply(p) { p.stats.damage += 1; p.tearColor = '#e0402a'; },
  },
  energy: {
    name: '에너지 드링크', desc: '연사 업 + 속도 업', type: 'passive', pool: ['treasure', 'shop'], detail: '연사 +0.7, 이동 속도 +0.15',
    draw(x) { x.fillStyle = '#2b7de0'; x.beginPath(); x.roundRect(20, 12, 24, 42, 5); x.fill(); x.fillStyle = '#b8c4cf'; x.fillRect(22, 8, 20, 6);
      x.fillStyle = '#f2e03a'; x.beginPath(); x.moveTo(34, 20); x.lineTo(26, 34); x.lineTo(32, 34); x.lineTo(29, 46); x.lineTo(39, 30); x.lineTo(33, 30); x.closePath(); x.fill(); },
    apply(p) { p.stats.tears += 0.7; p.stats.speed += 0.15; },
  },
  glasses: {
    name: '두꺼운 안경', desc: '사거리 업', type: 'passive', pool: ['treasure', 'shop'], detail: '사거리 +0.5, 탄속 +0.2',
    draw(x) { x.strokeStyle = '#2a1a14'; x.lineWidth = 5; x.beginPath(); x.arc(20, 34, 11, 0, 7); x.moveTo(55, 34); x.arc(44, 34, 11, 0, 7); x.moveTo(31, 32); x.quadraticCurveTo(32, 28, 33, 32); x.stroke();
      x.fillStyle = 'rgba(170,220,255,0.7)'; x.beginPath(); x.arc(20, 34, 9, 0, 7); x.arc(44, 34, 9, 0, 7); x.fill(); },
    apply(p) { p.stats.range += 0.5; p.stats.shotSpeed += 0.2; },
  },
  milk: {
    name: '급식 우유', desc: '체력 업', type: 'passive', pool: ['treasure', 'boss', 'shop'], detail: '최대 체력 +1, 체력 전부 회복',
    draw(x) { x.fillStyle = '#f4f4f0'; x.beginPath(); x.moveTo(18, 22); x.lineTo(32, 10); x.lineTo(46, 22); x.lineTo(46, 56); x.lineTo(18, 56); x.closePath(); x.fill();
      x.fillStyle = '#4aa0e0'; x.fillRect(18, 30, 28, 14); x.fillStyle = '#fff'; x.font = 'bold 11px sans-serif'; x.fillText('우유', 21, 41); },
    apply(p) { p.maxHearts += 2; p.hearts = p.maxHearts; },
  },
  sneakers: {
    name: '낡은 운동화', desc: '속도 업', type: 'passive', pool: ['treasure', 'shop'], detail: '이동 속도 +0.3',
    draw(x) { x.fillStyle = '#e04a4a'; x.beginPath(); x.moveTo(8, 40); x.quadraticCurveTo(10, 22, 26, 22); x.lineTo(34, 32); x.quadraticCurveTo(56, 34, 58, 46); x.lineTo(8, 46); x.closePath(); x.fill();
      x.fillStyle = '#f2efe6'; x.fillRect(8, 44, 50, 7); x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, 28); x.lineTo(30, 34); x.moveTo(20, 30); x.lineTo(26, 36); x.stroke(); },
    apply(p) { p.stats.speed += 0.3; },
  },
  pencil: {
    name: '뾰족한 연필', desc: '관통 눈물', type: 'passive', pool: ['treasure'], detail: '눈물이 적을 관통한다, 탄속 +0.15',
    draw(x) { x.save(); x.translate(32, 32); x.rotate(-0.8); x.fillStyle = '#f2c030'; x.fillRect(-24, -6, 36, 12); x.fillStyle = '#f0c8a0'; x.beginPath(); x.moveTo(12, -6); x.lineTo(26, 0); x.lineTo(12, 6); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.moveTo(21, -2.3); x.lineTo(26, 0); x.lineTo(21, 2.3); x.fill(); x.fillStyle = '#e88'; x.fillRect(-30, -6, 7, 12); x.restore(); },
    apply(p) { p.piercing = true; p.stats.shotSpeed += 0.15; },
  },
  eraser: {
    name: '지우개 가루', desc: '유령 눈물', type: 'passive', pool: ['treasure', 'shop'], detail: '눈물이 장애물을 통과한다, 사거리 +0.3',
    draw(x) { x.save(); x.translate(32, 32); x.rotate(-0.3); x.fillStyle = '#f2f2f2'; x.fillRect(-20, -10, 40, 20); x.fillStyle = '#3a72c8'; x.fillRect(-4, -10, 24, 20); x.restore();
      x.fillStyle = '#ddd'; for (const [a, b] of [[12, 52], [20, 56], [48, 54], [54, 48]]) { x.beginPath(); x.arc(a, b, 2.5, 0, 7); x.fill(); } },
    apply(p) { p.spectral = true; p.stats.range += 0.3; p.tearAlpha = 0.65; },
  },
  zero: {
    name: '0점 시험지', desc: '세 갈래 발사', type: 'passive', pool: ['treasure'], detail: '눈물을 3갈래로 발사, 대신 연사 감소',
    draw(x) { x.fillStyle = '#f6f2e6'; x.fillRect(12, 8, 40, 50); x.strokeStyle = '#9ab'; x.lineWidth = 1; for (let i = 20; i < 56; i += 6) { x.beginPath(); x.moveTo(16, i); x.lineTo(48, i); x.stroke(); }
      x.strokeStyle = '#e02020'; x.lineWidth = 4; x.beginPath(); x.ellipse(32, 30, 11, 14, 0, 0, 7); x.stroke(); },
    apply(p) { p.multishot = Math.max(p.multishot, 3); p.stats.tearMult *= 0.6; },
  },
  rubber: {
    name: '고무줄 새총', desc: '연사 업!', type: 'passive', pool: ['treasure', 'boss'], detail: '연사 +1.2',
    draw(x) { x.strokeStyle = '#7a4a22'; x.lineWidth = 7; x.beginPath(); x.moveTo(32, 58); x.lineTo(32, 36); x.lineTo(18, 14); x.moveTo(32, 36); x.lineTo(46, 14); x.stroke();
      x.strokeStyle = '#d94f8a'; x.lineWidth = 3; x.beginPath(); x.moveTo(18, 14); x.quadraticCurveTo(32, 34, 46, 14); x.stroke(); },
    apply(p) { p.stats.tears += 1.2; },
  },
  wallet: {
    name: '동전 지갑', desc: '부자다!', type: 'passive', pool: ['treasure', 'shop'], detail: '동전 +15, 행운 +1',
    draw(x) { x.fillStyle = '#6a3e20'; x.beginPath(); x.roundRect(10, 20, 44, 30, 6); x.fill(); x.fillStyle = '#8a5530'; x.beginPath(); x.roundRect(10, 20, 44, 12, 6); x.fill();
      x.fillStyle = '#f2c43a'; x.beginPath(); x.arc(42, 18, 7, 0, 7); x.arc(30, 16, 6, 0, 7); x.fill(); },
    apply(p) { p.coins = Math.min(99, p.coins + 15); p.stats.luck += 1; },
  },
  keyring: {
    name: '학교 열쇠꾸러미', desc: '열쇠와 폭탄', type: 'passive', pool: ['shop', 'treasure'], detail: '열쇠 +3, 폭탄 +3',
    draw(x) { x.strokeStyle = '#c9c9d2'; x.lineWidth = 4; x.beginPath(); x.arc(32, 18, 10, 0, 7); x.stroke();
      for (const [a, r] of [[18, -0.5], [32, 0], [46, 0.5]]) { x.save(); x.translate(a, 30); x.rotate(r); x.fillStyle = '#e4c04a'; x.fillRect(-3, 0, 6, 24); x.fillRect(0, 16, 7, 4); x.fillRect(0, 22, 5, 3); x.restore(); } },
    apply(p) { p.keys = Math.min(99, p.keys + 3); p.bombs = Math.min(99, p.bombs + 3); },
  },
  lunchbox: {
    name: '엄마 도시락', desc: '든든하다', type: 'passive', pool: ['boss', 'shop'], detail: '최대 체력 +2',
    draw(x) { x.fillStyle = '#3a8a5a'; x.beginPath(); x.roundRect(8, 18, 48, 34, 6); x.fill(); x.fillStyle = '#e8e2d4'; x.fillRect(12, 22, 18, 26); x.fillStyle = '#d84'; x.fillRect(34, 22, 18, 12); x.fillStyle = '#6b3'; x.fillRect(34, 36, 18, 12);
      x.fillStyle = '#222'; x.fillRect(14, 28, 14, 3); },
    apply(p) { p.maxHearts += 4; p.hearts += 4; },
  },
  magnifier: {
    name: '돋보기', desc: '큰 눈물, 큰 피해', type: 'passive', pool: ['treasure', 'boss'], detail: '공격력 x1.4, 눈물 크기 증가',
    draw(x) { x.strokeStyle = '#6a4020'; x.lineWidth = 8; x.beginPath(); x.moveTo(40, 40); x.lineTo(56, 56); x.stroke(); x.strokeStyle = '#999'; x.lineWidth = 5; x.beginPath(); x.arc(28, 28, 16, 0, 7); x.stroke();
      x.fillStyle = 'rgba(160,210,255,0.75)'; x.beginPath(); x.arc(28, 28, 14, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(22, 22, 4, 0, 7); x.fill(); },
    apply(p) { p.stats.dmgMult *= 1.4; p.tearScale += 0.35; },
  },
  gymsuit: {
    name: '체육복', desc: '날아오른다', type: 'passive', pool: ['treasure', 'boss'], detail: '비행: 구덩이와 장애물 위를 날 수 있다',
    draw(x) { x.fillStyle = '#2c3e8c'; x.beginPath(); x.moveTo(14, 16); x.lineTo(26, 10); x.lineTo(38, 10); x.lineTo(50, 16); x.lineTo(56, 30); x.lineTo(46, 32); x.lineTo(44, 56); x.lineTo(20, 56); x.lineTo(18, 32); x.lineTo(8, 30); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.fillRect(30, 12, 4, 44); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(4, 22); x.lineTo(14, 18); x.lineTo(10, 30); x.fill(); x.beginPath(); x.moveTo(60, 22); x.lineTo(50, 18); x.lineTo(54, 30); x.fill(); },
    apply(p) { p.flight = true; p.stats.speed += 0.1; },
  },
  compass: {
    name: '컴퍼스', desc: '지도가 보인다', type: 'passive', pool: ['shop', 'treasure'], detail: '매 층마다 지도 전체와 특수방이 보인다',
    draw(x) { x.strokeStyle = '#888'; x.lineWidth = 5; x.beginPath(); x.moveTo(32, 12); x.lineTo(16, 56); x.moveTo(32, 12); x.lineTo(48, 56); x.stroke(); x.fillStyle = '#c33'; x.beginPath(); x.arc(32, 12, 6, 0, 7); x.fill(); x.fillStyle = '#333'; x.fillRect(46, 50, 4, 8); },
    apply(p, g) { p.mapReveal = true; g.revealMap && g.revealMap(); },
  },
  extinguisher: {
    name: '소화기', desc: '치이익!', type: 'active', charge: 4, detail: '사용 시 방 안의 모든 적에게 40의 피해',
    draw(x) { x.fillStyle = '#d82a2a'; x.beginPath(); x.roundRect(20, 18, 24, 40, 8); x.fill(); x.fillStyle = '#333'; x.fillRect(26, 10, 12, 9); x.strokeStyle = '#333'; x.lineWidth = 4; x.beginPath(); x.moveTo(38, 13); x.quadraticCurveTo(54, 12, 54, 28); x.stroke();
      x.fillStyle = '#fff'; x.fillRect(24, 30, 16, 10); },
    use(p, g) { for (const e of g.room.enemies) g.damageEnemy(e, 40, 0, 0); g.flash('#ffffff', 0.4); g.shake(8); return true; },
  },
  ramen: {
    name: '컵라면', desc: '체력 회복', type: 'active', charge: 2, detail: '사용 시 체력 1칸 회복',
    draw(x) { x.fillStyle = '#f2ead8'; x.beginPath(); x.moveTo(14, 22); x.lineTo(50, 22); x.lineTo(44, 58); x.lineTo(20, 58); x.closePath(); x.fill(); x.fillStyle = '#d83a2a'; x.fillRect(16, 32, 32, 10);
      x.strokeStyle = '#e8c46a'; x.lineWidth = 3; x.beginPath(); x.moveTo(20, 22); x.quadraticCurveTo(26, 8, 30, 20); x.quadraticCurveTo(36, 6, 42, 22); x.stroke(); },
    use(p) { if (p.hearts >= p.maxHearts) return false; p.hearts = Math.min(p.maxHearts, p.hearts + 2); return true; },
  },
  whistle: {
    name: '체육 호루라기', desc: '삐익—!', type: 'active', charge: 3, detail: '사용 시 사방으로 눈물 16발 발사',
    draw(x) { x.fillStyle = '#d0d0d8'; x.beginPath(); x.arc(28, 38, 14, 0, 7); x.fill(); x.fillRect(28, 24, 26, 12); x.fillStyle = '#333'; x.beginPath(); x.arc(28, 38, 5, 0, 7); x.fill();
      x.strokeStyle = '#e44'; x.lineWidth = 3; x.beginPath(); x.moveTo(14, 34); x.quadraticCurveTo(4, 20, 14, 10); x.stroke(); },
    use(p, g) { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.firePlayerTear(Math.cos(a), Math.sin(a), { dmgMult: 1.5 }); } return true; },
  },
};

// 아이콘 캔버스 생성 (게임 시작 시 1회)
export const ICON = {};
export function buildIcons() {
  for (const [id, it] of Object.entries(ITEMS)) {
    if (it.img) ICON[id] = IMG[it.img];
    else ICON[id] = makeIcon(it.draw);
  }
}

export function poolOf(kind) { return Object.keys(ITEMS).filter(id => (ITEMS[id].pool || (ITEMS[id].type === 'active' ? ['treasure', 'shop'] : [])).includes(kind)); }
