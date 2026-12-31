# Ground world: original deep sea and graded land skirt, same dimension below sky.
from pathlib import Path
import math,json,hashlib
ROOT=Path(__file__).resolve().parents[1]
oldraw=(ROOT/'behavior_pack/scripts/coast_plan.js').read_text(encoding='utf8')
old=json.loads(oldraw.split('COAST_PLAN=',1)[1].split(';\n',1)[0])
assert '6efa763222c807f663480949b1ac275a47ad7c08ccb4a806f04f67ed5a832376' in oldraw
X0,X1,Z0,Z1=-32,47,-159,-96; N='lanternmap:'; SEA=47; CHANNEL=range(0); DY=-72; DZ=-48
h={}
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  dist=min(x-X0,X1-x,z-Z0,Z1-z)
  # Varied coastline: rounded capes and small bays, preserving navigable current corridors.
  wN=1 if abs(x-3)<=6 else max(1,round(5+4*math.sin(x*.16)+2*math.cos(x*.11)))
  wS=max(1,round(5+4*math.cos(x*.17+1)))
  wW=1 if abs(z+130)<=6 else max(1,round(4+3*math.sin(z*.26)))
  wE=1 if abs(z+130)<=6 else max(1,round(5+4*math.cos(z*.20)))
  shore=min(x-X0-wW,X1-x-wE,z-Z0-wN,Z1-z-wS)
  r1=math.hypot((x+17)/7,(z+108)/5)
  r2=math.hypot((x-33)/8,(z+115)/6)
  if x in CHANNEL and z>=-103:
   y=42-max(0,(-z-96)//3)
  elif dist<=0:y=48
  elif shore<=0:y=48+min(3,max(0,-shore-1)) if dist>=2 else 48
  elif shore<=1:y=47
  elif shore<8:y=47-shore+1
  elif min(r1,r2)<.68:y=49
  elif min(r1,r2)<1:y=48
  elif min(r1,r2)<1.4:y=46
  elif min(r1,r2)<1.7:y=44
  else:
   # A deep channel, irregular seabed and a northern shelf. The giant swims in a broad basin.
   y=27+int(2.4*math.sin(x*.17+z*.09)+1.7*math.cos(z*.22))
   if z>-114:y=max(y,39-(-z-104)//2)
  h[x,z]=min(49,max(24,y))
for (x,z),y in list(h.items()):
 if y<47 and any(h.get(q,-99)>=48 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))):h[x,z]=47
