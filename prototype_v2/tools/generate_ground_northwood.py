# -*- coding: utf-8 -*-
"""Northwood: broad grove, irregular spring lake, looping paths and survey ruin."""
from pathlib import Path
import math,json,hashlib,random
from terrain_core import neighbors,relax,routes,line,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:'
X0,X1,Z0,Z1=206,333,-352,-225
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=round(4.5+1.8*math.sin((x-222)/13)+1.4*math.cos((z+310)/18))
  H[x,z]=-60+max(0,min(8,edge//4,relief))
# Two overlapping basins and a winding narrow inlet. Flat water, natural sand and gentle rim.
wet=set()
for x,z in H:
 d1=((x-298)/16)**2+((z+297)/19)**2;d2=((x-306)/10)**2+((z+313)/11)**2
 if min(d1,d2)<1+.10*math.sin(z*.4):wet.add((x,z))
for z in range(-328,-311):
 cx=309+round(3*math.sin((z+328)/5))
 for x in range(cx-1,cx+2):wet.add((x,z))
# Place basin floor one block below water: stable containment, no water-edge cliff.
for x,z in wet:H[x,z]=-57
for x,z in wet:
 for q in neighbors(x,z):
  if q not in wet:H[q]=-56
relax(H,wet)
assert all(q in wet or H[q]>=-56 for x,z in wet for q in neighbors(x,z))
# Main track aligns precisely with meadow north exit x251. Alternate east/north paths.
way=[[(251,-225),(251,-242),(254,-260),(249,-278),(249,-300),(244,-325),(249,-352)],
 [(254,-260),(268,-256),(290,-255),(312,-253),(333,-251)],
 [(249,-278),(262,-281),(279,-283)],[(249,-300),(262,-314),(271,-321),(283,-332),(311,-337),(333,-336)],
 [(244,-325),(227,-323),(206,-321)]]
path,centers=routes(H,way)
assert not path&wet
top={};upper={};trees=[];flowers=[];reeds=[]
def put(x,y,z,t):
 if (x,z) not in H or y<=H[x,z] or (x,z) in wet:return False
 k=(x,y,z)
 if k in upper and upper[k]!=t:return False
 upper[k]=t;return True
# Survey ruin sits at the end of a side trail, with a real entrance and central aisle.
x0,x1,z0,z1=267,277,-326,-317
floor=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
reserved={(x,z) for x in range(x0-2,x1+3) for z in range(z0-2,z1+3)}
assert not reserved&wet
for x in range(x0,x1+1):
 for z in range(z0,z1+1):
  top[x,z]=N+'stone'
  for y in range(H[x,z]+1,floor+1):put(x,y,z,N+'stone')
  if x in (x0,x1) or z in (z0,z1):
   if z==z1 and x in (271,272,273):continue
   if z==z0 and 270<=x<=274:continue
   h=4 if (x in (x0,x1) and z in (z0,z1)) else 2+(x+z)%2
   for y in range(floor+1,floor+h+1):put(x,y,z,N+'stone')
for x in (270,274):
 for y in range(floor+1,floor+5):put(x,y,z1,N+'stone')
for x in range(270,275):put(x,floor+5,z1,N+'stone')
# An intact roof fragment and survey pedestal visually connect to the ruined arch.
for x in range(x0,x0+3):
 for z in range(z0,z0+4):put(x,floor+5,z,N+'stone')
marker=(272,floor+1,-323);assert put(*marker,N+'survey_tag')
put(268,floor+1,-322,N+'beam');put(268,floor+2,-322,N+'lamp')
# Forest stands: denser than the meadow, asymmetric groves and a lakeside opening.
rng=random.Random(5409)
for cx,cz,radius,n in [(222,-250,13,20),(310,-244,13,18),(231,-290,15,26),(270,-291,12,18),(324,-282,7,15),(225,-341,12,18),(296,-344,10,18),(320,-321,9,18)]:
 for _ in range(n*3):
  x,z=cx+rng.randrange(-radius,radius+1),cz+rng.randrange(-radius,radius+1)
  cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in wet and q not in path and q not in reserved for q in cells) or any(math.hypot(x-a,z-b)<5.0 for a,b in trees):continue
  if not X0+3<=x<=X1-3 or not Z0+3<=z<=Z1-3:continue
  h=max(H[q] for q in cells)+rng.choice((3,4,5))
  for y in range(H[x,z]+1,h+1):assert put(x,y,z,N+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):assert put(x+dx,h,z+dz,N+'foliage')
  for dx,dz in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]:assert put(x+dx,h+1,z+dz,N+'foliage')
  trees.append((x,z))
# Wet-bank reed clusters and woodland bellflower glades. No harvest reward until separate ecology.
for x,z in sorted({q for w in wet for q in neighbors(*w)}-wet):
 if (x,z) not in path and (x,z) not in reserved and rng.random()<.28 and put(x,H[x,z]+1,z,N+'north_reed'):reeds.append((x,z))
for cx,cz in [(239,-254),(269,-275),(261,-308),(294,-337)]:
 for _ in range(23):
  x,z=cx+rng.randrange(-7,8),cz+rng.randrange(-6,7)
  if (x,z) not in H or (x,z) in path or (x,z) in wet or (x,z) in reserved:continue
  if (x,z) not in flowers and all((x,y,z) not in upper for y in (H[x,z]+1,H[x,z]+2)) and put(x,H[x,z]+1,z,N+'north_bellflower'):flowers.append((x,z))
# Show actual path signs/lights at two forks.
for x,z in [(252,-228),(264,-256),(277,-283),(248,-300),(279,-333)]:
 if (x,z) not in path and (x,z) not in wet and (x,z) not in reserved and put(x,H[x,z]+1,z,N+'beam'):put(x,H[x,z]+2,z,N+'lamp')
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<7 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-56):'minecraft:water' for x,z in wet}
solid=volumes(layers);liquid=volumes(water);assert_exact(layers,solid);assert_exact(water,liquid)
assert len(trees)>=75 and len(flowers)>20 and len(reeds)>10
data={'id':'northwood_03','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'lake':sorted(wet),'trees':trees,'flowers':flowers,'reeds':reeds,'marker':list(marker),'ruin':[x0,floor,z0,x1,floor+5,z1],'volumes':solid+liquid,'waterStart':len(solid),'columns':len(H)}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_northwood_plan.js').write_text('export const GROUND_NORTHWOOD='+raw+';\nexport const GROUND_NORTHWOOD_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('NORTHWOOD',len(H),'columns',len(solid)+len(liquid),'volumes',len(wet),'water',len(trees),'trees',len(flowers),'flowers',len(reeds),'reeds',sha)
