# -*- coding: utf-8 -*-
"""Eastward dry hills: low rolling relief, winding wash, rock arch and an old waystation."""
from pathlib import Path
import math,json,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=368,511,16,159
H={};wash=set();clay=set()
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  hills=3.1+5*math.exp(-((x-415)/23)**2-((z-58)/35)**2)+5.3*math.exp(-((x-470)/30)**2-((z-117)/26)**2)+2*math.sin((x-365)/17)*math.cos((z-30)/23)
  H[x,z]=-60+max(0,min(10,edge//3,round(hills)))
  cx=442+7*math.sin((z-16)/17)
  w=abs(x-cx)
  if w<5.5: H[x,z]=min(H[x,z],-58+int(w/3));wash.add((x,z))
  if w<9 or (math.sin(x*.15+z*.06)+math.cos(z*.18-x*.04)>1.15):clay.add((x,z))
# Station foundation terrace blends into local grade.
x0,x1,z0,z1=465,476,102,112
for x in range(x0-1,x1+2):
 for z in range(z0-1,z1+2):
  H[x,z]=min(H[x,z],-55)
relax(H,set())
ways=[[(368,109),(390,108),(410,101),(430,97),(437,97),(455,89),(475,82),(491,68),(511,64)],
 [(390,108),(392,83),(404,61),(409,42),(415,16)],
 [(430,97),(419,114),(423,133),(435,159)],
 [(455,89),(466,96),(470,102),(470,112),(477,130),(486,159)],
 [(475,82),(476,61),(488,39),(490,16)],[(477,130),(496,126),(511,119)]]
path,centers=routes(H,ways)
upper={};top={};trees=[];rocks=[];rng=random.Random(6601)
def put(x,y,z,t):
 assert (x,z) in H and y>H[x,z],(x,y,z,H.get((x,z)))
 k=(x,y,z);assert k not in upper or upper[k]==t,(k,t,upper.get(k));upper[k]=t
# wind-worn native rock arch over primary footpath at 435..437. Hollow opening 5 wide, >=3 headroom.
archReserved={(x,z) for x in range(431,441) for z in range(91,104)}
archTop=max(H[x,z] for x in range(435,438) for z in range(93,102))+6
for x in range(435,438):
 for z in range(93,102):
  if z in (93,94,100,101):
   for y in range(H[x,z]+1,archTop+1):put(x,y,z,N+'stone')
  else:
   for y in range(archTop-(1 if z in (95,99) else 0),archTop+1):put(x,y,z,N+'stone')
for x,z in [(434,93),(438,93),(434,101),(438,101)]:
 for y in range(H[x,z]+1,min(archTop-1,H[x,z]+4)+1):put(x,y,z,N+'stone')
arch=[435,archTop,93,437,archTop,101]
# Old shelter with front/rear doorway, stone foundations, supported timber roof, real central aisle.
reserved={(x,z) for x in range(x0-2,x1+3) for z in range(z0-2,z1+3)}
floor=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
for x in range(x0,x1+1):
 for z in range(z0,z1+1):
  top[x,z]=N+'stone'
  for y in range(H[x,z]+1,floor+1):put(x,y,z,N+'stone')
  if x in (x0,x1) or z in (z0,z1):
   if z in (z0,z1) and x in (469,470,471):pass
   elif x in (x0,x1) and z in (z0,z1):
    for y in range(floor+1,floor+5):put(x,y,z,N+'beam')
   else:
    for y in range(floor+1,floor+3):put(x,y,z,N+'stone')
  put(x,floor+5,z,N+'roof')
for x in range(x0+1,x1):
 for z in range(z0+1,z1):put(x,floor+6,z,N+'roof')
marker=(473,floor+1,106);put(*marker,N+'survey_tag')
for x,z in [(466,105),(475,110)]:
 put(x,floor+1,z,N+'beam');put(x,floor+2,z,N+'lamp')
for x,z in [(466,109),(467,109),(466,110),(467,110)]:put(x,floor+1,z,N+'beam')
# Clusters of wind-bent trees break sightlines; dry wash itself remains open.
for cx,cz,r in [(390,52,13),(404,80,10),(389,135,11),(423,118,9),(470,50,12),(495,100,11),(493,143,9),(446,33,11)]:
 for _ in range(95):
  x,z=cx+rng.randrange(-r,r+1),cz+rng.randrange(-r,r+1);cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in path|reserved|archReserved|wash for q in cells) or any(math.hypot(x-a,z-b)<6 for a,b in trees):continue
  if not X0+3<=x<=X1-3 or not Z0+3<=z<=Z1-3:continue
  y=max(H[q] for q in cells)+rng.choice((3,4))
  for a in range(H[x,z]+1,y+1):put(x,a,z,N+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):put(x+dx,y,z+dz,N+'foliage')
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:put(x+dx,y+1,z+dz,N+'foliage')
  trees.append((x,z))
# Weathered stone spurs beside path bends. Avoid path, never form an enclosing wall.
for cx,cz in [(398,102),(414,94),(425,102),(443,90),(450,96),(483,78),(490,115),(412,45)]:
 for dx,dz,hh in [(0,0,3),(1,0,2),(-1,0,1),(0,1,2),(0,-1,1)]:
  q=(cx+dx,cz+dz)
  if q not in H or q in path|reserved|archReserved or any((q[0],y,q[1]) in upper for y in range(H[q]+1,H[q]+hh+1)):continue
  for y in range(H[q]+1,H[q]+hh+1):put(*[q[0],y,q[1]],N+'stone')
  rocks.append(q)
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('path' if (x,z) in path else 'clay_ground' if (x,z) in clay else 'moss' if any(math.hypot(x-a,z-b)<5 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
solid=volumes(layers);assert_exact(layers,solid)
assert len(trees)>30 and len(rocks)>10
data={'id':'eastway_05','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'wash':sorted(wash),'clay':sorted(clay),'trees':trees,'rocks':rocks,'marker':list(marker),'arch':arch,'shelter':[x0,floor,z0,x1,floor+6,z1],'volumes':solid,'waterStart':len(solid),'columns':len(H)}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest();(R/'behavior_pack/scripts/ground_eastway_plan.js').write_text('export const GROUND_EASTWAY='+raw+';\nexport const GROUND_EASTWAY_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('EASTWAY',len(H),'columns',len(solid),'volumes',len(wash),'wash',len(trees),'trees',len(rocks),'rocks',sha)
