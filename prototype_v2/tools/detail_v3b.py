from pathlib import Path
import json, math, random
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1]
F=R/'behavior_pack/functions'
def lines(name):
 for line in (F/(name+'.mcfunction')).read_text(encoding='utf-8').splitlines():
  if line.startswith('function '):yield from lines(line[9:])
  elif line and not line.startswith('#'):yield line
# Build exact source occupancy for relevant volume; no live world reads.
def place(line,world):
 t=line.split(); n=6 if t[0]=='fill' else 3; v=list(map(int,t[1:1+n]));lo=v[:3];hi=v[3:] if n==6 else lo;b=t[n+1].split(':')[-1]
 for x in range(lo[0],hi[0]+1):
  for y in range(lo[1],hi[1]+1):
   for z in range(lo[2],hi[2]+1):world[x,y,z]=b
world={}
for line in lines('setup'):place(line,world)
original=world.copy();cmd=[]
def setb(x,y,z,b,allowed):
 if world.get((x,y,z),'air') not in allowed:return
 if world.get((x,y,z),'air')==b:return
 cmd.append(f'setblock {x} {y} {z} lanternmap:{b}')
 world[x,y,z]=b
houses=[(-19,-6,-16,-4,'inn'),(6,19,-16,-4,'workshop'),(6,19,7,18,'dispatch'),(-20,-7,6,15,'storehouse'),(68,88,-14,-4,'east home'),(65,72,7,17,'depot'),(85,94,8,18,'warehouse')]
for idx,(a,b,c,d,name) in enumerate(houses):
 # Stone plinths and upper beams follow the real wall footprint, only replacing plaster.
 for x in range(a,b+1):
  for z in [c,d]:
   setb(x,71,z,'stone',{'plaster'});setb(x,75,z,'beam',{'plaster'})
 for z in range(c+1,d):
  for x in [a,b]:
   setb(x,71,z,'stone',{'plaster'});setb(x,75,z,'beam',{'plaster'})
 # Framed side windows for formerly blank walls, with contrasting lintel/sill.
 for side in [a,b]:
  for z in range(c+3,d-1,5 if idx%2 else 4):
   for y in [73,74]:setb(side,y,z,'glass',{'plaster'})
   for dz in [-1,1]:
    for y in [73,74]:setb(side,y,z+dz,'beam',{'plaster'})
   setb(side,72,z,'stone',{'plaster'})
 # Front/back framed windows; never replace door or lamps.
 for z in [c,d]:
  for x in range(a+1,b):
   if original.get((x,73,z))!='glass':continue
   setb(x,72,z,'beam',{'plaster'});setb(x,75,z,'beam',{'plaster'})
   for dx in [-1,1]:
    for y in [73,74]:setb(x+dx,y,z,'beam',{'plaster'})
 # Small exterior shutters, recessed wall material differences, and eave supports.
 for x in range(a+2,b-1,3+idx%2):
  for z in [c,d]:setb(x,74,z,'beam' if idx%3 else 'stone',{'plaster'})
 # varied roof-colored rake/awning edge, unoccupied above 75
 for x in range(a,b+1,3):
  setb(x,76,c-1,'beam',{'roof','air'})
 # Different roof profiles: inn ridge, workshop ridge lantern, dispatch narrow raised vent.
 if idx in (0,1,2,3,4):
  mid=(c+d)//2
  for x in range(a+1,b):
   for z in ([mid] if idx in (0,2,3) else [mid-1,mid]):
    top=next((y for y in range(82,75,-1) if world.get((x,y,z),'air')=='roof'),None)
    if top is not None and top<82:setb(x,top+1,z,'roof' if idx!=2 else 'beam',{'air'})
 # Small roof-like sign/awning projection above front walkway, clear at head height.
 if idx in (0,1,2,4):
  door=(a+b)//2
  face=d if idx in (0,1,4) else c
  outside=face+1 if face==d else face-1
  for x in range(door-2,door+3):setb(x,75,outside,'beam' if idx==1 else 'roof',{'air'})
