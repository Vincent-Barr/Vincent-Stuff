# Draws the tall wall and tall door sheets. Run from the project folder.
from PIL import Image, ImageDraw
B, H, K, G = (121,65,0,255), (195,113,0,255), (0,0,0,255), (121,121,121,255)

def north():  # 16x32: cap stones, big courses, a ledge, then a shaded footing
    im = Image.new('RGBA', (16, 32), B); d = ImageDraw.Draw(im)
    line = lambda y, c: d.line([(0,y),(15,y)], fill=c)
    line(0,H); line(1,H); line(2,K); d.line([(7,3),(7,5)], fill=K); line(6,K)
    for top, x in ((7,3), (13,11), (19,3)):
        line(top,H); d.point((x,top), fill=K); d.line([(x,top+1),(x,top+4)], fill=K); line(top+5,K)
    line(25,H); line(26,H); line(27,K)
    d.point((11,28), fill=K); d.point((11,29), fill=K); line(30,K); line(31,K)
    return im

N = north()
S = N.transpose(Image.FLIP_TOP_BOTTOM)
W = N.transpose(Image.TRANSPOSE)            # 32x16
E = W.transpose(Image.FLIP_LEFT_RIGHT)

def wide(a, across):
    im = Image.new('RGBA', (32,32))
    for i in (0,16): im.paste(a, (i,0) if across else (0,i))
    return im

nw = Image.new('RGBA', (32,32))
for y in range(32):
    for x in range(32):
        nw.putpixel((x,y), K if x == y else (N.getpixel((x%16,y)) if x > y else W.getpixel((x,y%16))))
corners = [nw, nw.transpose(Image.FLIP_LEFT_RIGHT), nw.transpose(Image.FLIP_TOP_BOTTOM), nw.transpose(Image.ROTATE_180)]
walls = Image.new('RGBA', (128,64))
for i, a in enumerate([wide(N,True), wide(S,True), wide(W,False), wide(E,False)]): walls.paste(a, (i*32,0))
for i, a in enumerate(corners): walls.paste(a, (i*32,32))
walls.save('assets/tiles/dungeon/DungeonTallWalls.png')

def door(open_):  # the north door, 32x32
    im = wide(N, True); d = ImageDraw.Draw(im)
    d.ellipse([3,1,28,26], fill=H, outline=K); d.rectangle([3,14,28,31], fill=H, outline=K)
    d.ellipse([7,5,24,22], fill=K); d.rectangle([7,14,24,31], fill=K)
    for x, y in ((3,14),(3,22),(24,14),(24,22),(15,1)): d.line([(x,y),(x+4 if x != 15 else x,y if x != 15 else y+4)], fill=K)
    if not open_:
        d.ellipse([9,7,22,20], fill=B); d.rectangle([9,14,22,31], fill=B)
        for x in (12,16,19): d.line([(x,9),(x,31)], fill=K)
        for y in (15,25): d.rectangle([9,y,22,y+2], fill=G, outline=K)
        d.rectangle([17,20,19,22], fill=H, outline=K)
    else:
        for i, y in enumerate((31,27)): d.line([(9+i*2,y),(22-i*2,y)], fill=B)
    return im

doors = Image.new('RGBA', (128,64))
for row, is_open in enumerate((False, True)):
    n = door(is_open)
    for i, a in enumerate([n, n.transpose(Image.FLIP_TOP_BOTTOM), n.transpose(Image.TRANSPOSE), n.transpose(Image.ROTATE_270)]):
        doors.paste(a, (i*32, row*32))
doors.save('assets/tiles/dungeon/DungeonTallDoors.png')
