# -*- coding: utf-8 -*-
"""Recovery outpost: the people who guard roads, after the laboratory defeat.
Draft only until the eastern edge of Hollow is surveyed.
"""
from pathlib import Path
from collections import deque
import math,json,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=832,895,96,159
H={}
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=3+4.4*math.exp(-((x-865)/19)**2-((z-111)/17)**2)+2.9*math.exp(-((x-880)/15)**2-((z-147)/12)**2)+1.4*math.sin(x/8)*math.cos(z/11)
  H[x,z]=-60+max(0,min(8,edge//2,round(relief)))
relax(H,set())
sites={'inn':(841,850,116,125),'forge':(847,857,132,141),'guard_house':(858,870,116,130),'caravan':(864,875,137,145),'lookout':(879,885,111,118)}
for a,b,c,d in sites.values():
 f=min(H[x,z] for x in range(a-1,b+2) for z in range(c-1,d+2))
 for x in range(a-1,b+2):
  for z in range(c-1,d+2):H[x,z]=f
relax(H,set())
ways=[[(832,126),(840,129),(850,128),(862,132),(876,130),(890,127),(895,128)],[(840,129),(845,126)],[(850,128),(852,131)],[(862,132),(864,130)],[(862,132),(868,136)],[(876,130),(880,125),(882,118)],[(876,130),(882,139),(891,143)]]
path,centers=routes(H,ways)
upper={};top={};reserved=set();objects={};entries={};rooms={};rng=random.Random(1322027)
def put(x,y,z,t):
 assert (x,z) in H and y>H[x,z] and (x,y,z) not in upper,(x,y,z,t)
 upper[x,y,z]=t
def room(name,door='south',wall='plaster',height=4):
 a,b,c,d=sites[name];f=H[a,c];assert all(H[x,z]==f for x in range(a,b+1) for z in range(c,d+1))
 cx=(a+b)//2;cz=(c+d)//2
 doors={(x,d) for x in range(cx,cx+2)} if door=='south' else {(a,z) for z in range(cz,cz+2)}
 for x in range(a,b+1):
  for z in range(c,d+1):
   reserved.add((x,z));top[x,z]=N+'beam'
   if x in (a,b) or z in (c,d):
    for y in range(f+1,f+height+1):
     if (x,z) in doors and y<=f+2:continue
     t='beam' if x in (a,b) and z in (c,d) or y==f+height else 'glass' if y==f+2 and (x+z)%5==0 else wall
     put(x,y,z,N+t)
   ry=f+height+1+min(2,(x-a)//2,(b-x)//2)
   put(x,ry,z,N+'roof')
 entries[name]=[cx+.5,f+1,d-.5] if door=='south' else [a+1.5,f+1,cz+.5]
 rooms[name]=[a,f,c,b,f+height+3,d]
 return f
def furnish(name,f,x,z,key,t,above=0):
 a,b,c,d=sites[name];assert a<x<b and c<z<d
 put(x,f+1+above,z,N+t);objects[key]=[x,f+1+above,z]
f=room('inn')
for x,z,k,t in [(843,118,'inn_bed','bed'),(843,119,'inn_bed_foot','bed_foot'),(848,118,'inn_cupboard','home_cupboard'),(844,122,'inn_table','home_dining_table'),(845,122,'inn_rest','home_stool'),(846,120,'inn_wash','home_wash_basin')]:furnish('inn',f,x,z,k,t)
f=room('forge',door='west',wall='stone')
for x,z,k,t in [(849,134,'forge_bench','field_bench'),(855,134,'forge_parts','home_parts_cabinet'),(855,138,'forge_stock','home_cargo_shelf'),(851,137,'forge_table','home_map_desk'),(854,139,'forge_lamp','lamp')]:furnish('forge',f,x,z,k,t)
furnish('forge',f,855,136,'forge_bed','bed');furnish('forge',f,855,137,'forge_bed_foot','bed_foot');smith=[851.5,f+1,135.5];smith_home=[853.5,f+1,136.5]
f=room('guard_house',wall='stone',height=5)
for x,z,k,t in [(860,118,'guard_cupboard','home_cupboard'),(868,118,'guard_stock','home_cargo_shelf'),(865,120,'guard_table','home_map_desk'),(862,125,'guard_table2','home_dining_table'),(861,125,'guard_stool','home_stool'),(862,119,'guard_lamp','lamp')]:furnish('guard_house',f,x,z,k,t)
furnish('guard_house',f,865,120,'guard_record','survey_tag',1);furnish('guard_house',f,860,127,'guard_bed','bed');furnish('guard_house',f,860,128,'guard_bed_foot','bed_foot');mira=[864.5,f+1,124.5];mira_home=[860.5,f+1,126.5]
f=room('caravan',wall='plaster',height=3)
for x,z,k,t in [(866,139,'trade_stock1','home_cargo_shelf'),(867,139,'trade_stock2','home_cargo_shelf'),(873,139,'trade_stock3','home_cargo_shelf'),(873,142,'trade_desk','market_counter'),(870,141,'trade_stool','home_stool')]:furnish('caravan',f,x,z,k,t)
furnish('caravan',f,873,143,'trade_bed','bed');furnish('caravan',f,873,144,'trade_bed_foot','bed_foot');trader=[871.5,f+1,142.5];trader_home=[871.5,f+1,143.5];sign=[876,H[876,144]+1,144];put(*sign,N+'market_sign');objects['trade_sign']=sign
f=room('lookout',wall='stone',height=4);furnish('lookout',f,883,113,'lookout_record','survey_tag')
# Outpost yard deliberately not a featureless flat plateau. Real approach terrain and enemy patrol.
marker=[862,H[862,132]+1,132];put(*marker,N+'survey_tag')
# Small sheltered defensive training area: open entrance, uneven outside paths, no artificial corridor to next region.
for x,z in [(879,136),(880,136),(886,136),(887,136),(879,144),(880,144),(886,144),(887,144)]:
 for y in range(H[x,z]+1,H[x,z]+3):put(x,y,z,N+'stone')
for x,z in [(879,135),(887,145)]:
 put(x,H[x,z]+1,z,N+'lamp')
trees=[]
for cx,cz,rad in [(839,107,5),(844,151,6),(873,103,5),(893,141,4),(888,103,4)]:
 for _ in range(50):
  x,z=cx+rng.randint(-rad,rad),cz+rng.randint(-rad,rad);cells=[(x+dx,z+dz) for dx in (-1,0,1) for dz in (-1,0,1)]
  if not all(q in H and q not in reserved and q not in path for q in cells) or any(math.hypot(x-a,z-b)<4 for a,b in trees):continue
  y=H[x,z]+1;blocks={(x,k,z):N+'beam' for k in range(y,y+3)}
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1)]:blocks[x+dx,y+3,z+dz]=N+'foliage'
  if any(q in upper or q[1]<=H[q[0],q[2]] for q in blocks):continue
  upper.update(blocks);trees.append((x,z))
def clear(x,z):return all((x,H[x,z]+i,z) not in upper for i in (1,2))
start=(832,126);seen={start};todo=deque([start])
while todo:
 q=todo.popleft()
 for v in neighbors(*q):
  if v in H and v not in seen and clear(*v) and abs(H[q]-H[v])<=1:seen.add(v);todo.append(v)
for v in [(862,131),(851,135),(864,124),(882,140),(895,128)]:assert v in seen,(v,len(seen))
nodes=[]
for i,(cx,cz,kind) in enumerate([(839,107,'wood'),(844,151,'wood'),(873,103,'wood'),(893,141,'wood'),(838,109,'resin'),(875,104,'resin'),(890,144,'resin'),(857,105,'wood'),(836,147,'wood'),(890,115,'wood'),(879,152,'wood'),(840,150,'resin'),(892,113,'resin'),(879,150,'resin')]):
 candidates=[(x,z) for x in range(cx-4,cx+5) for z in range(cz-4,cz+5) if (x,z) in H and (x,z) not in path and (x,z) not in reserved and clear(x,z) and all(abs(x-a['pos'][0])+abs(z-a['pos'][2])>2 for a in nodes)]
 assert candidates,(cx,cz)
 x,z=min(candidates,key=lambda q:(q[0]-cx)**2+(q[1]-cz)**2)
 nodes.append({'id':'outpost_'+kind+'_'+str(i+1),'pos':[x,H[x,z]+1,z],'kind':kind})
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('path' if (x,z) in path else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
solid=volumes(layers);assert_exact(layers,solid)
p={'id':'guard_outpost_10','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'marker':marker,'sideMarker':objects['lookout_record'],'paths':centers,'trees':trees,'landmarks':rooms,'entries':entries,'objects':objects,'mira':mira,'miraHome':mira_home,'smith':smith,'smithHome':smith_home,'trader':trader,'traderHome':trader_home,'nodes':nodes,'patrol':[882.5,H[882,140]+1,140.5],'rest':objects['inn_rest'],'bench':objects['forge_bench'],'volumes':solid,'waterStart':len(solid),'columns':len(H)}
raw=json.dumps(p,separators=(',',':'));sha=hashlib.sha256(raw.encode()).hexdigest();(R/'behavior_pack/scripts/ground_guard_outpost_plan.js').write_text('export const GROUND_GUARD_OUTPOST='+raw+';\nexport const GROUND_GUARD_OUTPOST_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('OUTPOST DRAFT',len(H),'columns',len(solid),'volumes',len(seen),'reachable',len(trees),'trees',sha)
