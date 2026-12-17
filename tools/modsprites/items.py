import sys; sys.path.insert(0,__import__('os').path.dirname(__file__))
from pxlib import *
from dg import C, outline, pts, line
from PIL import ImageDraw
def canvas(): im=Image.new('RGBA',(30,30),(0,0,0,0)); return im, ImageDraw.Draw(im)
def fin(im):  # 30x30 + 외곽선 = 32x32
    return outline(im)

def pad():
    im,d=canvas()
    d.polygon([(4,9),(21,3),(26,19),(9,26)],fill=C('c'))                 # 몸체
    d.polygon([(6,10),(20,5),(24,18),(10,23)],fill=(54,58,70,255))       # 화면
    d.polygon([(8,11),(14,9),(10,20)],fill=(120,170,220,255))            # 반사
    pts(im,'o',[(9,12),(10,11),(11,11)])
    d.line([(4,9),(21,3),(26,19),(9,26),(4,9)],fill=C('K'))
    pts(im,'C',[(22,4),(23,7),(24,10)]); pts(im,'K',[(16,24),(17,24)])
    return fin(im)

def egg():
    im,d=canvas()
    d.ellipse((2,17,27,25),fill=C('B'))                                   # 둥지 안쪽(뒤)
    d.ellipse((7,1,22,24),fill=C('Y'),outline=C('K'))                     # 알
    d.arc((8,2,21,23),300,60,fill=C('y'),width=2)
    pts(im,'o',[(11,5),(11,6),(12,4),(10,7),(10,8),(10,9)])
    d.chord((1,13,28,29),0,180,fill=C('D'),outline=C('K'))               # 둥지 앞
    for x in range(3,27,3): line(d,'O',[(x,22),(x+2,27)]); line(d,'B',[(x+2,21),(x,26)])
    line(d,'K',[(1,21),(28,21)])
    for x in (2,7,13,19,25): pts(im,'O',[(x,20),(x+1,19)])
    return fin(im)

def hoodie():
    im,d=canvas()
    d.polygon([(9,5),(20,5),(28,11),(25,17),(22,15),(22,27),(7,27),(7,15),(4,17),(1,11)],fill=C('W'))
    d.line([(9,5),(20,5),(28,11),(25,17),(22,15),(22,27),(7,27),(7,15),(4,17),(1,11),(9,5)],fill=C('K'))
    d.ellipse((10,3,19,10),fill=C('w'),outline=C('K'))                    # 후드
    d.ellipse((12,4,17,8),fill=(150,150,165,255))
    line(d,'w',[(9,26),(20,26)]); line(d,'w',[(21,16),(21,25)]); line(d,'K',[(14,11),(14,15)]); line(d,'K',[(16,11),(16,15)])
    d.rectangle((10,19,19,22),outline=C('w'))                             # 주머니
    pts(im,'K',[(14,16),(16,16)])
    return fin(im)

def fistitem():
    im,d=canvas()
    d.rounded_rectangle((4,7,26,26),6,fill=C('S'),outline=C('K'))
    for i in range(4): d.ellipse((5+i*5,4,11+i*5,11),fill=C('S'),outline=C('K'))
    d.rectangle((6,8,25,10),fill=C('S'))
    for i in range(1,4): line(d,'K',[(5+i*5,8),(5+i*5,13)])
    d.rounded_rectangle((5,15,19,22),3,fill=C('S'),outline=C('K'))
    line(d,'s',[(6,25),(24,25)]); line(d,'s',[(24,12),(24,24)]); pts(im,'o',[(7,6),(8,6),(12,6)]); pts(im,'r',[(17,18),(18,18)])
    return fin(im)

def medicine():
    im,d=canvas()
    d.polygon([(5,20),(19,6),(25,12),(11,26)],fill=C('W'))                # 튜브
    d.polygon([(19,6),(22,3),(28,9),(25,12)],fill=C('G'))                 # 뚜껑
    d.polygon([(10,15),(14,11),(20,17),(16,21)],fill=C('G'))              # 라벨
    d.polygon([(3,22),(6,19),(12,25),(9,28)],fill=C('w'))                 # 끝 주름
    for a,b in [((5,20),(19,6)),((19,6),(25,12)),((25,12),(11,26)),((11,26),(5,20)),((19,6),(22,3)),((22,3),(28,9)),((28,9),(25,12)),((3,22),(6,19)),((3,22),(9,28)),((9,28),(12,25))]: line(d,'K',[a,b])
    line(d,'g',[(16,21),(20,17)]); pts(im,'o',[(8,19),(9,18),(10,17),(20,6)]); line(d,'K',[(5,23),(8,26)])
    return fin(im)

def bug():
    im,d=canvas()
    for y in (12,17,22):                                                   # 다리
        line(d,'K',[(5,y-2),(9,y)]); line(d,'K',[(24,y-2),(20,y)])
    line(d,'K',[(11,5),(8,1)]); line(d,'K',[(18,5),(21,1)])                # 더듬이
    d.ellipse((9,4,20,12),fill=C('e'))                                     # 머리
    d.ellipse((7,9,22,27),fill=C('O'),outline=C('K'))                      # 몸
    line(d,'K',[(14,10),(14,26)]); line(d,'D',[(9,20),(13,24)]); line(d,'D',[(20,20),(16,24)])
    pts(im,'o',[(10,13),(10,14),(11,12)]); pts(im,'R',[(11,7),(17,7)])
    return fin(im)

ITEMS={'pad':pad,'egg':egg,'hoodie':hoodie,'fist':fistitem,'medicine':medicine,'bug':bug}
if __name__=='__main__':
    preview([f() for f in ITEMS.values()], '/tmp/claude-0/s/778810526536/scratchpad/px/items.png', 9)
