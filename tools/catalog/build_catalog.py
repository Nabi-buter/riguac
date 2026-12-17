"""
RIGUAC 카탈로그 시트 만들기 (각자 PC에서 실행)

아이작 게임에서 추출한 원작 리소스 + RIGUAC 모드 그림(modsheets/)을 모아
아이템 / 몬스터 / 보스 시트를 각각 한 장씩 만든다.
원작 그림은 내 PC의 게임 파일에서만 읽고, 결과물은 저장소에 올리지 않는다(riguac_catalog/ 는 .gitignore).

사용법:
  1) 게임 폴더의 tools/ResourceExtractor/ResourceExtractor.exe 실행 → resources 폴더가 생김
  2) pip install pillow
  3) python tools/catalog/build_catalog.py --resources "<게임폴더>/resources"
     (리펜턴스 리소스까지 쓰려면 --resources 를 여러 번: 예) --resources resources --resources resources-dlc3)
"""
import argparse, os, re, sys, glob
import xml.etree.ElementTree as ET
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MOD = os.path.join(ROOT, 'modsheets')

# ---------------- 경로 (대소문자 무시) ----------------
_dir_cache = {}
def ci_path(base, rel):
    """게임 파일은 대소문자가 섞여 있어서 대소문자 무시로 찾는다."""
    cur = base
    for part in re.split(r'[\\/]+', rel):
        if not part or part == '.': continue
        if part == '..': cur = os.path.dirname(cur); continue
        if cur not in _dir_cache:
            try: _dir_cache[cur] = {n.lower(): n for n in os.listdir(cur)}
            except OSError: return None
        n = _dir_cache[cur].get(part.lower())
        if n is None: return None
        cur = os.path.join(cur, n)
    return cur

def find(res_dirs, *rels):
    for rel in rels:
        for r in res_dirs:
            p = ci_path(r, rel)
            if p and os.path.isfile(p): return p
    return None

def read_xml(path):
    txt = open(path, 'rb').read().decode('utf-8', 'replace')
    txt = re.sub(r'&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)', '&amp;', txt)  # 게임 xml의 잘못된 & 처리
    return ET.fromstring(txt)

# ---------------- anm2 첫 프레임 그리기 ----------------
def f(e, k, d=0.0):
    try: return float(e.get(k, d))
    except ValueError: return d

def render_anm2(anm2, res_dirs):
    root = read_xml(anm2); content = root.find('Content'); anims = root.find('Animations')
    if content is None or anims is None: return None
    sheets = {}
    for s in content.iter('Spritesheet'):
        rel = s.get('Path', '')
        p = ci_path(os.path.dirname(anm2), rel) or find(res_dirs, os.path.join('gfx', rel), rel)
        if p and os.path.isfile(p):
            try: sheets[s.get('Id')] = Image.open(p).convert('RGBA')
            except Exception: pass
    layers = {l.get('Id'): l.get('SpritesheetId') for l in content.iter('Layer')}
    order = [l.get('Id') for l in content.iter('Layer')]
    default = anims.get('DefaultAnimation')
    al = anims.findall('Animation')
    anim = next((a for a in al if a.get('Name') == default), None)
    if anim is None: anim = al[0] if al else None
    if anim is None: return None
    parts = []
    la_root = anim.find('LayerAnimations')
    if la_root is None: return None
    la = {l.get('LayerId'): l for l in la_root.findall('LayerAnimation')}
    for lid in order:
        l = la.get(lid)
        if l is None or l.get('Visible', 'true') != 'true': continue
        fr = next((x for x in l.findall('Frame') if x.get('Visible', 'true') == 'true'), None)
        sh = sheets.get(layers.get(lid))
        if fr is None or sh is None: continue
        w, h = int(f(fr, 'Width')), int(f(fr, 'Height'))
        if w <= 0 or h <= 0: continue
        cx, cy = int(f(fr, 'XCrop')), int(f(fr, 'YCrop'))
        img = sh.crop((cx, cy, cx + w, cy + h))
        sx, sy = f(fr, 'XScale', 100) / 100, f(fr, 'YScale', 100) / 100
        if sx < 0: img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        if abs(sx) != 1 or abs(sy) != 1:
            img = img.resize((max(1, round(w * abs(sx))), max(1, round(h * abs(sy)))), Image.Resampling.NEAREST)
        x = f(fr, 'XPosition') - f(fr, 'XPivot') * abs(sx); y = f(fr, 'YPosition') - f(fr, 'YPivot') * abs(sy)
        parts.append((x, y, img))
    if not parts: return None
    x0 = min(p[0] for p in parts); y0 = min(p[1] for p in parts)
    x1 = max(p[0] + p[2].width for p in parts); y1 = max(p[1] + p[2].height for p in parts)
    out = Image.new('RGBA', (int(x1 - x0) + 1, int(y1 - y0) + 1), (0, 0, 0, 0))
    for x, y, img in parts: out.alpha_composite(img, (int(x - x0), int(y - y0)))
    bb = out.getbbox(); return out.crop(bb) if bb else None

