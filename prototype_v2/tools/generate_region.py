"""Deterministic first continental extension. No live world writes.
Output is an air-only placement plan, disjoint rectangles split at chunk edges."""
from pathlib import Path
import math,json,hashlib,random
ROOT=Path(__file__).resolve().parents[1]
X0,X1,Z0,Z1=121,224,-44,44
N="lanternmap:"
height={}
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  # Wide irregular foothill, with a finite south and north boundary.
  r=math.hypot((x-172)/52,z/45)
  seam=x<=144 and abs(z)<=3+int((x-121)*.48)
  if not seam and r>1+.045*math.sin(z*.18)+.035*math.cos(x*.23):continue
  h=48+max(0,int(29*(1-r)))+int(3*math.sin((x-121)*.13)*math.cos(z*.12))
  if x<139:h=min(h,48+(x-121)//2)
  h=max(48,min(77,h));height[x,z]=h
for z in range(-3,4):height[121,z]=48
# Terraced plateaus for a camp, a grove and a survey ruin.
sites=[("pass",140,1,5,5),("grove",153,-22,6,5),("camp",168,21,9,7),("ruin",201,-17,9,7),("lookout",211,10,4,4)]
for _,x,z,rx,rz in sites:
 h=height[x,z]
 for xx in range(x-rx,x+rx+1):
  for zz in range(z-rz,z+rz+1):
   if (xx,zz) in height:height[xx,zz]=h
# Draw smooth paths through the plateaus and terrain. Force one-block increments.
paths=[[(121,0),(134,2),(148,0),(160,3),(177,-1),(190,-9),(201,-17)],
       [(154,2),(153,-10),(153,-22)],
       [(160,3),(166,10),(168,21)],
       [(190,-9),(205,-1),(211,10)]]
def line(a,b):
 steps=max(abs(b[0]-a[0]),abs(b[1]-a[1]),1)
 return [(round(a[0]+(b[0]-a[0])*i/steps),round(a[1]+(b[1]-a[1])*i/steps)) for i in range(steps+1)]
path=set(); centerlines=[]
for poly in paths:
 points=[]
 for a,b in zip(poly,poly[1:]):points.extend(line(a,b))
 centerlines.append(list(dict.fromkeys(points)))
 for x,z in points:
  for dx in (-1,0,1):
   for dz in (-1,0,1):
    if (x+dx,z+dz) in height:path.add((x+dx,z+dz))
# Enforce a connected height surface with <=1 difference in cardinal neighbors.
for _ in range(50):
 changed=False
 for (x,z),h in list(height.items()):
  v=min([h]+[height[q]+1 for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)] if q in height])
  if v!=h:height[x,z]=v;changed=True
 if not changed:break
for a in height:
 x,z=a
 assert all(abs(height[a]-height[b])<=1 for b in [(x+1,z),(x,z+1)] if b in height)
# Final authored upper-map cells. Heights may have been relaxed; choose each floor from actual center.
upper={}
def setb(x,y,z,kind):
 assert x>=X0 and x<=X1 and Z0<=z<=Z1 and (x,z) in height and y>height[x,z],(x,y,z,kind)
 upper[x,y,z]=N+kind
def box(x0,y0,z0,x1,y1,z1,kind):
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):
   for y in range(y0,y1+1):setb(x,y,z,kind)
def flat_floor(cx,cz,rx,rz):
 h=max(height[x,z] for x in range(cx-rx,cx+rx+1) for z in range(cz-rz,cz+rz+1))
 return h
# Trail lamps, placed off-path and on confirmed surface, never over the walking lane.
for x,z in [(136,5),(148,-3),(158,6),(177,-4),(191,-12),(164,15),(208,6)]:
 if (x,z) in height and (x,z) not in path:
  h=height[x,z];setb(x,h+1,z,"stone");setb(x,h+2,z,"lamp")
# Scattered original foliage groves. Keep clear of landmarks and mapped routes.
rng=random.Random("wind-highland-v0120")
for x,z in sorted(height):
 if (x,z) in path or any(abs(x-a)<rx+3 and abs(z-b)<rz+3 for _,a,b,rx,rz in sites):continue
 if x<130 or rng.random()>.018:continue
 if not all((x+dx,z+dz) in height and (x+dx,z+dz) not in path for dx in (-1,0,1) for dz in (-1,0,1)):continue
 h=max(height[x+dx,z+dz] for dx in (-1,0,1) for dz in (-1,0,1))
 # trunk on its own ground, canopy above all neighbours
 for y in range(height[x,z]+1,h+4):setb(x,y,z,"beam")
 for dx in (-1,0,1):
  for dz in (-1,0,1):
   setb(x+dx,h+4,z+dz,"foliage");setb(x+dx,h+5,z+dz,"foliage")
# Small lookout shelter: two posts and a raised roof; approach remains open.
def shelter(cx,cz,rx,rz):
 h=flat_floor(cx,cz,rx,rz)
 for x in range(cx-rx,cx+rx+1):
  for z in range(cz-rz,cz+rz+1):
   for y in range(height[x,z]+1,h+1):setb(x,y,z,"stone")
 for x in (cx-rx,cx+rx):
  for z in (cz-rz,cz+rz):
   box(x,h+1,z,x,h+4,z,"beam")
 box(cx-rx,h+5,cz-rz,cx+rx,h+5,cz+rz,"roof")
 box(cx-rx+1,h+6,cz-rz+1,cx+rx-1,h+6,cz+rz-1,"roof")
 setb(cx,h+1,cz+rz-1,"lamp")
 return h
