from pathlib import Path
from PIL import Image,ImageDraw
r=Path(__file__).resolve().parents[1]
a={}
def lines(name):
 for line in (r/'behavior_pack/functions'/f'{name}.mcfunction').read_text(encoding='utf-8').splitlines():
  if line.startswith('function '):yield from lines(line[9:])
  else:yield line
for line in lines('setup'):
 if line.startswith('#') or not line:continue
 t=line.split();n=6 if t[0]=='fill' else 3;v=list(map(int,t[1:1+n]));lo=v[:3];hi=v[3:] if n==6 else lo;b=t[n+1]
 for x in range(lo[0],hi[0]+1):
  for z in range(lo[2],hi[2]+1):
   if b=='minecraft:air':
    if (x,z) in a and lo[1]<=a[x,z][0]<=hi[1]:a.pop((x,z))
   elif (x,z) not in a or hi[1]>=a[x,z][0]:a[x,z]=(hi[1],b)
im=Image.new('RGB',(668,428),'#14202b');d=ImageDraw.Draw(im)
for (x,z),(y,b) in a.items():
 c=(65+(y-48)*4,90+(y-48)*3,65) if 'roof' not in b else (165,80,78)
 d.rectangle(((x+46)*4,(z+52)*4,(x+47)*4-1,(z+53)*4-1),fill=c)
im.save(r/'terrain-preview.png')
