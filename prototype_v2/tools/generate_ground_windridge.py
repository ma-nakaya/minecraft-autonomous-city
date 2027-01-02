# -*- coding: utf-8 -*-
'''An original windy ridge: two connected forest roads, asymmetric grassy hills, stone shelter and outlook.'''
from pathlib import Path
from collections import deque
import math,json,hashlib,random
from terrain_core import neighbors,relax,routes,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:'
X0,X1,Z0,Z1=334,413,-352,-225
H={}
def mound(x,z,cx,cz,sx,sz,ang,strength):
 a=math.radians(ang);u=(x-cx)*math.cos(a)+(z-cz)*math.sin(a);v=-(x-cx)*math.sin(a)+(z-cz)*math.cos(a)
 return strength*math.exp(-((u/sx)**2+(v/sz)**2))
for z in range(Z0,Z1+1):
 for x in range(X0,X1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=1+mound(x,z,380,-312,25,12,-32,14)+mound(x,z,390,-278,17,26,-15,7)+mound(x,z,355,-247,14,8,25,4)-mound(x,z,367,-291,12,25,27,3)
  H[x,z]=-60+max(0,min(edge,round(relief)))
# A natural low pass and a saddle: broad smooth height field, no repeated identical mounds.
for x,z in H:
 axis=-256-0.29*(x-X0)+3*math.sin((x-X0)/15)
 if abs(z-axis)<4:H[x,z]=min(H[x,z],-57+int(abs(z-axis)//2))
# Landmark terraces at distinct levels. Reserve their ground, lower only to the minimum existing height.
tower=(379,-311);shelter=(371,-259)
def flat(center,rx,rz):
 cx,cz=center;cells={(x,z) for x in range(cx-rx,cx+rx+1) for z in range(cz-rz,cz+rz+1)}
 level=min(H[q] for q in cells)
 for q in cells:H[q]=level
 return cells
tbase=flat(tower,4,4);sbase=flat(shelter,5,4)
relax(H,set())
# Lower any variation introduced by relaxation over the flat plateaus.
for cells in (tbase,sbase):
 level=min(H[q] for q in cells)
 for q in cells:H[q]=level
relax(H,set())
# Both forest trails cross the west seam; the ridge route and lower valley are connected.
way=[[(334,-336),(348,-331),(356,-326),(366,-326),(377,-330),(392,-325),(410,-319),(413,-319)],
 [(334,-251),(346,-253),(356,-260),(369,-268),(382,-272),(394,-266),(413,-258)],
 [(351,-329),(354,-316),(360,-307),(365,-294),(365,-280),(369,-268)],
 [(366,-326),(372,-318),(379,-316),(379,-315)],
 [(369,-268),(370,-265),(371,-264)]]
path,centers=routes(H,way)
top={};upper={};trees=[];rocks=[];flowers=[]
reserved={(x,z) for cx,cz in (tower,shelter) for x in range(cx-7,cx+8) for z in range(cz-6,cz+7)}
def put(x,y,z,t):
 if (x,z) not in H or y<=H[x,z]:return False
 k=(x,y,z)
 if k in upper and upper[k]!=t:return False
 upper[k]=t;return True
def floor(cells):
 level=min(H[q] for q in cells)
 assert all(H[q]==level for q in cells),('terrace not flat',level)
 for q in cells:top[q]=N+'stone'
 return level
fy=floor(tbase);cx,cz=tower
# Ruined open lookout: uneven masonry, two surviving vertical silhouettes, real doorway.
for x,z in sorted(tbase):
 if x not in (cx-3,cx+3) and z not in (cz-3,cz+3):continue
 if z==cz-3 and cx-1<=x<=cx+1:continue
 if x==cx+3 and cz<=z<=cz+2:continue
 h=2+((x*17+z*7)%3)
 if (x,z) in ((cx-3,cz-3),(cx+3,cz-3)):h=9
 if (x,z)==(cx-3,cz+3):h=6
 for y in range(fy+1,fy+h+1):assert put(x,y,z,N+'stone')
# Asymmetric arch and broken beam across the front from two tall supports.
for x in range(cx-2,cx+3):assert put(x,fy+7,cz-3,N+'stone')
for x in (cx-2,cx+2):assert put(x,fy+8,cz-3,N+'stone')
for z in (cz,cz+1):assert put(cx-2,fy+1,z,N+'beam')
marker=(cx,fy+1,cz+1);assert put(*marker,N+'survey_tag')
# Natural stone shelter: irregular rocky shell with an open north-facing mouth, real interior.
sy=floor(sbase);sx,sz=shelter
for x,z in sorted(sbase):
 dx,dz=x-sx,z-sz
 if dx*dx/24+dz*dz/15>1.23:continue
 interior=abs(dx)<=2 and -4<=dz<=1
 h=3+(abs(dx*31+dz*19)%3)
 if interior:
  if dz>=-1:assert put(x,sy+4,z,N+'stone')
  continue
 if dz< -1 and abs(dx)<3:continue
 for y in range(sy+1,sy+h+1):assert put(x,y,z,N+'stone')
cache=(sx,sy+1,sz+1);assert put(*cache,N+'cache')
# Sparse, varied trees in true clusters rather than grid or uniform coverage.
rng=random.Random(11809)
clusters=[(345,-315,9,12),(360,-345,8,10),(400,-343,9,12),(398,-285,8,11),(348,-239,8,9),(403,-238,7,7)]
for gx,gz,radius,n in clusters:
 for _ in range(n*5):
  if sum(math.hypot(x-gx,z-gz)<=radius for x,z in trees)>=n:break
  x,z=gx+rng.randrange(-radius,radius+1),gz+rng.randrange(-radius,radius+1)
  cells={(x+dx,z+dz) for dx in range(-2,3) for dz in range(-2,3)}
  if math.hypot(x-gx,z-gz)>radius or any(q not in H or q in path or q in reserved for q in cells) or any(math.hypot(x-a,z-b)<5 for a,b in trees):continue
  y0=H[x,z];h=max(H[q] for q in cells)+rng.choice((3,4,5))
  if h-y0>7:continue
  for y in range(y0+1,h+1):assert put(x,y,z,N+'beam')
  radius2=rng.choice((1,2));bias=rng.choice((-1,0,1))
  for dx in range(-radius2,radius2+1):
   for dz in range(-radius2,radius2+1):
    if abs(dx)+abs(dz)<=radius2+1 and (dx or dz):assert put(x+dx,h,z+dz,N+'foliage')
  for dx,dz in [(0,0),(bias,1),(bias,-1)]:assert put(x+dx,h+1,z+dz,N+'foliage')
  trees.append((x,z))
# Erosion exposes groups of boulders around steep curved ridges; keep the tracks clear.
for gx,gz,n in [(352,-304,9),(391,-305,13),(386,-246,8),(403,-326,8)]:
 for _ in range(n*3):
  x,z=gx+rng.randrange(-5,6),gz+rng.randrange(-5,6)
  if (x,z) not in H or (x,z) in path or (x,z) in reserved or any(math.hypot(x-a,z-b)<3 for a,b in trees) or (x,z) in rocks:continue
  h=1+rng.randrange(3)
  if all(put(x,y,z,N+'stone') for y in range(H[x,z]+1,H[x,z]+h+1)):rocks.append((x,z))
  if sum(math.hypot(x-gx,z-gz)<=8 for x,z in rocks)>=n:break
for gx,gz,n in [(340,-266,17),(361,-282,22),(398,-258,15),(400,-336,16)]:
 for _ in range(n*4):
  x,z=gx+rng.randrange(-5,6),gz+rng.randrange(-4,5)
  if (x,z) not in H or (x,z) in path or (x,z) in reserved or (x,z) in flowers or (x,z) in rocks:continue
  if put(x,H[x,z]+1,z,N+'north_bellflower'):flowers.append((x,z))
  if sum(math.hypot(x-gx,z-gz)<=7 for x,z in flowers)>=n:break
# One worn trailpost at a real branching road; keep north and south seams unmodified.
for x,z in [(350,-330),(353,-254),(365,-294),(383,-272)]:
 if (x,z) in H and (x,z) not in path and (x,z) not in reserved and put(x,H[x,z]+1,z,N+'beam'):put(x,H[x,z]+2,z,N+'lamp')
layers={}
for (x,z),y in H.items():
 if y>-60:layers[x,z,-60,y-1]=N+'stone'
 layers[x,z,y,y]=top.get((x,z),N+('path' if (x,z) in path else 'moss' if any(math.hypot(x-a,z-b)<6 for a,b in trees) else 'ground'))
for (x,y,z),t in upper.items():layers[x,z,y,y]=t
solid=volumes(layers);assert_exact(layers,solid)
# Every track cell has no overhead obstruction and connected, walkable cardinal neighbors.
def passable(q):
 x,z=q;y=H[q]
 return all((x,y+dy,z) not in upper for dy in (1,2))
walk={q for q in path if passable(q)}
q=(334,-336);seen={q};todo=deque([q])
while todo:
 p=todo.popleft()
 for k in neighbors(*p):
  if k in walk and k not in seen and abs(H[k]-H[p])<=1:seen.add(k);todo.append(k)
assert (334,-251) in seen and (413,-319) in seen and (413,-258) in seen,('disconnected',len(seen),len(walk))
assert len(trees)>=20 and len(rocks)>=15 and len(flowers)>=30
# Small resident herds in two irregular foothill glades, not in a route or landmark.
# Each connected habitat uses actual planned walkable surface and excludes vegetation obstructions.
habitats={};slots=[]
for ident,gx,gz in [('west_glade',350,-300),('east_glade',399,-292)]:
 cand={(x,z) for (x,z) in H if math.hypot(x-gx,z-gz)<10 and (x,z) not in path and (x,z) not in reserved and (x,z) not in rocks and all((x,H[x,z]+dy,z) not in upper for dy in (1,2))}
 components=[]
 while cand:
  a=min(cand);cand.remove(a);stack=[a];group=[a]
  while stack:
   q=stack.pop()
   for k in neighbors(*q):
    if k in cand and abs(H[k]-H[q])<=1:cand.remove(k);stack.append(k);group.append(k)
  components.append(group)
 area=max(components,key=len);assert len(area)>=45
 area=set(area)
 # At least two flat, clear spawn footprints away from one another and from the travelled path.
 stable=[q for q in area if all(k in area and H[k]==H[q] for k in neighbors(*q))]
 stable.sort(key=lambda q:(math.hypot(q[0]-gx,q[1]-gz),q));assert stable
 first=stable[0];second=next(q for q in stable if math.hypot(q[0]-first[0],q[1]-first[1])>=4)
 habitats[ident]=[[x,H[x,z]+1,z] for x,z in sorted(area)]
 for i,q in enumerate((first,second)):slots.append({'id':ident+'_'+str(i),'habitat':ident,'spawn':[q[0],H[q]+1,q[1]]})
data={'id':'windridge_07','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'paths':centers,'trees':trees,'rocks':rocks,'flowers':flowers,'marker':list(marker),'cache':list(cache),'landmarks':[['watchtower',cx-3,fy,cz-3,cx+3,fy+9,cz+3],['stone_shelter',sx-5,sy,sz-4,sx+5,sy+5,sz+4]],'volumes':solid,'waterStart':len(solid),'columns':len(H),'habitats':habitats,'slots':slots}
raw=json.dumps(data,separators=(',',':'),ensure_ascii=False);sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_windridge_plan.js').write_text('export const GROUND_WINDRIDGE='+raw+';\nexport const GROUND_WINDRIDGE_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('WINDRIDGE',len(H),'cols',min(H.values()),max(H.values()),'volumes',len(solid),'trees',len(trees),'rocks',len(rocks),'flowers',len(flowers),'marker',marker,'cache',cache,'walk',len(seen),sha)
