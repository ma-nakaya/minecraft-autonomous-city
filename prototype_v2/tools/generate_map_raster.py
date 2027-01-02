"""Generate independent color glyph atlas using original pixel art, no external assets."""
from pathlib import Path
from generate_assets import Art,shade
from math import sin,cos,pi
R=Path(__file__).resolve().parents[1]
classes=[('unknown',(18,26,33)),('unrecorded',(65,72,74)),('water',(45,107,153)),('vegetation',(64,121,71)),('wood',(120,87,58)),('soil',(140,126,85)),('path',(190,170,123)),('stone',(110,121,125)),('roof',(151,77,71)),('metal',(98,130,139)),('light',(229,180,83)),('cavewall',(61,67,72)),('cavefloor',(134,137,128)),('void',(12,18,23))]
a=Art(256,256)
def draw(n,c,s=1,m=None,yaw=0):
 x=(n%16)*16;y=(n//16)*16;col=classes[c][1];tone=[-22,-7,8,23][s]
 # Completely filled tile: no border/grid line. Minor texture is solely stylistic.
 a.rect(x,y,16,16,shade(col,tone))
 for i in range(16):
  for j in range(16):
   if (i*13+j*7+c*17)%37==0 and c>1:a.px(x+i,y+j,shade(col,tone+9))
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
for i in range(len(classes)):
 for s in range(4):draw(i*4+s,i,s)
 for yaw in range(8):draw(64+yaw*14+i,i,1,'self',yaw)
 for base,marker in [(176,'pin'),(190,'mark'),(204,'other')]:draw(base+i,i,1,marker)
a.save(R/'resource_pack/font/glyph_EA.png')
print('generated original PUA map raster atlas EA')
