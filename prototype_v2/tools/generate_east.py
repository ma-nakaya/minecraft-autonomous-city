# -*- coding: utf-8 -*-
"""East of the ground harbor. New volumes never overlap the existing north-sea plan."""
import hashlib,json,math
from pathlib import Path
R=Path(__file__).resolve().parents[1]; N='lanternmap:'
raw=(R/'behavior_pack/scripts/ocean_plan.js').read_text(encoding='utf8')
old=json.loads(raw.split('OCEAN_PLAN=',1)[1].split(';\n',1)[0]);assert '921122ae47f62b1226af7694d50ed2db49d1b36b4249d4a7879a608ddf73bfe9' in raw
prev={(x,z):y for x,z,y in old['height']}
X0,X1,Z0,Z1=84,155,-205,-147
h={}
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  edge=min(x-X0+1,X1-x+1,z-Z0+1,Z1-z+1)
  broad=15+round(4*math.sin((x-94)/12)+3.5*math.cos((z+179)/10)+3*math.sin((x+z)/8))
  # Native grass base y=-61; all skirts meet it grade-by-grade.
  h[x,z]=-61+max(1,min(edge,broad))
def flat(x0,x1,z0,z1,y):
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):h[x,z]=min(h[x,z],y)
# Sheltered settlement, bell tower court, two disjoint meadow shelves.
flat(105,125,-186,-165,-49)
flat(131,141,-184,-173,-44)
flat(109,118,-196,-188,-51)
flat(126,134,-164,-155,-52)
for _ in range(25):
 changed=False
 for (x,z),y in list(h.items()):
  n=min(y,*[h.get(q,prev.get(q,-61))+1 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))])
  if n<y:h[x,z]=n;changed=True
 if not changed:break
assert not set(h)&set(prev)
for (x,z),y in h.items():
 assert all(abs(y-h.get(q,prev.get(q,-61)))<=1 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1)) if q in h or q not in prev or prev[q]<=-59)
# Trail follows the hills, rather than a suspended ribbon. Markers are not scattered.
road={}
for x in range(84,149):
 z=-176+round(3*math.sin((x-84)/11))
 for dz in range(-1,2):road[x,z+dz]=True
for z in range(-194,-161):
 for dx in (-1,0,1):road[114+dx,z]=True
for z in range(-182,-168):
 for dx in (-1,0,1):road[134+dx,z]=True
upper={}
def put(x,y,z,material):
 assert (x,z) in h and y>h[x,z] and y<=-25,(x,y,z,h.get((x,z)))
 upper[x,y,z]=N+material
def floor(x,z):return h[x,z]
def box(x0,y0,z0,x1,y1,z1,material):
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):
   for y in range(y0,y1+1):put(x,y,z,material)
def house(x0,x1,z0,z1):
 # raised walkable base, entrance open to lane, stepped roof, tables and bunks.
 y=max(h[x,z] for x in range(x0,x1+1) for z in range(z0,z1+1))
 assert all(h[x,z]==y for x in range(x0,x1+1) for z in range(z0,z1+1))
 door=(x0+x1)//2
 for x in range(x0,x1+1):
  for z in range(z0,z1+1):
   if x in (x0,x1) or z in (z0,z1):
    for a in range(1,5):
     if z==z1 and x==door and a<=3:continue
     material='beam' if x in (x0,x1) and z in (z0,z1) else 'glass' if a==3 and (x+z)%3==0 else 'plaster'
     put(x,y+a,z,material)
 box(x0,y+5,z0,x1,y+5,z1,'roof')
 box(x0+1,y+6,z0+1,x1-1,y+6,z1-1,'roof')
 put(x0+1,y+1,z0+1,'beam');put(x0+1,y+2,z0+1,'lamp')
 put(x1-1,y+1,z0+1,'stone');put(x1-2,y+1,z0+1,'beam')
 put(x1-1,y+1,z1-1,'metal')
 return y
# Two actual accessible rest structures with interiors.
ya=house(106,113,-185,-179);yb=house(117,124,-173,-167)
put(111,ya+1,-181,'field_bench')
# Open plaza supply counter and trail arch.
for x,z in [(108,-176),(122,-176),(115,-168),(120,-184)]:
 y=floor(x,z);put(x,y+1,z,'beam');put(x,y+2,z,'lamp')
for x in (88,92):
 y=floor(x,-176);put(x,y+1,-176,'stone');put(x,y+2,-176,'beam');put(x,y+3,-176,'lamp')
# Small distinct groves with clustered plants; enough walkable cells remain.
for x,z in [(100,-191),(102,-188),(104,-194),(119,-193),(126,-189),(142,-165),(146,-167),(143,-171),(98,-159),(101,-161)]:
 y=floor(x,z);put(x,y+1,z,'beam');put(x,y+2,z,'beam')
 for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:
  put(x+dx,y+3,z+dz,'foliage')
# Old signal tower is a landmark and a real gate. Only one entrance from south.
tx0,tx1,tz0,tz1=131,139,-183,-174
ty=max(h[x,z] for x in range(tx0,tx1+1) for z in range(tz0,tz1+1))
assert all(h[x,z]==ty for x in range(tx0,tx1+1) for z in range(tz0,tz1+1))
for x in range(tx0,tx1+1):
 for z in range(tz0,tz1+1):
  if x in (tx0,tx1) or z in (tz0,tz1):
   for a in range(1,7):
    put(x,ty+a,z,'metal' if z==tz1 and x==135 and a<=2 else 'beam' if a in (2,5) else 'stone')
