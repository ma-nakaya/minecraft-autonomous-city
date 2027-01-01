# -*- coding: utf-8 -*-
"""Reusable ground tile schema: pure generation, write volumes disjoint and chunk bounded."""
import json,math,hashlib,random
from pathlib import Path
R=Path(__file__).resolve().parents[1]
X0,X1,Z0,Z1=206,301,-224,-105
NS='lanternmap:'
# Grade rises from existing x205 floor -60 and native surrounding base, with no abrupt cliffs.
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  broad=min(11,edge//4)
  wave=round(1.6*math.sin((x-220)/18)*math.sin((z+180)/23))
  H[x,z]=-60+max(0,min(broad,max(0,broad+wave)))
# A small contained spring pond and broad gentle bank. 1-block max local grade.
wet=set()
for (x,z),y in H.items():
 d=math.hypot((x-265)*.80,z+182)
 if d<=13:H[x,z]=min(y,-56+int(d/3))
 if d<=7:H[x,z]=min(H[x,z],-56);wet.add((x,z))
for x,z in wet:
 for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]:
  if q not in wet:H[q]=-55
# Road bends along the bank; branch paths provide alternative routes.
routes=[[(206,-176),(220,-174),(234,-165),(248,-159),(265,-153),(283,-149),(301,-147)],
        [(234,-165),(224,-151),(235,-133),(255,-122),(263,-105)],
        [(265,-153),(277,-168),(287,-177),(301,-181)],
        [(220,-174),(225,-190),(241,-202),(251,-224)]]
def line(a,b):
 n=max(abs(b[0]-a[0]),abs(b[1]-a[1]),1)
 return [(round(a[0]+(b[0]-a[0])*i/n),round(a[1]+(b[1]-a[1])*i/n)) for i in range(n+1)]
path=set();centers=[]
for route in routes:
 seq=[]
 for a,b in zip(route,route[1:]):seq+=line(a,b)
 centers.append(list(dict.fromkeys(seq)))
 for x,z in seq:
  for dx in (-1,0,1):
   for dz in (-1,0,1):
    if (x+dx,z+dz) in H:path.add((x+dx,z+dz))
assert not path&wet
# Relax any slope greater than 1 while retaining the water-containment ring.
for _ in range(24):
 changed=False
 for x,z in H:
  if (x,z) in wet:continue
  around=[H.get(q,-61)+1 for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)] ]
  new=min([H[x,z]]+around)
  if new!=H[x,z]:H[x,z]=new;changed=True
 if not changed:break
for x,z in wet:
 assert all(q in wet or H[q]>=-55 for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)])
for (x,z),y in H.items():
 assert all(abs(y-H.get(q,-61))<=1 for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]),(x,z,y,[(q,H.get(q,-61)) for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]])
upper={}
def put(x,y,z,typ):
 assert (x,z) in H and y>H[x,z] and (x,z) not in wet,(x,y,z,typ)
 old=upper.get((x,y,z));assert old in (None,typ),(x,y,z,old,typ)
 upper[x,y,z]=typ
# Original wooded clusters and open meadow, not dense prop grid.
trees=[]
rng=random.Random(4900)
for cx,cz in [(230,-202),(240,-214),(282,-208),(288,-126),(222,-125)]:
 for _ in range(14):
  x,z=cx+rng.randrange(-8,9),cz+rng.randrange(-7,8)
  cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in wet and q not in path for q in cells) or any(math.hypot(x-a,z-b)<6 for a,b in trees):continue
  if not X0+4<=x<=X1-4 or not Z0+4<=z<=Z1-4:continue
  top=max(H[q] for q in cells)+3
  for y in range(H[x,z]+1,top+1):put(x,y,z,NS+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):put(x+dx,top,z+dz,NS+'foliage')
  for dx,dz in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]:put(x+dx,top+1,z+dz,NS+'foliage')
  trees.append((x,z))
# An actual sheltered field station that is visible from the fork, with accessible entrance.
cx,cz=251,-148
assert not any(abs(x-cx)<5 and abs(z-cz)<5 for x,z in trees)
floor=max(H[x,z] for x in range(cx-3,cx+4) for z in range(cz-2,cz+3))
for x in range(cx-3,cx+4):
 for z in range(cz-2,cz+3):
  for y in range(H[x,z]+1,floor+1):put(x,y,z,NS+'stone')
for x in (cx-3,cx+3):
 for z in (cz-2,cz+2):
  for y in range(floor+1,floor+5):put(x,y,z,NS+'beam')
for x in range(cx-3,cx+4):
 for z in range(cz-2,cz+3):put(x,floor+5,z,NS+'roof')
for x in range(cx-2,cx+3):
 for z in range(cz-1,cz+2):put(x,floor+6,z,NS+'roof')
put(cx-2,floor+1,cz+1,NS+'beam');put(cx-2,floor+2,cz+1,NS+'lamp');marker=(cx+1,floor+1,cz+1);put(*marker,NS+'survey_tag')
# Trail lighting only outside walk lane, roof and pond.
for x,z in [(219,-171),(241,-162),(269,-149),(294,-144),(261,-113)]:
 if (x,z) in path or (x,z) in wet or any((x,y,z) in upper for y in range(H[x,z]+1,H[x,z]+8)):continue
 put(x,H[x,z]+1,z,NS+'beam');put(x,H[x,z]+2,z,NS+'lamp')
# Merge x-runs of same material and span; confined within one 16x16 chunk.
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=NS+'stone'
 layers[x,z,y,y]=NS+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<6 for a,b in trees) else 'ground')
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-55):'minecraft:water' for x,z in wet if H[x,z]<-55}
def runs(cells):
 rows={}
 for (x,z,y,Y),typ in cells.items():rows.setdefault((z,y,Y,typ,x//16),[]).append(x)
 result=[]
 for (z,y,Y,t,ch),xs in sorted(rows.items()):
  xs=sorted(xs);a=b=xs[0]
  for x in xs[1:]:
   if x==b+1:b=x
   else:result.append([a,y,z,b,Y,z,t]);a=b=x
  result.append([a,y,z,b,Y,z,t])
 return result
solid=runs(layers);w=runs(water);volumes=solid+w
assert len(volumes)<20000 and all(v[0]//16==v[3]//16 and v[2]//16==v[5]//16 and v[1]>=-60 for v in volumes)
data={'id':'east_meadow_01','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'pond':sorted(wet),'trees':trees,'marker':list(marker),'volumes':volumes,'waterStart':len(solid),'columns':len(H)}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);digest=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_tile_plan.js').write_text('export const GROUND_TILE='+raw+';\nexport const GROUND_TILE_SHA='+json.dumps(digest)+';\n',encoding='utf8')
print('TILE',len(H),'columns',len(volumes),'volumes',len(wet),'pond cells',len(trees),'trees',digest)

