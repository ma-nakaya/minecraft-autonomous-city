# -*- coding: utf-8 -*-
from pathlib import Path
import json,hashlib,math,re
src=Path(__file__).resolve().parents[1]
old=json.loads(re.search(r'export const GROUND_NORTHWOOD=(\{.*\});', (src/'behavior_pack/scripts/ground_northwood_plan.js').read_text(encoding='utf8')).group(1))
survey=json.loads((src/'docs/mirror_lake_survey_v1150.json').read_text(encoding='utf8'))
assert len(survey)==39*55 and all(len(row[2])==15 for row in survey)
actual={(x,y,z):s[y+64] for x,z,s in survey for y in range(-64,-49)}
assert all(v is not None for v in actual.values())
lake={tuple(q) for q in old['lake']};assert len(lake)==1176
W='minecraft:water';S='lanternmap:coast_sand';STONE='lanternmap:stone';N='lanternmap:'
def edge(x,z):
 for d in range(1,25):
  if any((x+dx,z+dz) not in lake for dx in range(-d,d+1) for dz in {-d+abs(dx),d-abs(dx)}):return d
 raise AssertionError('unexpected lake extent')
# Irregular submerged shelves follow the existing outline. A smooth slanted
# underwater ridge separates north and south pools; long waves break concentric
# equal-width bands without per-cell scatter. The first three shore cells stay.
depth={}
for x,z in sorted(lake):
 d=edge(x,z)
 if d<=3:depth[x,z]=1;continue
 wave=1.8*math.sin((x-286)*.27+(z+320)*.10)+1.4*math.sin((z+310)*.26-(x-300)*.17)
 ridge=4.2*math.exp(-((z+302+(x-299)*.32)/3.2)**2)
 effective=d+wave-ridge
 depth[x,z]=min(5,max(2,1+math.floor((effective-2)/2)))
# One-step maximum along cardinal bed transitions, preserving dry shore margin.
changed=True
while changed:
 changed=False
 for x,z in sorted(lake):
  v=min(depth[x,z],min((depth.get((x+dx,z+dz),1)+1 for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)))))
  if v!=depth[x,z]:depth[x,z]=v;changed=True
# Exact protected original water and floor, no player structures may be overwritten.
for x,z in lake:
 assert actual[x,-56,z]==W,(x,z,'surface',actual[x,-56,z])
 assert actual[x,-57,z]==S,(x,z,'floor',actual[x,-57,z])
 if depth[x,z]>=2:
  assert all(actual[x,y,z]==STONE for y in range(max(-60,-56-depth[x,z]),-57)),(x,z,'substrate')
 if depth[x,z]==5:assert actual[x,-61,z] in ('minecraft:grass_block','minecraft:dirt'),(x,z,'foundation',actual[x,-61,z])
def floor(q):return -56-depth[q]
def nearest(goal,choices):return min(choices,key=lambda q:((q[0]-goal[0])**2+(q[1]-goal[1])**2,q))
def sep(q,used,n=4):return all(math.hypot(q[0]-v[0],q[1]-v[1])>=n for v in used)
used=[];shells=[]
for i,g in enumerate([(289,-317),(307,-321),(310,-297),(288,-292),(300,-281),(284,-295)]):
 q=nearest(g,[q for q,d in depth.items() if d==(3 if i<4 else 4) and sep(q,used,5)])
 used.append(q);shells.append({'id':'p'+str(i+1),'x':q[0],'y':floor(q),'z':q[1],'item':N+'lake_shell'})
rel=nearest((300,-303),[q for q,d in depth.items() if d==5 and sep(q,used,5)]);used.append(rel)
algae=[]
# small irregular clusters on the shallows, shelves, and the deep record approach
for i,g in enumerate([(289,-321),(307,-320),(307,-289),(290,-291),(300,-302),(301,-310),(296,-285),(284,-302)]):
 opts=sorted((q for q,d in depth.items() if 2<=d<=5 and sep(q,used,2)),key=lambda q:((q[0]-g[0])**2+(q[1]-g[1])**2,q))
 for q in opts:
  if sep(q,used,2):
   used.append(q);algae.append(q)
   if len(algae)>=(i+1)*4:break
