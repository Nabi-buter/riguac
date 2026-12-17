"""모드용 스프라이트 시트 생성: python3 tools/modsprites/build.py
결과물은 modsheets/ 에 저장된다."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image, ImageDraw, ImageFont
from pxlib import mirror
import rigun as RG, dg as DG, items as IT
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'modsheets'); os.makedirs(OUT, exist_ok=True)

def sheet(rows, cell):
    """rows: [[img,...],...] → 각 칸 가운데-아래 정렬"""
    cols = max(len(r) for r in rows); im = Image.new('RGBA', (cols * cell[0], len(rows) * cell[1]), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, f in enumerate(r):
            im.alpha_composite(f, (x * cell[0] + (cell[0] - f.width) // 2, y * cell[1] + cell[1] - f.height))
    return im

# 리건: 머리 (아래/아래발사/오른쪽/오른쪽발사/왼쪽/왼쪽발사/위)
heads = [RG.front, RG.front_s, RG.side, RG.side_s, mirror(RG.side), mirror(RG.side_s), RG.back]
sheet([heads], (32, 32)).save(f'{OUT}/rigun_head.png')
# 리건: 몸통 걷기 4프레임 × (아래/오른쪽/왼쪽/위)
body = [RG.bd, RG.bs, [mirror(f) for f in RG.bs], RG.bu]
sheet(body, (32, 32)).save(f'{OUT}/rigun_body.png')
# 동규
sheet([[DG.face(), DG.face('roar')]], (64, 64)).save(f'{OUT}/donggyu_face.png')
sheet([[DG.fist(), DG.finger(), DG.shadow(30, 10)]], (40, 40)).save(f'{OUT}/donggyu_hands.png')
# 아이템 (32x32 각각)
os.makedirs(f'{OUT}/items', exist_ok=True)
for k, f in IT.ITEMS.items(): f().save(f'{OUT}/items/collectible_{k}.png')

# ---- 미리보기 시트 (4배 확대 + 이름표) ----
Z = 4
font = None
for p in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc']:
    if os.path.exists(p): font = ImageFont.truetype(p, 22); break
font = font or ImageFont.load_default()
sections = [
    ('리건 — 머리 (아래 · 아래 발사 · 오른쪽 · 오른쪽 발사 · 왼쪽 · 왼쪽 발사 · 위)', heads),
    ('리건 — 걷기 (아래)', RG.bd), ('리건 — 걷기 (오른쪽)', RG.bs), ('리건 — 걷기 (위)', RG.bu),
    ('리건 — 완성 모습', [RG.stack(RG.front, RG.bd[0]), RG.stack(RG.side, RG.bs[0]), RG.stack(mirror(RG.side), mirror(RG.bs[0])), RG.stack(RG.back, RG.bu[0])]),
    ('동규 (보스) — 얼굴: 기본 · 포효 / 주먹 손 · 손가락 손', [DG.face(), DG.face('roar'), DG.fist(), DG.finger()]),
    ('아이템 — 패드 · 훔친 알 · 후드티 · 주먹 · 약 · 벌레', [f() for f in IT.ITEMS.values()]),
]
W = 1400; y = 20; blocks = []
for title, ims in sections:
    h = max(i.height for i in ims) * Z; blocks.append((title, ims, y)); y += 40 + h + 30
pv = Image.new('RGBA', (W, y), (52, 38, 32, 255)); d = ImageDraw.Draw(pv)
for title, ims, yy in blocks:
    d.text((24, yy), title, fill=(240, 228, 210), font=font); x = 24
    for i in ims:
        big = i.resize((i.width * Z, i.height * Z), Image.Resampling.NEAREST); pv.alpha_composite(big, (x, yy + 40)); x += big.width + 24
pv.save(f'{OUT}/preview.png')
print('saved to', OUT, sorted(os.listdir(OUT)))