box(tx0,ty+7,tz0,tx1,ty+7,tz1,'roof');box(133,ty+8,-181,137,ty+8,-176,'roof')
put(135,ty+9,-179,'lamp')
# Inside the closed gate a ledger marker and a real lamp, lit on successful reopening.
put(135,ty+1,-181,'survey_tag')
put(137,ty+1,-180,'beam');put(137,ty+2,-180,'metal')
# Gate panel outside, old route chart inside supply shelter, arrival sign near junction.
markers=[]
def marker(id,x,z,y=None,block='survey_tag'):
 y=floor(x,z)+1 if y is None else y;put(x,y,z,block);markers.append(dict(id=id,x=x,y=y,z=z,block=N+block))
marker('crossroad',89,-174)
marker('supply',108,-182,ya+1)
marker('gate',136,-172)
markers.append(dict(id='archive',x=135,y=ty+1,z=-181,block=N+'survey_tag'))
gate=[[135,ty+1,tz1],[135,ty+2,tz1]]
lamp=[137,ty+2,-180]
# Plant nodes placed on actual small meadow clearings; not in houses/roads.
plants=[]
for id,kind,x,z in [('l1','veilflower',111,-192),('l2','veilflower',116,-192),('l3','veilflower',117,-190),('l4','veilflower',103,-177),('l5','veilflower',104,-177),('r1','amberroot',127,-161),('r2','amberroot',130,-160),('r3','amberroot',132,-159)]:
 y=floor(x,z)+1;assert (x,y,z) not in upper and (x,z) not in road,(id,x,z,y,upper.get((x,y,z)))
 put(x,y,z,'east_'+kind);plants.append(dict(id=id,species=kind,x=x,y=y,z=z,block=N+'east_'+kind,item=N+'material_'+kind))

# Cultivated plants by the supply shelter remain outside wildlife feeding areas.
for x,z in [(102,-177),(105,-177),(103,-178),(104,-178)]:
 y=floor(x,z);put(x,y+1,z,'beam')
slots=[]
for id,species,x,z,zone in [('g1','veilback',110,-190,'grove'),('g2','veilback',114,-190,'grove'),('g3','veilback',117,-193,'grove'),('p1','cinderling',112,-194,'grove'),('p2','cinderling',129,-158,'rootbank')]:
 y=floor(x,z)+1;assert not any((x,y+a,z) in upper for a in (0,1))
 slots.append(dict(id=id,species=species,x=x+.5,y=y,z=z+.5,zone=zone))
# Compile exact non-overlapping cuboids, chunk-local and <=4096 blocks.
columns={}
for (x,z),y in h.items():
 mat='path' if (x,z) in road else 'ground' if (x*17+z*23)%8<5 else 'moss'
 runs=[(y,y,N+mat)]
 if y>-60:runs.insert(0,(-60,y-1,N+'stone'))
 for (xx,yy,zz),t in upper.items():
  if (xx,zz)==(x,z):runs.append((yy,yy,t))
 runs.sort();merged=[]
 for lo,hi,t in runs:
  if merged and merged[-1][2]==t and merged[-1][1]+1==lo:merged[-1]=(merged[-1][0],hi,t)
  else:merged.append((lo,hi,t))
 columns[x,z]=merged
group={}
for (x,z),rows in columns.items():
 for lo,hi,t in rows:group.setdefault((x//16,z//16,lo,hi,t),set()).add((x,z))
vols=[]
for (cx,cz,lo,hi,t),cells in sorted(group.items()):
 while cells:
  x,z=min(cells);Z=z
  while (x,Z+1) in cells:Z+=1
  X=x
  while all((X+1,zz) in cells for zz in range(z,Z+1)):X+=1
  for xx in range(x,X+1):
   for zz in range(z,Z+1):cells.remove((xx,zz))
  step=max(1,4096//((X-x+1)*(Z-z+1)))
  for y in range(lo,hi+1,step):vols.append([x,y,z,X,min(hi,y+step-1),Z,t])
# Entire authoring footprint must be untouched air; no overlap with prior regions.
assert all(v[0]>=84 and v[3]<=155 and v[1]>=-60 and v[4]<=-25 for v in vols)
data={'v':1,'id':'ground_east','bounds':[X0,-60,Z0,X1,-25,Z1],'columns':len(h),'blocks':sum((v[3]-v[0]+1)*(v[4]-v[1]+1)*(v[5]-v[2]+1) for v in vols),'volumes':vols,'height':[[x,z,y] for (x,z),y in sorted(h.items())],'markers':markers,'plants':plants,'slots':slots,'gate':gate,'lamp':lamp,'zones':{'grove':[109,118,-196,-188],'rootbank':[126,134,-164,-155]}}
s=json.dumps(data,separators=(',',':'));sha=hashlib.sha256(s.encode()).hexdigest()
(R/'behavior_pack/scripts/east_plan.js').write_text('// Generated independent ground east plan.\nexport const EAST_PLAN='+s+';\nexport const EAST_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('EAST PLAN',len(h),len(vols),data['blocks'],sha, 'house heights',ya,yb,'tower',ty)

