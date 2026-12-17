from PIL import Image
PAL = {
 '.': None, 'K': (22,12,14), 'S': (246,224,210), 's': (218,182,168), 'd': (188,146,134), 'r': (222,128,118),
 'H': (66,46,40), 'h': (98,72,60), 'W': (250,250,250), 'w': (208,208,220), 'P': (40,46,76), 'p': (26,30,52),
 'B': (112,72,46), 'e': (16,8,10), 'o': (255,255,255), 'R': (200,40,48), 'Y': (240,196,64), 'y': (196,150,40),
 'G': (70,150,90), 'g': (40,100,60), 'C': (120,124,134), 'c': (80,82,92), 'L': (170,200,230), 'O': (196,110,70), 'D':(140,74,48),
}
def grid(rows):
    rows=[r.rstrip('\n') for r in rows.strip('\n').split('\n')]
    w=max(len(r) for r in rows)
    bad=[(i,len(r)) for i,r in enumerate(rows) if len(r)!=w]
    if bad: print('WIDTH MISMATCH', w, bad)
    im=Image.new('RGBA',(w,len(rows)),(0,0,0,0)); px=im.load()
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            c=PAL.get(ch)
            if c: px[x,y]=c+(255,)
    return im
def mirror(im): return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
def preview(ims, path, z=8, bg=(70,52,42)):
    W=sum(i.width+4 for i in ims)+4; H=max(i.height for i in ims)+8
    s=Image.new('RGBA',(W,H),bg+(255,)); x=4
    for i in ims: s.alpha_composite(i,(x,4)); x+=i.width+4
    s.resize((W*z,H*z),Image.Resampling.NEAREST).save(path)
