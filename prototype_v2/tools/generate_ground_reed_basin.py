# -*- coding: utf-8 -*-
"""South reed basin: rolling floodplain, winding channel, two bridges and a waterwatch shelter."""
from pathlib import Path
import json,math,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:'
X0,X1,Z0,Z1=240,367,24,151
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=4.2+2.4*math.sin((x-244)/16)*math.cos((z-40)/23)+1.3*math.sin((z+x)/19)
  H[x,z]=-60+max(0,min(8,edge//3,round(relief)))
wet=set()
for z in range(53,129):
 cx=307+round(7*math.sin((z-53)/17));radius=3+round(4*math.exp(-((z-66)/9)**2)+5*math.exp(-((z-119)/10)**2))
 for x in range(cx-radius,cx+radius+1):wet.add((x,z))
for x,z in wet:H[x,z]=-57
# banks and bridge approaches lie one block above water.
for x,z in wet:
 for q in neighbors(x,z):
  if q not in wet:H[q]=-56
relax(H,wet)
assert all(q in wet or H[q]>=-56 for x,z in wet for q in neighbors(x,z))
ways=[[(300,24),(300,40),(289,55),(286,78),(286,94),(292,113),(282,132),(292,151)],
 [(286,78),(300,78),(326,78),(344,84),(346,101),(367,109)],
 [(292,113),(308,113),(335,113),(346,101)],
 [(335,113),(343,132),(345,151)],[(345,90),(351,90),(355,90)],[(289,55),(266,63),(254,87),(240,91)]]
path,centers=routes(H,ways)
cross=path&wet
assert cross and all(abs(z-78)<=1 or abs(z-113)<=1 for x,z in cross)
# Build decks on water-crossing path, level at -55, over the water at -56.
deck=set()
for z in [78,113]:
 a=min(x for x,Z in wet if Z==z)-2;b=max(x for x,Z in wet if Z==z)+2
 for X in range(a,b+1):
  for Z in range(z-1,z+2):
   if (X,Z) in wet or H[X,Z]<=-56:deck.add((X,Z))
assert cross<=deck
upper={};top={};trees=[];reeds=[];flowers=[];rocks=[]
def put(x,y,z,t,bridge=False):
 if (x,z) not in H or y<=H[x,z] or ((x,z) in wet and not bridge):return False
 k=(x,y,z)
 if k in upper and upper[k]!=t:return False
 upper[k]=t;return True
for x,z in deck:assert put(x,-55,z,N+'beam',True)
# Waterwatch shelter: roof, posts, usable aisle and marker. Adjacent to east route.
x0,x1,z0,z1=351,361,87,94
reserved={(x,z) for x in range(x0-2,x1+3) for z in range(z0-2,z1+3)}
assert not reserved&wet
floor=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
for x in range(x0,x1+1):
 for z in range(z0,z1+1):
  top[x,z]=N+'stone'
  for y in range(H[x,z]+1,floor+1):put(x,y,z,N+'stone')
  if x in (x0,x1) and z in (z0,z1):
   for y in range(floor+1,floor+5):put(x,y,z,N+'beam')
  if x==x1 or z==z0:
   for y in range(floor+1,floor+3):put(x,y,z,N+'stone' if (x,z) not in [(x1,z0),(x0,z0),(x1,z1)] else N+'beam')
  put(x,floor+5,z,N+'roof')
for x in range(x0+1,x1):
 for z in range(z0+1,z1):put(x,floor+6,z,N+'roof')
marker=(359,floor+1,89);assert put(*marker,N+'survey_tag')
assert put(360,floor+1,92,N+'beam') and put(360,floor+2,92,N+'lamp')
# Keep the shelter entrance and road connected; no trees in paths or building.
rng=random.Random(6204)
for cx,cz,r in [(260,50,12),(273,84,9),(277,119,10),(336,52,11),(353,122,10),(323,142,9)]:
 for _ in range(90):
  x,z=cx+rng.randrange(-r,r+1),cz+rng.randrange(-r,r+1)
  cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in wet and q not in path and q not in reserved and q not in deck for q in cells) or any(math.hypot(x-a,z-b)<6 for a,b in trees):continue
  if not X0+3<=x<=X1-3 or not Z0+3<=z<=Z1-3:continue
  y=max(H[q] for q in cells)+rng.choice((3,4))
  for a in range(H[x,z]+1,y+1):assert put(x,a,z,N+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):assert put(x+dx,y,z+dz,N+'foliage')
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:assert put(x+dx,y+1,z+dz,N+'foliage')
  trees.append((x,z))
for x,z in sorted({q for w in wet for q in neighbors(*w)}-wet):
 if (x,z) not in path and (x,z) not in deck and rng.random()<.48 and put(x,H[x,z]+1,z,N+'north_reed'):reeds.append((x,z))
for cx,cz in [(276,61),(328,69),(272,105),(335,126)]:
 for _ in range(25):
  x,z=cx+rng.randrange(-5,6),cz+rng.randrange(-5,6)
  if (x,z) not in H or (x,z) in wet|path|deck|reserved or (x,H[x,z]+1,z) in upper:continue
  if put(x,H[x,z]+1,z,N+'north_bellflower'):flowers.append((x,z))
for cx,cz in [(289,73),(332,79),(287,119),(338,110)]:
 for x,z in [(cx,cz),(cx+1,cz),(cx,cz+1)]:
  if (x,z) in H and (x,z) not in wet|path|deck|reserved and (x,H[x,z]+1,z) not in upper:
   if put(x,H[x,z]+1,z,N+'moss'):rocks.append((x,z))
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<5 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-56):'minecraft:water' for x,z in wet}
solid=volumes(layers);liquid=volumes(water);assert_exact(layers,solid);assert_exact(water,liquid)
assert not set(water)&set(layers)
assert len(trees)>=20 and len(reeds)>40
data={'id':'reed_basin_04','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'wet':sorted(wet),'deck':sorted(deck),'trees':trees,'reeds':reeds,'flowers':flowers,'rocks':rocks,'marker':list(marker),'shelter':[x0,floor,z0,x1,floor+6,z1],'volumes':solid+liquid,'waterStart':len(solid),'columns':len(H)}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_reed_basin_plan.js').write_text('export const GROUND_REED_BASIN='+raw+';\nexport const GROUND_REED_BASIN_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('REED_BASIN',len(H),'columns',len(solid)+len(liquid),'volumes',len(wet),'water',len(deck),'deck',len(trees),'trees',len(reeds),'reeds',sha)