camp_h=shelter(168,21,4,3);look_h=shelter(211,10,2,2)
# Camp has actual supplies, benches, and a clear approach; built-in scenery is not a slash command.
for x,z,kind in [(165,20,"beam"),(165,21,"beam"),(170,22,"stone"),(169,22,"stone")]:
 setb(x,camp_h+1,z,kind)
# Ruin: a walk-through stone arch, damaged walls and a distant glowing observation tower.
ruin_h=flat_floor(201,-17,6,5)
for x in range(195,208):
 for z in range(-22,-11):
  for y in range(height[x,z]+1,ruin_h+1):setb(x,y,z,"stone")
for x in (196,206):
 for z in (-21,-13):
  box(x,ruin_h+1,z,x,ruin_h+7,z,"stone")
  setb(x,ruin_h+8,z,"moss")
# arch at the north/south approach: 3-cell opening remains walkable.
for x in range(196,207):setb(x,ruin_h+6,-13,"stone")
for x in range(196,207):
 if x in (199,200,201,202):continue
 for y in range(ruin_h+1,ruin_h+4+(1 if x%3==0 else 0)):setb(x,y,-21,"stone")
# Rear tower: no inaccessible door, light can be spotted over terrain.
for x in (204,205,206):
 for z in (-20,-19,-18):
  for y in range(ruin_h+1,ruin_h+19):setb(x,y,z,"stone")
box(203,ruin_h+19,-21,207,ruin_h+19,-17,"roof")
setb(205,ruin_h+20,-19,"lamp")
# Physical exploration records (new interactive block model may replace survey_tag in next stage).
markers=[]
for ident,x,z in [("grove",153,-22),("camp",168,18),("ruin",201,-17),("lookout",211,8)]:
 h=height[x,z]
 # if an existing floor foundation was added, put evidence above it.
 while (x,h+1,z) in upper and upper[x,h+1,z] in [N+"stone",N+"path"]:h+=1
 assert (x,h+1,z) not in upper,(ident,x,h,z)
 setb(x,h+1,z,"survey_tag");markers.append({"id":ident,"x":x,"y":h+1,"z":z})
# Irregular rocky border protects the 100-block elevation drop. The old-island
# seam remains a genuine walkable connection. Future extensions can replace
# individually surveyed boundary cells, never regenerate the tile.
for (x,z),h in sorted(height.items()):
 if x==121 and abs(z)<=3:continue
 if any(q not in height for q in [(x-1,z),(x+1,z),(x,z-1),(x,z+1)]):
  for y in range(h+1,h+3+(1 if (x*31+z*19)%5==0 else 0)):
   if (x,y,z) not in upper:setb(x,y,z,"stone" if y==h+1 or (x+z)%3 else "moss")
# Plan is disjoint. The capped top and foundation are represented as vertical runs.
columns={}
for (x,z),h in height.items():
 runs=[(-60,47,N+"stone")]
 if h>48:runs.append((48,h-1,N+"stone"))
 top=N+("path" if (x,z) in path else "moss" if rng.random()<.12 else "ground")
 runs.append((h,h,top))
 columns[x,z]=runs
for (x,y,z),kind in sorted(upper.items()):columns[x,z].append((y,y,kind))
# Group rectangles only when same y/material and same chunk, so load checks are bounded.
keys={}
for (x,z),runs in columns.items():
 for lo,hi,kind in runs:keys.setdefault((x//16,z//16,lo,hi,kind),set()).add((x,z))
volumes=[]
for (cx,cz,lo,hi,kind),cells in sorted(keys.items()):
 while cells:
  x,z=min(cells);z1=z
  while (x,z1+1) in cells:z1+=1
  x1=x
  while all((x1+1,zz) in cells for zz in range(z,z1+1)):x1+=1
  for xx in range(x,x1+1):
   for zz in range(z,z1+1):cells.remove((xx,zz))
  area=(x1-x+1)*(z1-z+1);chunk_height=max(1,4096//area)
  for yy in range(lo,hi+1,chunk_height):volumes.append([x,yy,z,x1,min(hi,yy+chunk_height-1),z1,kind])
# Verify disjoint rectangles via column height intervals, with no old map overlap.
seen={};total=0
for x,y,z,X,Y,Z,t in volumes:
 assert X0<=x<=X<=X1 and Z0<=z<=Z<=Z1 and -60<=y<=Y<=100
 assert x//16==X//16 and z//16==Z//16 and (X-x+1)*(Y-y+1)*(Z-z+1)<=4096
 assert t.startswith(N)
 total+=(X-x+1)*(Y-y+1)*(Z-z+1)
 for xx in range(x,X+1):
  for zz in range(z,Z+1):
   for a,b in seen.setdefault((xx,zz),[]):assert Y<a or y>b,(xx,zz,y,Y,a,b)
   seen[xx,zz].append((y,Y))
plan={"v":1,"id":"wind_highland","bounds":[X0,-60,Z0,X1,100,Z1],"columns":len(columns),"blocks":total,"volumes":volumes,"markers":markers,"centerlines":centerlines,"height":[[x,z,h] for (x,z),h in sorted(height.items())],"sites":[{"id":n,"x":x,"y":height[x,z]+1,"z":z} for n,x,z,_,_ in sites]}
raw=json.dumps(plan,separators=(",",":"),ensure_ascii=False);digest=hashlib.sha256(raw.encode()).hexdigest()
dest=ROOT/"behavior_pack/scripts/region_plan.js";dest.write_text("// Generated. All columns outside existing island; do not replay on old world.\nexport const REGION_PLAN="+raw+";\nexport const REGION_PLAN_SHA="+json.dumps(digest)+";\n",encoding="utf8")
print("PLAN",len(columns),"columns",len(volumes),"rectangles",total,"blocks",digest)
