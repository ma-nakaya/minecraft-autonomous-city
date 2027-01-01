# -*- coding: utf-8 -*-
"""Second original terrain tile: broad low meadow, real facility floorplans, drainage."""
from pathlib import Path
import math,json,hashlib,random
R=Path(__file__).resolve().parents[1];NS='lanternmap:'
X0,X1,Z0,Z1=240,335,-104,23
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  H[x,z]=-60+min(5,edge//4)
# Functional-looking drainage channel, contained physically; not a repeat of a mountain.
wet=set()
for z in range(-42,-20):
 x=313+round(3*math.sin((z+42)/8))
 for a in range(x-1,x+2):wet.add((a,z))
for q in wet:H[q]=-59
for x,z in wet:
 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1)):
  if q not in wet:H[q]=-58
for _ in range(24):
 changed=False
 for x,z in H:
  if (x,z) in wet:continue
  v=min([H[x,z]]+[H.get(q,-61)+1 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))])
  if v!=H[x,z]:H[x,z]=v;changed=True
 if not changed:break
assert all(abs(y-H.get(q,-61))<=1 for (x,z),y in H.items() for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1)))
assert all(q in wet or H[q]>=-58 for x,z in wet for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1)))
routes=[[(263,-104),(263,-97),(275,-92),(286,-87),(286,-76),(290,-57),(282,-25),(298,-5),(300,23)],
 [(286,-76),(281,-76)],[(286,-76),(293,-70),(301,-70)],[(290,-57),(298,-49),(307,-43)],[(282,-25),(264,-16),(240,-5)]]
def line(a,b):
 n=max(abs(b[0]-a[0]),abs(b[1]-a[1]),1);return [(round(a[0]+(b[0]-a[0])*i/n),round(a[1]+(b[1]-a[1])*i/n)) for i in range(n+1)]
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
top={};upper={};doors=[]
def put(x,y,z,t):
 assert (x,z) in H and y>H[x,z] and (x,z) not in wet,(x,y,z,t)
 k=x,y,z;assert k not in upper or upper[k]==t,(k,upper.get(k),t)
 upper[k]=t
def replace(x,y,z,t):upper[x,y,z]=t
def foundation(x0,x1,z0,z1):
 f=max(H[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):
   top[x,z]=NS+'path'
   for y in range(H[x,z]+1,f+1):put(x,y,z,NS+'stone')
 return f
def box(x0,x1,z0,z1,f,side,dz):
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):
   if x not in (x0,x1) and z not in (z0,z1):continue
   door=(x==(x1 if side=='east' else x0) and z in (dz,dz+1))
   for y in range(f+1,f+5):
    if door and y<=f+2:put(x,y,z,NS+'shop_door');doors.append([x,y,z]);continue
    t='beam' if x in (x0,x1) and z in (z0,z1) else 'glass' if y==f+2 and (x+z)%4==0 and not door else 'plaster'
    put(x,y,z,NS+t)
 for y,ax,bx,az,bz in [(f+5,x0,x1,z0,z1),(f+6,x0+1,x1-1,z0+1,z1-1),(f+7,x0+2,x1-2,z0+2,z1-2)]:
  for x in range(ax,bx+1):
   for z in range(az,bz+1):put(x,y,z,NS+'roof')
# Traveler's country inn: 17x15 with a common room, kitchen, walled bedrooms, wash nook.
f=foundation(264,280,-83,-69);box(264,280,-83,-69,f,'east',-76)
for z in range(-82,-69):
 if z in (-76,-75):continue
 for y in range(f+1,f+4):put(272,y,z,NS+'plaster')
for x in range(265,272):
 if x in (270,271):continue
 for y in range(f+1,f+4):put(x,y,-76,NS+'plaster')
# Beds with correct two cells and clear door corridor.
for x,z in [(266,-81),(266,-73)]:
 put(x,f+1,z,NS+'bed');put(x,f+1,z+1,NS+'bed_foot');put(x+2,f+1,z,NS+'home_cupboard');put(x+2,f+1,z+2,NS+'home_stool')
