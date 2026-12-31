# Deterministic north coast. No live-world mutations; compile disjoint volumes.
from pathlib import Path
import math,json,hashlib
ROOT=Path(__file__).resolve().parents[1]
X0,X1,Z0,Z1=-16,23,-95,-53
SEA=47; N='lanternmap:'
height={}; markers=[{'id':'shore','x':7,'y':50,'z':-56},{'id':'reef','x':9,'y':50,'z':-81}]
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  # shore, shallow water, irregular rocky reef; non-water containment on all edges
  shore=z>=-56-int(1.5*math.sin(x*.31))
  edge=min(x-X0,X1-x,z-Z0)
  reef=math.hypot((x-9)/6,(z+81)/5)
  if z>=-55: h=48
  elif shore: h=48
  elif edge<=1: h=48+int(.5+.5*math.sin(x*.41+z*.22))
  elif edge<=3: h=47-int((edge-2)*1.5)
  elif reef<=.65: h=49
  elif reef<=1: h=48
  elif reef<=1.4: h=46
  else:
   depth=min(10, max(1,(-z-57)//2), max(1,edge-1))
   h=47-depth+int(math.sin(x*.23+z*.15))
   h=min(46,max(36,h))
  height[x,z]=h
height[7,-56]=49; height[9,-81]=49
# One-cell landing lip between swimming depth and dry beach/reef; no two-block step from water to shore.
for (x,z),h in list(height.items()):
 if h<47 and any(height.get(q,-99)>=48 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))):
  height[x,z]=47
columns={}
for (x,z),h in height.items():
 beach=h>=48 and z>=-60
 runs=[(-60,h-1,N+'stone'),(h,h,N+('coast_sand' if beach or h<=46 else 'moss' if (x*31+z*19)%5==0 else 'stone'))]
 if h<SEA:runs.append((h+1,SEA,'minecraft:water'))
 columns[x,z]=runs
# distinct native custom shoreline plant clusters, kept off the approach
for x,z in [(-12,-54),(-7,-56),(-4,-55),(13,-54),(17,-55),(20,-56),(-14,-57),(6,-80),(10,-83),(12,-81)]:
 h=height[x,z]
 if h>=48 and (x,z) not in [(7,-56),(9,-81)]:
  columns[x,z].append((h+1,h+1,N+('coast_saltgrass' if (x+z)%2 else 'coast_fanreed')))
for m in markers: columns[m['x'],m['z']].append((m['y'],m['y'],N+'survey_tag'))
# split by material, chunk and 4096 block max; all solids before any water
keys={}
for (x,z),runs in columns.items():
 for lo,hi,t in runs:keys.setdefault((t=='minecraft:water',x//16,z//16,lo,hi,t),set()).add((x,z))
volumes=[]
for (wet,cx,cz,lo,hi,t),cells in sorted(keys.items()):
 while cells:
  x,z=min(cells);Z=z
  while (x,Z+1) in cells:Z+=1
  X=x
  while all((X+1,zz) in cells for zz in range(z,Z+1)):X+=1
  for xx in range(x,X+1):
   for zz in range(z,Z+1):cells.remove((xx,zz))
  n=(X-x+1)*(Z-z+1);step=max(1,4096//n)
  for y in range(lo,hi+1,step):volumes.append([x,y,z,X,min(hi,y+step-1),Z,t])
first_water=next(i for i,v in enumerate(volumes) if v[6]=='minecraft:water')
assert all(v[6]=='minecraft:water' for v in volumes[first_water:])
assert all(h>=48 for (x,z),h in height.items() if x in (X0,X1) or z in (Z0,Z1))
assert all(height[x,-53]==48 for x in range(X0,X1+1))
# Each water cell has a contiguous solid foundation and a contained horizontal neighbor below sea level.
seen={};blocks=0
for x,y,z,X,Y,Z,t in volumes:
 assert X0<=x<=X<=X1 and Z0<=z<=Z<=Z1 and x//16==X//16 and z//16==Z//16
 assert (X-x+1)*(Y-y+1)*(Z-z+1)<=4096
 blocks+=(X-x+1)*(Y-y+1)*(Z-z+1)
 for xx in range(x,X+1):
  for zz in range(z,Z+1):
   for a,b in seen.setdefault((xx,zz),[]):assert Y<a or y>b
   seen[xx,zz].append((y,Y))
data={'v':1,'id':'north_coast','bounds':[X0,-60,Z0,X1,55,Z1],'columns':len(height),'blocks':blocks,'waterStart':first_water,'sea':SEA,'volumes':volumes,'markers':markers,'height':[[x,z,h] for (x,z),h in sorted(height.items())]}
raw=json.dumps(data,separators=(',',':'));digest=hashlib.sha256(raw.encode()).hexdigest()
(ROOT/'behavior_pack/scripts/coast_plan.js').write_text('// Generated from deterministic coast plan.\nexport const COAST_PLAN='+raw+';\nexport const COAST_SHA='+json.dumps(digest)+';\n',encoding='utf8')
print('COAST',len(height),len(volumes),blocks,'water columns',sum(h<SEA for h in height.values()),digest)