# Restore a genuine channel (edge opening is opposite a still-solid verified coast until final delta).
for x in CHANNEL:
 for z in range(-103,-95):h[x,z]=42-((-z-96)//3)
# Original reef signal station with historically coherent landmark and accessible interior.
# A swept, stepped rock ridge contains the water; open shore lip provides a return route.
upper={}
def put(x,y,z,t):
 assert h[x,z]<y<=66,(x,y,z,h[x,z]);upper[x,y,z]=N+t
def box(x,y,z,X,Y,Z,t):
 for xx in range(x,X+1):
  for zz in range(z,Z+1):
   for yy in range(y,Y+1):put(xx,yy,zz,t)
# Flat-topped signal station on east reef; no inaccessible closed room.
for x in range(30,37):
 for z in range(-118,-112):
  h[x,z]=49
for x in (30,36):
 for z in (-118,-113):box(x,50,z,x,54,z,'stone')
for x in range(30,37):
 put(x,54,-118,'stone');put(x,54,-113,'beam')
for z in range(-117,-113):
 put(30,54,z,'stone');put(36,54,z,'stone')
box(30,55,-118,36,55,-113,'roof')
box(32,56,-117,34,56,-114,'roof')
put(33,57,-115,'lamp')
# Signal stairs, worn floor, bench and chart table at reachable height.
for x,z,t in [(31,-117,'beam'),(35,-117,'beam'),(35,-114,'stone')]:put(x,50,z,t)
put(34,50,-116,'survey_tag')
# Mooring piles on west reef, visible lane to the old channel; small lamp rather than loose loot.
for x in range(-19,-15):
 for z in range(-109,-106):h[x,z]=48
for x,z in [(-20,-107),(-15,-107),(-20,-110),(-15,-110)]:
 h[x,z]=48
 put(x,49,z,'beam');put(x,50,z,'metal')
put(-20,51,-107,'lamp')
# Deliberately broken hull on a seabed shelf, cargo spool inside and logbook marker on deck.
for x in range(-20,1):
 for z in range(-137,-115):
  dd=max(-14-x,0,x+6)+max(-131-z,0,z+122)
  h[x,z]=max(h[x,z],34-dd)
for x in range(-14,-5):
 for z in range(-131,-121):h[x,z]=34
for z in range(-130,-122):
 for x in range(-13,-6):
  if x in (-13,-7) or z in (-130,-123):put(x,35,z,'beam')
  if x in (-13,-7) and z not in (-127,-126):put(x,36,z,'beam')
for x in range(-12,-7):
 for z in range(-129,-123):
  if (x+z)%6!=0:put(x,35,z,'beam')
for y in range(36,43):put(-10,y,-125,'beam')
for x in range(-12,-7):put(x,42,-125,'beam')
put(-11,36,-128,'metal');put(-9,36,-127,'survey_tag')
markers=[{'id':'signal','x':34,'y':50,'z':-116},{'id':'wreck','x':-9,'y':36,'z':-127}]
# Ground landing station is a real port building on the southern bank, facing sea.
for x in range(4,11):
 for z in range(-102,-95):h[x,z]=49
for x in (4,10):
 for z in (-102,-96):box(x,50,z,x,54,z,'stone')
for x in range(4,11):put(x,54,-102,'beam');put(x,54,-96,'beam')
for z in range(-101,-96):put(4,54,z,'beam');put(10,54,z,'beam')
box(4,55,-102,10,55,-96,'roof')
box(6,56,-101,8,56,-97,'roof')
put(7,57,-99,'lamp');put(7,50,-99,'survey_tag')
markers.append({'id':'gateway','x':7,'y':50,'z':-99})
# A real road descends south from the landing station. Skirts blend into the native
# flat base (Y=-61) one block at a time, rather than a floating platform or abrupt ledge.
for x in range(X0-38,X1+39):
 for z in range(Z0-38,Z1+39):
  if (x,z) in h:continue
  gap=max(X0-x,0,x-X1)+max(Z0-z,0,z-Z1)
  # max gradient one block in cardinal direction; outer edge meets unchanged grass.
  ridge=max(0,1-abs(gap-12)/15)*(3.5*math.sin(x*.11+z*.09)+2.4*math.cos(z*.21))
  hill=max(0,6-abs(x+19)*.35-abs(z+82)*.45)+max(0,7-abs(x-29)*.3-abs(z+81)*.35)
  y=max(11,round(48-gap+ridge+hill))
  if gap>=34:y=max(11,48-gap)
  if y>11:h[x,z]=y
# Relax land-only gradients so the created terrain has a genuine walkable merge into the flat base.
for _ in range(8):
 for (x,z),y in list(h.items()):
  if X0<=x<=X1 and Z0<=z<=Z1:continue
  v=min([y]+[h.get(q,11)+1 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))])
  if v<y:h[x,z]=v
# Two small wooded ridges along the south trail, natural clusters instead of arbitrary scattered props.
for cx,cz in [(-17,-85),(31,-85),(-41,-110),(57,-125)]:
 for dx,dz in [(-3,0),(0,-3),(3,1),(0,3)]:
  x,z=cx+dx,cz+dz
  if (x,z) not in h or h[x,z]<15:continue
  if not all((x+xx,z+zz) in h for xx in (-1,0,1) for zz in (-1,0,1)):continue
  top=max(h[x+xx,z+zz] for xx in (-1,0,1) for zz in (-1,0,1))
  for y in range(h[x,z]+1,top+4):put(x,y,z,'beam')
  for xx in (-1,0,1):
   for zz in (-1,0,1):put(x+xx,top+4,z+zz,'foliage')
