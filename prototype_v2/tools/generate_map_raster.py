"""Generate independent color glyph atlas using original pixel art, no external assets.

Layout (glyph index in EA page):
  0..27   terrain tiles: class*2 + shade (2 height shades)
  28..41  ring tiles: class index, terrain color with a light inner frame
  42..45  cardinal letters N/E/S/W on dark ground
  64..175 self markers: 64 + yaw*14 + class
  176..   pin / mark / other markers: base + class
Palette is vivid map-symbol colors: strong blue water, bright green land,
warm roof, pale path lines, plain dark unknown. No speckle noise: a tile is
one flat color so lines and areas read at minimap size.
"""
from pathlib import Path
from generate_assets import Art,shade
from math import sin,cos,pi
R=Path(__file__).resolve().parents[1]
classes=[('unknown',(14,20,27)),('unrecorded',(58,64,66)),('water',(24,102,214)),('vegetation',(52,158,64)),('wood',(128,92,58)),('soil',(150,128,84)),('path',(216,186,120)),('stone',(118,128,132)),('roof',(198,84,62)),('metal',(104,140,150)),('light',(240,192,92)),('cavewall',(56,62,68)),('cavefloor',(138,141,130)),('void',(10,14,19))]
a=Art(256,256)
TONES=[-12,12]
def draw(n,c,s=1,m=None,yaw=0):
 x=(n%16)*16;y=(n//16)*16;col=classes[c][1];tone=TONES[s]
 a.rect(x,y,16,16,shade(col,tone))
 if m=='self':
  # Minecraft yaw 0 = south. Marker arrow points in the real orientation.
  vx=-sin(yaw*pi/4);vy=cos(yaw*pi/4);cx=x+7.5;cy=y+7.5
  for i in range(16):
   for j in range(16):
    dx=x+i-cx;dy=y+j-cy;along=dx*vx+dy*vy;perp=dx*(-vy)+dy*vx
    if -5<=along<=6 and abs(perp)<=(6-along)/2.0:a.px(x+i,y+j,(255,236,173) if abs(perp)<(6-along)/2.0-1 else (35,35,35))
 elif m:
  mc={'pin':(241,129,206),'mark':(255,218,100),'other':(100,223,232)}[m]
  for i in range(4,12):
   for j in range(4,12):
    if abs(i-7.5)+abs(j-7.5)<=4.5:a.px(x+i,y+j,mc if abs(i-7.5)+abs(j-7.5)<=3.2 else (30,30,30))
def draw_ring(n,c):
 x=(n%16)*16;y=(n//16)*16;col=classes[c][1]
 a.rect(x,y,16,16,shade(col,TONES[1]))
 frame=(228,231,224)
 for i in range(16):
  a.px(x+i,y,frame);a.px(x+i,y+15,frame);a.px(x,y+i,frame);a.px(x+15,y+i,frame)
LETTERS={
 'N':["X...X","XX..X","XX..X","X.X.X","X..XX","X..XX","X...X"],
 'E':["XXXXX","X....","X....","XXXX.","X....","X....","XXXXX"],
 'S':[".XXXX","X....","X....",".XXX.","....X","....X","XXXX."],
 'W':["X...X","X...X","X...X","X.X.X","X.X.X","XX.XX","X...X"],
}
def draw_letter(n,ch):
 x=(n%16)*16;y=(n//16)*16
 a.rect(x,y,16,16,classes[13][1])
 ink=(235,238,232)
 for r,row in enumerate(LETTERS[ch]):
  for cc,bit in enumerate(row):
   if bit=='X':
    for dx in range(2):
     for dy in range(2):a.px(x+3+cc*2+dx,y+1+r*2+dy,ink)
for i in range(len(classes)):
 for s in range(2):draw(i*2+s,i,s)
 draw_ring(28+i,i)
 for yaw in range(8):draw(64+yaw*14+i,i,1,'self',yaw)
 for base,marker in [(176,'pin'),(190,'mark'),(204,'other')]:draw(base+i,i,1,marker)
for k,ch in enumerate(['N','E','S','W']):draw_letter(42+k,ch)
a.save(R/'resource_pack/font/glyph_EA.png')
print('generated original PUA map raster atlas EA')