# Outdoor work props, deliberately tucked at verified spare wall patches, not graph corridors.
for x,z,kind in [(-21,-14,'inn'),(-21,-12,'inn'),(21,-17,'workshop'),(22,-17,'workshop'),(21,16,'dispatch'),(-22,12,'storehouse'),(66,20,'depot'),(92,20,'warehouse'),(90,20,'warehouse'),(67,-13,'east home')]:
 if world.get((x,70,z)) not in {'ground','path','plaster'}:continue
 if any(world.get((x,y,z),'air')!='air' for y in [71,72,73]):continue
 setb(x,71,z,'beam' if kind in {'inn','storehouse','warehouse'} else 'metal',{'air'})
 if (x+z)%2==0:setb(x,72,z,'roof' if kind=='inn' else 'beam',{'air'})
# Organic ground mottling, with modest hummocks on non-path exterior slopes only.
rng=random.Random(4401)
for x in range(-45,120):
 for z in range(-51,54):
  if 29<=x<=56 or (-24<=x<=28 and -30<=z<=28) or (55<=x<=98 and -27<=z<=31):continue
  if rng.random()>.045:continue
  y=next((y for y in range(70,47,-1) if world.get((x,y,z),'air') not in {'air'}),None)
  if y is None or world.get((x,y,z))!='ground':continue
  setb(x,y,z,'moss' if rng.random()<.7 else 'stone',{'ground'})
  if rng.random()<.08 and y<65 and all(world.get((x,yy,z),'air')=='air' for yy in [y+1,y+2]):setb(x,y+1,z,'ground',{'air'})
# Separate opt-in function; no setup changes.
(F/'detail_v3b.mcfunction').write_text('# New-world decoration only, run after setup. No changes to protected path or block IDs.\n'+'\n'.join(cmd)+'\n',encoding='utf-8')
# Geometry previews of near western buildings: actual visible voxel faces before and after.
colors={'ground':(107,127,80),'stone':(102,106,112),'plaster':(205,198,173),'beam':(99,69,48),'roof':(116,65,76),'path':(173,159,122),'lamp':(232,177,70),'glass':(108,164,171),'metal':(95,116,117),'moss':(94,114,67),'foliage':(66,107,70),'bed':(168,100,67),'bed_foot':(168,100,67)}
def render(w):
 im=Image.new('RGB',(960,680),(24,37,51));d=ImageDraw.Draw(im)
 def p(x,y,z):return (480+(x-z)*8,460+(x+z)*4-(y-70)*11)
 blocks=[(x,y,z) for (x,y,z),v in w.items() if v!='air' and -25<=x<=24 and -23<=z<=25 and 68<=y<=84]
 for x,y,z in sorted(blocks,key=lambda p:(p[0]+p[2],p[1],p[0])):
  col=colors.get(w[x,y,z],(100,100,100))
  for off,pts,shade in [((1,0,0),[(1,0,0),(1,1,0),(1,1,1),(1,0,1)],.68),((0,0,1),[(0,0,1),(0,1,1),(1,1,1),(1,0,1)],.83),((0,1,0),[(0,1,0),(1,1,0),(1,1,1),(0,1,1)],1)]:
   if w.get((x+off[0],y+off[1],z+off[2]),'air')!='air':continue
   d.polygon([p(x+i,y+j,z+k) for i,j,k in pts],fill=tuple(int(c*shade) for c in col))
 return im
im=Image.new('RGB',(1920,680));im.paste(render(original),(0,0));im.paste(render(world),(960,0));ImageDraw.Draw(im).text((10,10),'v3 original',fill='white');ImageDraw.Draw(im).text((970,10),'v3b detail',fill='white');im.save(R/'detail-v3b-preview.png')
print(len(cmd),'detail blocks')
