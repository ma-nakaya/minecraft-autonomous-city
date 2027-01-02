# -*- coding: utf-8 -*-
"""Kayeri: two connected springwood roads, a lived-in valley village and a guarded name-transport depot."""
from pathlib import Path
from collections import deque
import json,math,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=656,751,48,159
H={}
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=2.8+6*math.exp(-((x-710)/22)**2-((z-69)/20)**2)+5.2*math.exp(-((x-730)/19)**2-((z-140)/19)**2)+1.5*math.sin((x-651)/12)*math.cos((z-98)/14)-1.2*math.exp(-((x-688)/20)**2-((z-111)/18)**2)
  H[x,z]=-60+max(0,min(9,edge//2,round(relief)))
wet={(x,z) for x,z in H if ((x-713)/9)**2+((z-143)/7)**2<1+.13*math.sin(x*.5+z*.6)}
for q in wet:H[q]=-58
for x,z in wet:
 for q in neighbors(x,z):
  if q in H and q not in wet:H[q]=max(H[q],-57)
relax(H,wet)
footprints={'rita_home':(672,679,101,110),'sena_home':(682,692,96,106),'community_shed':(680,689,117,124),'merchant_store':(703,715,98,108),'transport_depot':(727,742,113,129),'stone_lookout':(710,717,74,80)}
for label,(a,b,c,d) in footprints.items():
 f=min(H[x,z] for x in range(a-1,b+2) for z in range(c-1,d+2));assert f>=-59
 for x in range(a-1,b+2):
  for z in range(c-1,d+2):H[x,z]=f
relax(H,wet)
ways=[[(656,66),(667,70),(676,78),(680,93),(683,109)],[(656,117),(666,119),(676,115),(683,110)],[(683,110),(695,111),(707,112),(721,119),(726,120)],[(721,119),(720,130),(703,134),(691,128),(672,133),(662,129),(656,117)],[(676,78),(692,76),(708,77),(720,83),(735,96),(745,108),(751,112)],[(735,96),(733,108),(726,120)],[(695,111),(709,109)],[(683,110),(678,107)],[(683,110),(687,106)],[(683,110),(684,116)],[(708,77),(712,77)],[(731,131),(735,142),(748,148),(751,148)]]
path,centers=routes(H,ways);assert not path&wet
upper={};top={};reserved=set();landmarks=[];entries={};building_floors={};objects={};rng=random.Random(130139)
def put(x,y,z,t):
 assert (x,z) in H and y>H[x,z] and (x,z) not in wet,(x,y,z,t)
 k=(x,y,z);assert k not in upper or upper[k]==t,(k,t,upper.get(k));upper[k]=t

def structure(label,door='south',wide=2,wall='plaster',roof='roof',height=4,ruined=False):
 a,b,c,d=footprints[label];f=min(H[x,z] for x in range(a,b+1) for z in range(c,d+1));assert all(H[x,z]==f for x in range(a,b+1) for z in range(c,d+1)),label
 building_floors[label]=f;cx=(a+b)//2;cz=(c+d)//2;door_cells={(x,d) for x in range(cx,cx+wide)} if door=='south' else {(b,z) for z in range(cz,cz+wide)} if door=='east' else {(a,z) for z in range(cz,cz+wide)}
 reserved.update((x,z) for x in range(a-2,b+3) for z in range(c-2,d+3));inside={(x,z) for x in range(a+1,b) for z in range(c+1,d)}
 for x in range(a,b+1):
  for z in range(c,d+1):
   top[x,z]=N+('stone' if label in ['transport_depot','stone_lookout'] else 'beam')
   if x in (a,b) or z in (c,d):
    if (x,z) in door_cells:
     for y in range(f+3,f+height+1):put(x,y,z,N+'beam')
    else:
     for y in range(f+1,f+height+1):
      is_corner=x in (a,b) and z in (c,d);window=(y==f+2 and not is_corner and (x+z)%5==0 and label!='transport_depot')
      if ruined and y>=f+3 and (x+2*z)%7==0:continue
      put(x,y,z,N+('beam' if is_corner or y==f+height else 'glass' if window else wall))
   # Off-center ridge with a different pitch than adjacent homes; not a flat box.
   dy=max(0,min(2,(x-a)//2,(b-x)//2));ry=f+height+1+dy
   if not ruined or (x+3*z)%8!=0:put(x,ry,z,N+roof)
 # Eaves on front and back, preserving door headroom.
 for x in range(a,b+1):
  for z in (c-1,d+1):
   if label!='transport_depot':put(x,f+height+1,z,N+roof)
 entry=(cx,f+1,d-1) if door=='south' else (b-1,f+1,cz) if door=='east' else (a+1,f+1,cz)
 entries[label]=entry;landmarks.append([label,a,f,c,b,f+height+3,d]);return f,inside

def furnish(label,x,z,t,above=0):
 f=building_floors[label];a,b,c,d=footprints[label];assert a<x<b and c<z<d,(label,x,z);put(x,f+1+above,z,N+t);objects[t+':'+label+':'+str(x)+','+str(z)]=[x,f+1+above,z]
# The named person's home has ordinary lived-in details and a real diary on the worktable.
f,_=structure('sena_home',wall='plaster',roof='roof',height=4)
for x,z,t in [(684,98,'bed'),(684,99,'bed_foot'),(690,98,'home_cupboard'),(690,100,'home_bookshelf'),(685,103,'home_dining_table'),(684,103,'home_stool'),(689,103,'home_map_desk'),(690,104,'home_wash_basin')]:furnish('sena_home',x,z,t)
furnish('sena_home',689,103,'survey_tag',1);diary=[689,f+2,103]
f,_=structure('rita_home',door='east',wall='plaster',roof='roof',height=3)
for x,z,t in [(674,103,'bed'),(674,104,'bed_foot'),(677,103,'home_cupboard'),(674,107,'home_dining_table'),(673,107,'home_stool'),(677,108,'home_wash_basin')]:furnish('rita_home',x,z,t)
rita_home=[675.5,f+1,105.5];rita_door=[678.5,f+1,105.5]
f,_=structure('community_shed',door='east',height=3,wide=3,wall='stone')
for x,z,t in [(682,119,'home_cargo_shelf'),(687,119,'field_bench'),(685,121,'home_dining_table'),(684,121,'home_stool'),(686,121,'home_stool'),(682,122,'lamp')]:furnish('community_shed',x,z,t)
rest=[686,f+1,121];bench=[687,f+1,119];rita_work=[683.5,f+1,120.5]
f,_=structure('merchant_store',wall='plaster',height=4)
for x,z,t in [(705,100,'home_cargo_shelf'),(706,100,'home_cargo_shelf'),(713,100,'home_cupboard'),(713,101,'home_cargo_shelf'),(709,103,'merchant_counter'),(708,104,'home_ledger_desk'),(712,105,'home_stool')]:
 # Use only known actual assets (counter/desk labels are convenience, not fake merchant inventory).
 k={'merchant_counter':'home_cargo_shelf','home_ledger_desk':'home_map_desk'}.get(t,t);furnish('merchant_store',x,z,k)
furnish('merchant_store',708,104,'survey_tag',1);trade_note=[708,f+2,104];merchant_spawn=[711.5,f+1,104.5]
f,_=structure('transport_depot',door='west',wide=3,wall='stone',roof='stone',height=5)
# Two rooms, actual sealed interior and a three-cell doorway. No story flags or automatic gate edits in terrain.
for z in range(114,129):
 for y in range(f+1,f+6):
  if z in (119,120,121) and y in (f+1,f+2):put(734,y,z,N+'metal')
  else:put(734,y,z,N+'stone')
for x,z,t in [(729,116,'home_cargo_shelf'),(731,116,'home_cargo_shelf'),(729,126,'home_parts_cabinet'),(740,116,'home_cargo_shelf'),(740,125,'home_cargo_shelf'),(738,124,'home_map_desk'),(738,116,'lamp'),(730,125,'lamp')]:furnish('transport_depot',x,z,t)
gate=[[734,y,z] for z in (119,120,121) for y in (f+1,f+2)];depot_floor=f;depot_entry=[728.5,f+1,120.5];depot_outer=[724.5,H[724,120]+1,120.5];prisoner=[738.5,f+1,120.5];boss=[739.5,f+1,118.5];depot_record=[738,f+2,124];furnish('transport_depot',738,124,'survey_tag',1)
# An elevated archery latch: actual target powers its adjacent native wire.
target=[733,depot_floor+3,117];wire=[732,depot_floor+3,117]
put(733,depot_floor+2,117,N+'stone');put(732,depot_floor+2,117,N+'stone')
put(*target,'minecraft:target');put(*wire,'minecraft:redstone_wire')
# Broken northern lookout. Not a flat uniform platform; some wall sections and roof have eroded.
f,_=structure('stone_lookout',wall='stone',roof='stone',height=3,ruined=True)
furnish('stone_lookout',715,77,'survey_tag');side=[715,f+1,77]
# Public sign at the edge of the crossroads, not blocking the existing road.
marker=(694,H[694,113]+1,113);put(*marker,N+'survey_tag');reserved.add((694,113))
# Irregular wind-shaped trees/rock clusters. Keep the broad valley and actual paths, separate habitat patches.
trees=[];flowers=[];rocks=[]
for cx,cz,rad in [(663,83,9),(670,137,12),(693,63,10),(714,57,11),(727,87,10),(744,68,6),(705,126,7),(742,148,8),(693,145,10),(732,138,8)]:
 for _ in range(80):
  x,z=cx+rng.randint(-rad,rad),cz+rng.randint(-rad,rad);cells=[(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)]
  if not all(q in H and q not in reserved|path|wet for q in cells) or any(math.hypot(x-a,z-b)<5 for a,b in trees):continue
  if not X0+3<=x<=X1-3 or not Z0+3<=z<=Z1-3:continue
  y=max(H[q] for q in cells)+rng.choice((3,3,4,5));coords={(x,k,z):N+'beam' for k in range(H[x,z]+1,y+1)}
  for dx in range(-2,3):
   for dz in range(-2,3):
    if abs(dx)+abs(dz)<=3 and (dx or dz) and not (abs(dx)+abs(dz)==3 and rng.random()<.35):coords[x+dx,y,z+dz]=N+'foliage'
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:coords[x+dx,y+1,z+dz]=N+'foliage'
  if any(q in upper for q in coords):continue
  for q,t in coords.items():put(*q,t)
  trees.append((x,z))
for cx,cz,rad in [(668,92,5),(685,88,6),(699,120,5),(711,138,6),(723,94,5),(704,63,5)]:
 for _ in range(18):
  x,z=cx+rng.randint(-rad,rad),cz+rng.randint(-rad,rad)
  if (x,z) not in H or (x,z) in reserved|path|wet or (x,H[x,z]+1,z) in upper:continue
  put(x,H[x,z]+1,z,N+'north_bellflower');flowers.append((x,z))
for cx,cz,hh in [(665,91,2),(691,66,3),(705,90,2),(720,104,3),(744,96,4),(725,145,3),(703,139,2)]:
 for dx,dz,h in [(0,0,hh),(1,0,1),(-1,0,2),(0,1,min(hh,2)),(0,-1,1)]:
  x,z=cx+dx,cz+dz;if_unused=False
  if (x,z) not in H or (x,z) in reserved|path|wet or any((x,y,z) in upper for y in range(H[x,z]+1,H[x,z]+h+1)):continue
  for y in range(H[x,z]+1,H[x,z]+h+1):put(x,y,z,N+('moss' if y==H[x,z]+h and (x+z)%3==0 else 'stone'))
  rocks.append((x,z))
# Physical paths are connected from each seam to the village and the depot entrance.
def floor_at(x,z):
 y=H[x,z]
 if all((x,y+i,z) not in upper for i in (1,2)):return y
 return None
for start in [(656,66),(656,117)]:
 found={start};todo=deque([start])
 while todo:
  x,z=todo.popleft();y=floor_at(x,z)
  if y is None:continue
  for q in neighbors(x,z):
   if q not in H or q in found or q in wet:continue
   yy=floor_at(*q)
   if yy is not None and abs(y-yy)<=1:found.add(q);todo.append(q)
 for waypoint in [(683,109),(726,120),(689,104),(675,105)]:assert waypoint in found,(start,waypoint,len(found))
 print('walk',start,len(found))
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('coast_sand' if (x,z) in wet else 'path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<4.5 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
water={(x,z,H[x,z]+1,-57):'minecraft:water' for x,z in wet if H[x,z]<-57};solid=volumes(layers);liquid=volumes(water);assert_exact(layers,solid);assert_exact(water,liquid)
assert len(trees)>25 and len(flowers)>35
p={'id':'kayeri_08','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'wet':sorted(wet),'trees':trees,'flowers':flowers,'rocks':rocks,'marker':list(marker),'sideMarker':side,'landmarks':landmarks,'entries':entries,'objects':objects,'diary':diary,'tradeNote':trade_note,'depotRecord':depot_record,'gate':gate,'target':target,'wire':wire,'depotFloor':depot_floor,'depotEntry':depot_entry,'depotOuter':depot_outer,'prisoner':prisoner,'boss':boss,'ritaHome':rita_home,'ritaDoor':rita_door,'ritaWork':rita_work,'merchantSpawn':merchant_spawn,'bench':bench,'rest':rest,'waterStart':len(solid),'volumes':solid+liquid,'columns':len(H)}
raw=json.dumps(p,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest();(R/'behavior_pack/scripts/ground_kayeri_plan.js').write_text('export const GROUND_KAYERI='+raw+';\nexport const GROUND_KAYERI_SHA='+json.dumps(sha)+';\n',encoding='utf8');print('KAYERI',len(H),'columns',len(solid)+len(liquid),'volumes',len(trees),'trees',len(flowers),'flowers',len(wet),'water',landmarks,sha)
