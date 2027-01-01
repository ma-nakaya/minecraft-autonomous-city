# -*- coding: utf-8 -*-
"""Springwood: surveyed 144x144 region, lake, old pump house, overlook and independent routes."""
from pathlib import Path
import json,math,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=512,655,16,159
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  # low open orchard in west, high wooded ridges in NE and SE, sheltered valley between
  relief=3+7*math.exp(-((x-626)/27)**2-((z-38)/23)**2)+6*math.exp(-((x-620)/30)**2-((z-138)/25)**2)+2*math.sin((x-528)/18)*math.cos((z-65)/17)
  H[x,z]=-60+max(0,min(11,edge//2,round(relief)))
wet={(x,z) for x,z in H if ((x-585)/14)**2+((z-83)/21)**2<1+.12*math.sin((x+z)*.32)}
for q in wet:H[q]=-57
for x,z in wet:
 for dx in range(-4,5):
  for dz in range(-4,5):
   d=abs(dx)+abs(dz);v=x+dx,z+dz
   if 1<=d<=4 and v in H and v not in wet:H[v]=max(H[v],-55-d)
for x0,x1,z0,z1 in [(604,615,65,75),(615,624,135,143)]:
 height=min(H[x,z] for x in range(x0-1,x1+2) for z in range(z0-1,z1+2))
 for x in range(x0-1,x1+2):
  for z in range(z0-1,z1+2):H[x,z]=height
# Deep central pools, retaining a shallower ring for egress.
for x,z in wet:
 if all((x+dx,z+dz) in wet for dx in range(-2,3) for dz in range(-2,3)):H[x,z]=-58
relax(H,wet)
assert all(q in wet or H[q]>=-56 for x,z in wet for q in neighbors(x,z))
# Main paths join both surveyed existing entrances; one can circumvent the pool on either shore.
ways=[[(512,64),(530,64),(545,60),(560,53),(583,51),(605,53),(626,62),(645,66),(655,66)],
 [(512,119),(535,118),(548,119),(570,122),(591,120),(613,116),(636,116),(655,117)],
 [(545,60),(552,72),(550,83),(565,83),(606,83),(618,86),(626,62)],
 [(550,83),(548,99),(548,119)],[(618,86),(615,101),(613,116)],
 [(605,53),(608,44),(615,38),(628,32),(632,16)],
 [(613,116),(609,132),(619,132),(619,138)],[(609,132),(612,147),(634,149),(637,159)],[(605,53),(609,61),(609,65),(609,75),(618,86)],
 [(535,118),(536,107),(529,104)]]
path,centers=routes(H,ways);cross=path&wet
assert cross and all(abs(z-83)<=1 for x,z in cross)
deck=set()
for z in range(81,86):
 xx=[x for x,Z in wet if Z==z]
 for x in range(min(xx)-2,max(xx)+3):
  if (x,z) in wet or H[x,z]<=-56:deck.add((x,z))
assert cross<=deck
upper={};top={};trees=[];reeds=[];flowers=[];rocks=[];reserved=set();landmarks=[]
def put(x,y,z,t,bridge=False):
 if (x,z) not in H or y<=H[x,z] or ((x,z) in wet and not bridge):return False
 k=(x,y,z)
 if k in upper and upper[k]!=t:return False
 upper[k]=t;return True
steps={}
for x,z in deck:
 if (x,z) not in wet:
  for y in range(H[x,z]+1,-55):assert put(x,y,z,N+'stone')
 assert put(x,-55,z,N+'beam',True)
for z in range(81,86):
 for direction in (-1,1):
  edge=(min if direction<0 else max)(x for x,Z in deck if Z==z)
  x=edge+direction;last=-55
  while H[x,z]<last-1:
   floor=last-1;assert (x,z) not in wet
   for y in range(H[x,z]+1,floor+1):assert put(x,y,z,N+'stone')
   steps[x,z]=floor;last=floor;x+=direction
# Low side rails along the bridge, keeping a 3-wide navigable deck by putting rails at the sides on piers only.
for x in [576,582,588,594]:
 for z in [81,85]:
  if (x,z) in deck:assert put(x,-54,z,N+'beam',True)
# Spring pumping house, functional layout: two entrances, bench, tank stone rim, lamps, record desk.
x0,x1,z0,z1=604,615,65,75
reserved|={(x,z) for x in range(x0-2,x1+3) for z in range(z0-2,z1+3)}
assert not reserved&wet
floor=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
for x in range(x0,x1+1):
 for z in range(z0,z1+1):
  top[x,z]=N+'stone'
  for y in range(H[x,z]+1,floor+1):assert put(x,y,z,N+'stone')
  if x in (x0,x1) or z in (z0,z1):
   if z in (z0,z1) and x in (608,609,610):pass
   elif x in (x0,x1) and z in (z0,z1):
    for y in range(floor+1,floor+5):assert put(x,y,z,N+'beam')
   else:
    for y in range(floor+1,floor+4):assert put(x,y,z,N+('glass' if y==floor+2 and (x+z)%5==0 else 'stone'))
  # stepped roof with central high ridge and eave.
  assert put(x,floor+5+min(2,(x-x0)//2,(x1-x)//2),z,N+'roof')
marker=(612,floor+1,68);assert put(*marker,N+'survey_tag')
for x,z,t in [(605,68,'field_bench'),(613,72,'home_cargo_shelf'),(606,73,'home_stool'),(605,67,'lamp'),(614,74,'lamp')]:
 assert put(x,floor+1,z,N+t)
landmarks.append(['pump_house',x0,floor,z0,x1,floor+7,z1])
# Covered observation alcove in forest ridge: rough open stone arch, not a featureless marker.
x0,x1,z0,z1=615,624,135,143
reserved|={(x,z) for x in range(x0-2,x1+3) for z in range(z0-2,z1+3)}
floor2=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
for x in range(x0,x1+1):
 for z in range(z0,z1+1):
  top[x,z]=N+'moss'
  for y in range(H[x,z]+1,floor2+1):assert put(x,y,z,N+'stone')
  if z==z1 or x in (x0,x1):
   for y in range(floor2+1,floor2+4):assert put(x,y,z,N+'stone')
  if z>=z0+2:
   assert put(x,floor2+4+int(z>=z0+5),z,N+'stone')
side=(620,floor2+1,140);assert put(*side,N+'survey_tag');assert put(616,floor2+1,138,N+'lamp')
landmarks.append(['overlook',x0,floor2,z0,x1,floor2+5,z1])
# Orchard rest clearing, usable benches along a low central post, no reward box.
for x,z in [(525,102),(528,102),(525,106),(528,106)]:
 if (x,z) in path:continue
 assert put(x,H[x,z]+1,z,N+'home_stool');reserved.add((x,z))
for x,z in [(526,101),(526,107)]:
 assert put(x,H[x,z]+1,z,N+'lamp');reserved.add((x,z))
landmarks.append(['orchard_rest',525,H[525,104],101,529,H[529,104]+2,107])
# Forest and orchard clusters, keep all native paths clear.
rng=random.Random(10006)
for cx,cz,radius in [(532,42,11),(540,93,10),(526,136,12),(562,136,12),(563,36,12),(613,31,12),(637,48,12),(641,92,13),(641,137,12),(600,135,10),(572,107,8)]:
 for _ in range(130):
  x,z=cx+rng.randrange(-radius,radius+1),cz+rng.randrange(-radius,radius+1)
  cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in path|reserved|wet|deck|set(steps) for q in cells) or any(math.hypot(x-a,z-b)<6 for a,b in trees):continue
  if not X0+3<=x<=X1-3 or not Z0+3<=z<=Z1-3:continue
  y=max(H[q] for q in cells)+rng.choice((3,4,5))
  for a in range(H[x,z]+1,y+1):assert put(x,a,z,N+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):assert put(x+dx,y,z+dz,N+'foliage')
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:assert put(x+dx,y+1,z+dz,N+'foliage')
  trees.append((x,z))
for x,z in sorted({q for w in wet for q in neighbors(*w)}-wet):
 if (x,z) not in path|deck|reserved|set(steps) and rng.random()<.5 and put(x,H[x,z]+1,z,N+'north_reed'):reeds.append((x,z))
for cx,cz in [(529,94),(540,112),(565,59),(607,98),(629,133),(638,50),(562,131)]:
 for _ in range(22):
  x,z=cx+rng.randrange(-5,6),cz+rng.randrange(-5,6)
  if (x,z) not in H or (x,z) in wet|path|deck|reserved|set(steps) or (x,H[x,z]+1,z) in upper:continue
  if put(x,H[x,z]+1,z,N+'north_bellflower'):flowers.append((x,z))
for cx,cz in [(566,67),(603,104),(617,45),(637,60),(632,130),(555,128),(559,45),(640,101)]:
 for dx,dz,hh in [(0,0,4),(1,0,2),(-1,0,2),(0,1,3),(0,-1,1)]:
  q=cx+dx,cz+dz
  if q not in H or q in path|reserved|wet|deck|set(steps) or any((q[0],y,q[1]) in upper for y in range(H[q]+1,H[q]+hh+1)):continue
  for y in range(H[q]+1,H[q]+hh+1):assert put(q[0],y,q[1],N+'stone')
  rocks.append(q)
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<5 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-56):'minecraft:water' for x,z in wet}
solid=volumes(layers);liquid=volumes(water);assert_exact(layers,solid);assert_exact(water,liquid)
assert not any((x,y,z) in upper for x,z,a,b in water for y in range(a,b+1))
assert len(trees)>=70 and len(reeds)>=30 and len(flowers)>=50
p={'id':'springwood_06','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'wet':sorted(wet),'deck':sorted(deck),'steps':[[x,z,h] for (x,z),h in sorted(steps.items())],'trees':trees,'reeds':reeds,'flowers':flowers,'rocks':rocks,'marker':list(marker),'sideMarker':list(side),'landmarks':landmarks,'waterStart':len(solid),'volumes':solid+liquid,'columns':len(H)}
raw=json.dumps(p,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_springwood_plan.js').write_text('export const GROUND_SPRINGWOOD='+raw+';\nexport const GROUND_SPRINGWOOD_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('SPRINGWOOD',len(H),'columns',len(solid)+len(liquid),'volumes',len(wet),'water',len(deck),'deck',len(trees),'trees',len(reeds),'reeds',len(flowers),'flowers',sha)