# Reception, dining, food preparation, storage and wash area. Clear central aisle.
for x,z,t in [(278,-81,'market_counter'),(277,-80,'home_bookshelf'),(275,-79,'home_dining_table'),(277,-79,'home_stool'),(275,-72,'home_forge_hearth'),(276,-72,'home_cupboard'),(278,-71,'home_wash_basin'),(277,-73,'home_cargo_shelf'),(274,-81,'lamp'),(269,-79,'lamp'),(269,-71,'lamp')]:put(x,f+1,z,NS+t)
rest=[277,f+1,-79];sign=[280,f+3,-78];replace(*sign,NS+'inn_sign')
# Separate storage/workshop with room division and native crafting table.
g=foundation(302,317,-76,-64);box(302,317,-76,-64,g,'west',-70)
for z in range(-75,-64):
 if z in (-70,-69):continue
 for y in range(g+1,g+4):put(309,y,z,NS+'plaster')
for x,z,t in [(305,-74,'home_cargo_shelf'),(306,-73,'field_bench'),(306,-66,'home_map_desk'),(311,-73,'home_cargo_shelf'),(314,-73,'home_cupboard'),(314,-67,'empty_crate'),(313,-67,'lamp')]:put(x,g+1,z,NS+t)
workbench=[306,g+1,-73];marker=[311,g+1,-67];put(*marker,NS+'survey_tag')
# Cultivated rows near water (scenic plots; no unearned crop reward).
for x in range(297,308):
 for z in range(-40,-24):
  if x%3==0 and (x,z) not in path:top[x,z]=NS+'moss'
# Woodland clumps and decorative lamp positions off the walking lane.
trees=[];rng=random.Random(5101)
for cx,cz in [(252,-35),(327,-8),(260,5),(323,-91)]:
 for _ in range(16):
  x,z=cx+rng.randrange(-7,8),cz+rng.randrange(-7,8)
  cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in wet and q not in path and q not in top for q in cells) or any(math.hypot(x-a,z-b)<6 for a,b in trees):continue
  if not X0+4<=x<=X1-4 or not Z0+4<=z<=Z1-4:continue
  t=max(H[q] for q in cells)+3
  for y in range(H[x,z]+1,t+1):put(x,y,z,NS+'beam')
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz):put(x+dx,t,z+dz,NS+'foliage')
  for dx,dz in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]:put(x+dx,t+1,z+dz,NS+'foliage')
  trees.append((x,z))
for x,z in [(265,-95),(289,-89),(284,-74),(297,-54),(285,-28),(304,14)]:
 if (x,z) in path or (x,z) in wet or (x,z) in top or any((x,y,z) in upper for y in range(H[x,z]+1,H[x,z]+8)):continue
 put(x,H[x,z]+1,z,NS+'beam');put(x,H[x,z]+2,z,NS+'lamp')
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=NS+'stone'
 layers[x,z,y,y]=top.get((x,z),NS+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<6 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-58):'minecraft:water' for x,z in wet}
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
assert all(v[0]//16==v[3]//16 and v[2]//16==v[5]//16 and v[1]>=-60 for v in volumes)
data={'id':'windgrain_02','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'channel':sorted(wet),'trees':trees,'marker':marker,'rest':rest,'sign':sign,'workbench':workbench,'doors':[doors[:4],doors[4:]],'structures':[{'id':'inn','bounds':[264,-83,280,-69],'floor':f},{'id':'workshop','bounds':[302,-76,317,-64],'floor':g}],'volumes':volumes,'waterStart':len(solid),'columns':len(H)}
assert all(len(q)==4 for q in data['doors'])
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);digest=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_village_plan.js').write_text('export const GROUND_VILLAGE='+raw+';\nexport const GROUND_VILLAGE_SHA='+json.dumps(digest)+';\n',encoding='utf8')
print('VILLAGE',len(H),'columns',len(volumes),'volumes',len(wet),'water',len(trees),'trees',digest)