assert len(algae)==32
floorTypes={q:N+'lake_algae' for q in algae};floorTypes.update({(n['x'],n['z']):N+'lake_shell_ripe' for n in shells});floorTypes[rel]=N+'lake_relic'
edits=[];guards={}
def add(q,t):
 a=actual[q]
 if a==t:guards[q]=a
 else:
  assert q not in guards
  edits.append([*q,a,t])
for x,z in sorted(lake):
 d=depth[x,z];y=floor((x,z))
 guards[x,-56,z]=W
 # Leave actual original shallows and all shores unmodified.
 if d==1:guards[x,-57,z]=S;continue
 add((x,y,z),floorTypes.get((x,z),S))
 guards[x,y-1,z]=actual[x,y-1,z]
 for yy in range(y+1,-56):add((x,yy,z),W)
# Every adjacent shore cell is verified, including retained plants/paths when present.
shore={(x+dx,z+dz) for x,z in lake for dx,dz in ((-1,0),(1,0),(0,-1),(0,1)) if (x+dx,z+dz) not in lake}
for x,z in shore:
 for y in range(-62,-54):guards[x,y,z]=actual[x,y,z]
assert len({tuple(v[:3]) for v in edits})==len(edits)
assert not any(tuple(v[:3]) in guards for v in edits)
# Water-only paths through distinct real depth bands. Cells are authored from verified plan,
# but BDS additionally re-reads each motion segment and collision footprint.
habitats={};slots=[]
for id,kind,goal,radius,count,ys,spawnY in [
 ('north','minnow',(299,-316),7,3,[-57,-58],-57),
 ('south','minnow',(298,-290),7,3,[-57,-58],-57),
 ('deep','ray',(301,-302),7,2,[-58,-59,-60],-59)]:
 cx,cz=nearest(goal,[q for q,d in depth.items() if d>=(-55-spawnY) and sep(q,[rel],2)])
 cells=[]
 for (x,z),d in sorted(depth.items()):
  if math.hypot(x-cx,z-cz)>radius:continue
  for y in ys:
   if floor((x,z))<y<=-56:cells.append([x,y,z])
 choices=[tuple(q) for q in cells if q[1]==spawnY and sep((q[0],q[2]),[rel],2)]
 picked=[]
 for i in range(count):
  q=min((q for q in choices if all(math.hypot(q[0]-a[0],q[2]-a[2])>=2.5 for a in picked)),key=lambda q:((q[0]-cx)**2+(q[2]-cz)**2,q))
  picked.append(q);slots.append({'id':id+'_'+str(i+1),'kind':kind,'habitat':id,'spawn':list(q)})
 habitats[id]={'kind':kind,'cells':cells}
samples=[{'x':q[0],'z':q[1],'depth':depth[q],'floor':floorTypes.get(q,S)} for q in [rel,*[(n['x'],n['z']) for n in shells],nearest((282,-296),[q for q,d in depth.items() if d==1])]]
plan={'id':'mirror_lake_115','edits':edits,'guards':[[*q,t] for q,t in sorted(guards.items())],'shells':shells,'relic':{'x':rel[0],'y':floor(rel),'z':rel[1]},'algae':[[x,floor((x,z)),z] for x,z in algae],'habitats':habitats,'slots':slots,'samples':samples,'depthCounts':{str(d):list(depth.values()).count(d) for d in range(1,6)},'waterColumns':len(lake)}
plan['digest']=hashlib.sha256(json.dumps(plan,separators=(',',':'),sort_keys=True).encode()).hexdigest()
out=src/'behavior_pack/scripts/mirror_lake_plan.js';out.write_text('export const MIRROR_LAKE='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('lake plan',len(edits),'edits',len(guards),'guards',plan['depthCounts'],'shells',shells,'relic',plan['relic'],'habitats',[(k,len(v['cells'])) for k,v in habitats.items()],flush=True)