# ---------------- 원작 데이터 모으기 ----------------
def collect_items(res_dirs):
    out = []; seen = set()
    for r in res_dirs:
        x = ci_path(r, 'items.xml')
        if x:
            for e in read_xml(x):
                g = e.get('gfx')
                if not g or e.tag not in ('passive', 'active', 'familiar'): continue
                p = find(res_dirs, os.path.join('gfx', 'items', 'collectibles', g))
                if p and g.lower() not in seen:
                    seen.add(g.lower()); out.append((int(e.get('id', 0) or 0), e.get('name', g), Image.open(p).convert('RGBA')))
    if not out:  # items.xml 이 없으면 폴더의 그림을 그대로
        for r in res_dirs:
            d = ci_path(r, 'gfx/items/collectibles')
            for p in sorted(glob.glob(os.path.join(d or '', '*.png'))):
                if os.path.basename(p).lower() not in seen:
                    seen.add(os.path.basename(p).lower()); out.append((0, os.path.basename(p), Image.open(p).convert('RGBA')))
    out.sort(key=lambda t: t[0]); return [(n, im) for _, n, im in out]

def collect_entities(res_dirs):
    mobs, bosses, seen = [], [], set()
    for r in res_dirs:
        x = ci_path(r, 'entities2.xml')
        if not x: continue
        for e in read_xml(x).iter('entity'):
            try: eid = int(e.get('id', 0))
            except ValueError: continue
            if not (10 <= eid < 1000): continue
            a = e.get('anm2path')
            if not a or a.lower() in seen: continue
            p = find(res_dirs, os.path.join('gfx', a), a)
            if not p: continue
            seen.add(a.lower())
            try: im = render_anm2(p, res_dirs)
            except Exception as ex: print('  건너뜀', a, ex); continue
            if im is None or im.width < 4: continue
            (bosses if e.get('boss') == '1' else mobs).append((e.get('name', a), im))
    return mobs, bosses

# ---------------- RIGUAC 그림 ----------------
def riguac_items():
    names = {'pad': '패드', 'egg': '훔친 알', 'hoodie': '후드티', 'fist': '주먹', 'medicine': '약', 'bug': '벌레'}
    return [(n, Image.open(os.path.join(MOD, 'items', f'collectible_{k}.png')).convert('RGBA')) for k, n in names.items()]
def riguac_bosses():
    s = Image.open(os.path.join(MOD, 'donggyu_face.png')).convert('RGBA'); h = Image.open(os.path.join(MOD, 'donggyu_hands.png')).convert('RGBA')
    face = s.crop((0, 0, 64, 64)); face = face.crop(face.getbbox())
    combo = Image.new('RGBA', (110, 64), (0, 0, 0, 0)); combo.alpha_composite(face, (24, 0))
    fist = h.crop((0, 0, 40, 40)); finger = h.crop((40, 0, 80, 40))
    combo.alpha_composite(fist.crop(fist.getbbox()), (0, 34)); combo.alpha_composite(finger.crop(finger.getbbox()), (80, 28))
    return [('동규', combo)]

