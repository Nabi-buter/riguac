import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from pxlib import *
from PIL import ImageDraw
def C(k): return PAL[k]+(255,)
def outline(im, k='K'):
    w,h=im.size; out=Image.new('RGBA',(w+2,h+2),(0,0,0,0)); o=out.load(); p=im.load()
    for y in range(h):
        for x in range(w):
            if p[x,y][3]:
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
                    o[x+1+dx,y+1+dy]=C(k)
    out.alpha_composite(im,(1,1)); return out
def pts(im, k, lst):
    p=im.load()
    for x,y in lst: p[x,y]=C(k)
def line(d,k,xy,w=1): d.line(xy,fill=C(k),width=w)

def face(expr='smirk'):
    im=Image.new('RGBA',(58,54),(0,0,0,0)); d=ImageDraw.Draw(im)
    # 귀
    for x0 in (2,44):
        d.ellipse((x0,23,x0+11,39),fill=C('S'),outline=C('K'))
    d.ellipse((5,27,10,35),outline=C('d')); d.ellipse((47,27,52,35),outline=C('d'))
    # 얼굴
    d.ellipse((9,10,48,52),fill=C('S'),outline=C('K'))
    d.rectangle((10,30,47,40),fill=C('S')); line(d,'K',[(9,30),(9,40)]); line(d,'K',[(48,30),(48,40)])
    # 아래쪽 음영
    d.arc((10,12,47,51),110,150,fill=C('s'),width=2); d.arc((10,12,47,51),30,70,fill=C('s'),width=2)
    # 머리카락: 뾰족한 검은 머리
    spikes=[(6,24),(4,12),(10,15),(9,4),(17,9),(19,0),(25,6),(29,-1),(33,6),(39,0),(41,9),(48,4),(47,15),(53,12),(51,24)]
    d.polygon([(7,26)]+spikes+[(50,26),(46,20),(40,18),(34,19),(29,23),(24,19),(18,18),(12,20)],fill=C('e'))
    pts(im,'H',[(14,10),(15,10),(22,7),(23,8),(35,7),(36,8),(42,11),(43,11),(30,4),(30,5)])
    # 눈썹 (V자) + 미간 주름
    if expr=='roar':
        line(d,'e',[(15,23),(25,28)],3); line(d,'e',[(42,23),(32,28)],3)
    else:
        line(d,'e',[(15,25),(25,28)],2); line(d,'e',[(42,25),(32,28)],2)
    line(d,'K',[(28,22),(28,26)]); line(d,'K',[(26,21),(28,23)]); line(d,'K',[(30,21),(28,23)])
    # 눈
    for ex in (18,33):
        d.rectangle((ex,30,ex+6,32),fill=C('o')); line(d,'K',[(ex-1,29),(ex+7,29)]); line(d,'K',[(ex,33),(ex+6,33)])
        d.rectangle((ex+3,30,ex+5,32),fill=C('e'))
    # 코 (크고 둥근)
    d.ellipse((22,32,35,43),fill=C('S'),outline=C('K'))
    d.rectangle((23,32,34,36),fill=C('S')); line(d,'d',[(25,40),(32,40)])
    pts(im,'K',[(25,39),(32,39)]); pts(im,'o',[(25,35),(26,34)])
    # 입
    if expr=='roar':
        d.ellipse((20,41,37,50),fill=C('R'),outline=C('K')); d.rectangle((23,42,34,43),fill=C('o'))
    else:
        d.arc((15,30,42,48),25,155,fill=C('K'),width=1); pts(im,'K',[(15,43),(42,43)])
    # 볼 홍조
    pts(im,'r',[(14,38),(15,38),(42,38),(43,38)])
    return outline(im)

def fist():
    im=Image.new('RGBA',(34,30),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((3,6,30,27),7,fill=C('S'),outline=C('K'))
    for i in range(4): d.ellipse((5+i*6,3,12+i*6,12),fill=C('S'),outline=C('K'))
    d.rectangle((6,8,28,12),fill=C('S'))
    for i in range(1,4): line(d,'K',[(5+i*6,9),(5+i*6,15)])
    d.rounded_rectangle((4,16,22,25),4,fill=C('S'),outline=C('K'))  # 엄지
    line(d,'s',[(6,24),(20,24)]); line(d,'s',[(26,14),(26,24)])
    pts(im,'o',[(7,5),(8,5),(13,5)]); pts(im,'d',[(19,19),(20,19),(20,20)])
    return outline(im)

def finger():
    im=Image.new('RGBA',(30,38),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((11,1,18,22),3,fill=C('S'),outline=C('K'))   # 가운뎃손가락
    d.rounded_rectangle((3,16,26,36),6,fill=C('S'),outline=C('K'))   # 손
    d.rectangle((12,16,17,21),fill=C('S'))
    for x in (6,10,19,23): d.ellipse((x-3,14,x+2,20),fill=C('S'),outline=C('K'))  # 접힌 손가락
    d.rectangle((5,17,24,20),fill=C('S')); line(d,'K',[(8,17),(8,21)]); line(d,'K',[(21,17),(21,21)])
    d.rounded_rectangle((20,24,28,31),3,fill=C('S'),outline=C('K'))  # 엄지
    d.ellipse((12,2,17,6),outline=C('d'))  # 손톱
    line(d,'s',[(5,34),(24,34)]); pts(im,'o',[(13,9),(13,10),(13,11)])
    return outline(im)

def shadow(w,h):
    im=Image.new('RGBA',(w,h),(0,0,0,0)); d=ImageDraw.Draw(im); d.ellipse((0,0,w-1,h-1),fill=(0,0,0,110)); return im

if __name__=='__main__':
    preview([face(), face('roar'), fist(), finger()], '/tmp/claude-0/s/778810526536/scratchpad/px/dg.png', 8)