h={k:v for k,v in h.items() if v>11}
wetcols={(x,z+DZ) for (x,z),y in h.items() if X0<=x<=X1 and Z0<=z<=Z1 and y<SEA}
h={(x,z+DZ):y+DY for (x,z),y in h.items()}
upper={(x,y+DY,z+DZ):t for (x,y,z),t in upper.items()}
markers=[{**m,'y':m['y']+DY,'z':m['z']+DZ} for m in markers]
sea_bounds=[X0,-60,Z0+DZ,X1,-6,Z1+DZ]
SEA+=DY
X0,X1=min(x for x,z in h),max(x for x,z in h)
Z0,Z1=min(z for x,z in h),max(z for x,z in h)
# Runs of exact material, with solids before any water; omit upper solids from water cells.
columns={}
for (x,z),y in h.items():
 runs=[]
 if y>=-59:runs.append((-60,y-1,N+'stone'))
 if y>=-60:runs.append((y,y,N+('coast_sand' if (x,z) in wetcols else 'path' if abs(x-7)<=1 and z>=-148 else 'ground' if y<SEA else 'moss' if (x*31+z*19)%7==0 else 'stone')))
 if (x,z) in wetcols:
  for yy in range(y+1,SEA+1):
   if (x,yy,z) not in upper:runs.append((yy,yy,'minecraft:water'))
 for (xx,yy,zz),t in upper.items():
  if (xx,zz)==(x,z):runs.append((yy,yy,t))
 # collapse adjacent intervals
 runs.sort();merged=[]
 for lo,hi,t in runs:
  if merged and merged[-1][2]==t and merged[-1][1]+1==lo:merged[-1]=(merged[-1][0],hi,t)
  else:merged.append((lo,hi,t))
 columns[x,z]=merged
keys={}
for (x,z),runs in columns.items():
 for lo,hi,t in runs:keys.setdefault((t=='minecraft:water',x//16,z//16,lo,hi,t),set()).add((x,z))
vols=[]
for (wet,cx,cz,lo,hi,t),cells in sorted(keys.items()):
 while cells:
  x,z=min(cells);Z=z
  while (x,Z+1) in cells:Z+=1
  X=x
  while all((X+1,zz) in cells for zz in range(z,Z+1)):X+=1
  for xx in range(x,X+1):
   for zz in range(z,Z+1):cells.remove((xx,zz))
  step=max(1,4096//((X-x+1)*(Z-z+1)))
  for y in range(lo,hi+1,step):vols.append([x,y,z,X,min(hi,y+step-1),Z,t])
first=next(i for i,v in enumerate(vols) if v[6]=='minecraft:water')
# The old sky reef marker is retained. Build an arch around it only in verified air
# while the old sky island and its existing survey history remain untouched.
edits=[]
for x in (7,11):
 for y in range(50,54):edits.append([x,y,-81,'minecraft:air',N+'stone'])
for x in range(7,12):edits.append([x,54,-81,'minecraft:air',N+'beam'])
edits.append([9,55,-81,'minecraft:air',N+'lamp'])
for x,y,z,before,after in edits:
 assert not any(v[0]<=x<=v[3] and v[1]<=y<=v[4] and v[2]<=z<=v[5] for v in old['volumes']),(x,y,z)
assert all(h[x,z]>=SEA+1 for (x,z) in h if (x in (sea_bounds[0],sea_bounds[3]) and sea_bounds[2]<=z<=sea_bounds[5]) or (z in (sea_bounds[2],sea_bounds[5]) and sea_bounds[0]<=x<=sea_bounds[3]))
assert all(v[6]=='minecraft:water' for v in vols[first:])
total=0;seen={}
for x,y,z,X,Y,Z,t in vols:
 assert X0<=x<=X<=X1 and Z0<=z<=Z<=Z1 and -60<=y<=Y<=-6 and x//16==X//16 and z//16==Z//16
 assert (X-x+1)*(Y-y+1)*(Z-z+1)<=4096
 total+=(X-x+1)*(Y-y+1)*(Z-z+1)
 for xx in range(x,X+1):
  for zz in range(z,Z+1):
   for aa,bb in seen.setdefault((xx,zz),[]):assert Y<aa or y>bb,(xx,zz,y,Y)
   seen[xx,zz].append((y,Y))
data={'v':1,'id':'ground_north_sea','bounds':[X0,-60,Z0,X1,-6,Z1],'seaBounds':sea_bounds,'wetColumns':len(wetcols),'sea':SEA,'columns':len(h),'blocks':total,'waterStart':first,'volumes':vols,'edits':edits,'markers':markers,'height':[[x,z,y] for (x,z),y in sorted(h.items())]}
raw=json.dumps(data,separators=(',',':'));sha=hashlib.sha256(raw.encode()).hexdigest()
(ROOT/'behavior_pack/scripts/ocean_plan.js').write_text('// Generated north sea. Existing coastline channel is exact checked.\nexport const OCEAN_PLAN='+raw+';\nexport const OCEAN_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('OCEAN',len(h),len(vols),len(edits),total,'water columns',len(wetcols),sha)