# ---------------- 시트 그리기 ----------------
BG = (232, 222, 206); LINE = (205, 192, 172); HEAD = (214, 202, 182); TXT = (60, 46, 36)
def font(size):
    for p in ['C:/Windows/Fonts/malgunbd.ttf', 'C:/Windows/Fonts/malgun.ttf', '/System/Library/Fonts/AppleSDGothicNeo.ttc',
              '/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc']:
        if os.path.exists(p):
            try: return ImageFont.truetype(p, size)
            except Exception: pass
    return ImageFont.load_default()

def fit(im, box):
    if im.width <= box and im.height <= box: return im
    k = box / max(im.width, im.height)
    return im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.Resampling.LANCZOS)

def make_sheet(title, groups, cell, cols=20, rows_per_page=6, zoom=2, path=None):
    """groups: [(그룹이름, [(이름, 그림), ...]), ...]  — 그룹마다 새 페이지로 시작"""
    pages = []
    for gname, entries in groups:
        per = cols * rows_per_page
        for i in range(0, max(1, len(entries)), per):
            chunk = entries[i:i + per]
            if chunk: pages.append((gname, chunk))
    C = cell * zoom + 4; head_h = 36; W = cols * C + 2
    H = 50 + sum(head_h + ((len(ch) + cols - 1) // cols) * C for _, ch in pages)
    out = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(out)
    d.rectangle((0, 0, W, 46), fill=HEAD); d.text((W // 2, 23), title, fill=TXT, font=font(22), anchor='mm')
    y = 50; ft = font(15); pn = 0
    for gname, chunk in pages:
        pn += 1; d.rectangle((0, y, W, y + head_h - 2), fill=HEAD)
        d.text((W // 2, y + head_h // 2), f'{gname} · Page {pn}', fill=TXT, font=ft, anchor='mm'); y += head_h
        for i, (name, im) in enumerate(chunk):
            cx, cy = (i % cols) * C + 1, y + (i // cols) * C
            d.rectangle((cx, cy, cx + C - 1, cy + C - 1), outline=LINE)
            t = fit(im, cell); t = t.resize((t.width * zoom, t.height * zoom), Image.Resampling.NEAREST)
            out.paste(t, (cx + (C - t.width) // 2, cy + (C - t.height) // 2), t)
        y += ((len(chunk) + cols - 1) // cols) * C
    out.save(path); print('저장:', path, f'({sum(len(c) for _, c in pages)}개)')

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--resources', action='append', required=True, help='추출한 resources 폴더 (여러 번 지정 가능)')
    ap.add_argument('--out', default=os.path.join(ROOT, 'riguac_catalog'))
    ap.add_argument('--cols', type=int, default=20)
    a = ap.parse_args()
    res = [os.path.abspath(r) for r in a.resources]
    for r in res:
        if not os.path.isdir(r): sys.exit(f'폴더가 없습니다: {r}')
    os.makedirs(a.out, exist_ok=True)
    print('아이템 읽는 중...'); items = collect_items(res)
    print('몬스터/보스 읽는 중... (시간이 좀 걸립니다)'); mobs, bosses = collect_entities(res)
    make_sheet('아이템 시트', [('RIGUAC 추가 아이템', riguac_items()), ('원작 아이템', items)], 32, a.cols, path=os.path.join(a.out, 'items_sheet.png'))
    make_sheet('몬스터 시트', [('원작 몬스터', mobs)], 48, a.cols, zoom=2, path=os.path.join(a.out, 'monsters_sheet.png'))
    make_sheet('보스 시트', [('RIGUAC 보스', riguac_bosses()), ('원작 보스', bosses)], 96, max(6, a.cols // 2), zoom=2, path=os.path.join(a.out, 'bosses_sheet.png'))

if __name__ == '__main__':
    main()
