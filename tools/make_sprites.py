"""Cut the original drawings into game sprites.
The character/boss drawings are NOT redrawn: pixels are copied as-is,
only cropped (and the boss sheet is split into face / fist / finger).
Items get a dark outline so they read like pickups in-game."""
from PIL import Image, ImageFilter
from collections import deque
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
O = os.path.join(ROOT, 'art', 'original'); S = os.path.join(ROOT, 'assets')
os.makedirs(S, exist_ok=True)

def components(im, thr=40, gap=3):
    W, H = im.size; px = im.load(); seen = set(); out = []
    for y in range(H):
        for x in range(W):
            if px[x, y][3] > thr and (x, y) not in seen:
                q = deque([(x, y)]); seen.add((x, y)); pts = []
                while q:
                    cx, cy = q.popleft(); pts.append((cx, cy))
                    for dx in range(-gap, gap + 1):
                        for dy in range(-gap, gap + 1):
                            n = (cx + dx, cy + dy)
                            if 0 <= n[0] < W and 0 <= n[1] < H and n not in seen and px[n][3] > thr:
                                seen.add(n); q.append(n)
                if len(pts) > 30: out.append(pts)
    return out

def cut(im, pts, pad=2):
    # copy every pixel (incl. soft alpha) within the component's dilated mask
    W, H = im.size
    mask = Image.new('L', (W, H), 0); mp = mask.load()
    for p in pts: mp[p] = 255
    mask = mask.filter(ImageFilter.MaxFilter(5))
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    bb = out.getbbox()
    return out.crop((bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad))

def trim(im, pad=2):
    bb = im.getbbox(); return im.crop((bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad))

def outline(im, color=(20, 14, 18, 255), w=2):
    a = im.split()[3].point(lambda v: 255 if v > 60 else 0)
    big = a.filter(ImageFilter.MaxFilter(w * 2 + 1))
    base = Image.new('RGBA', im.size, (0, 0, 0, 0))
    base.paste(Image.new('RGBA', im.size, color), (0, 0), big)
    base.alpha_composite(im)
    return base

# --- Rigun: 4 directions, untouched pixels
rig = {'down': 'rigun_front', 'up': 'rigun_back', 'left': 'rigun_side_a', 'right': 'rigun_side_b'}
for d, f in rig.items():
    trim(Image.open(os.path.join(O, f + '.png')).convert('RGBA')).save(os.path.join(S, f'rigun_{d}.png'))

# --- Donggyu: face + two hands
dg = Image.open(os.path.join(O, 'donggyu.png')).convert('RGBA')
cs = sorted(components(dg), key=len, reverse=True)
face = max(cs[:3], key=len)
hands = sorted([c for c in cs[:3] if c is not face], key=lambda c: min(p[0] for p in c))
cut(dg, face).save(os.path.join(S, 'donggyu_face.png'))
cut(dg, hands[0]).save(os.path.join(S, 'donggyu_fist.png'))    # left: fist
cut(dg, hands[1]).save(os.path.join(S, 'donggyu_finger.png'))  # right: finger hand

# --- Items: crop each, enlarge 2x (nearest), add outline
it = Image.open(os.path.join(O, 'items.png')).convert('RGBA')
cs = [c for c in components(it, 40, 4) if len(c) > 100]
cs.sort(key=lambda c: (min(p[1] for p in c) // 40, min(p[0] for p in c)))
names = ['pad', 'egg', 'hoodie', 'fist', 'medicine', 'bug']
assert len(cs) == 6, len(cs)
for n, c in zip(names, cs):
    sp = cut(it, c, 4)
    sp = outline(sp, w=2)
    sp.save(os.path.join(S, f'item_{n}.png'))
print('ok', sorted(os.listdir(S)))
