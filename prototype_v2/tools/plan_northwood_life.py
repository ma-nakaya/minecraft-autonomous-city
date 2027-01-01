# -*- coding: utf-8 -*-
from pathlib import Path
import json,collections,math
root=Path(__file__).resolve().parents[1]
p=json.loads((root/'behavior_pack/scripts/ground_northwood_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0])
h={(x,z):y+1 for x,z,y in p['height']};air='minecraft:air';blocks={}
for x,y,z,X,Y,Z,t in p['volumes']:
 for a in range(x,X+1):
  for c in range(z,Z+1):
   foot=h.get((a,c))
   if foot is None:continue
   for b in range(max(y,foot-1),min(Y,foot+1)+1):blocks[a,b,c]=t
paths={tuple(v) for path in p['paths'] for v in path};lake=set(map(tuple,p['lake']))
plants=set(map(tuple,p['flowers']+p['reeds']))
allowed={'lanternmap:ground','lanternmap:moss','lanternmap:path','lanternmap:coast_sand'}
def passable(q):
 x,z=q;y=h.get(q)
 if y is None or q in lake or q in plants or any(math.hypot(x-a,z-b)<6 for a,b in paths):return False
 if 260<=x<=283 and -333<=z<=-310:return False
 return blocks.get((x,y-1,z),air) in allowed and blocks.get((x,y,z),air)==blocks.get((x,y+1,z),air)==air
# Bounded connected habitat masks rather than a large rectangular attack zone.
areas={}
evidence=json.loads((root/'docs/northwood_life_survey.json').read_text(encoding='utf8'));survey=evidence['habitat']
slots=[]
for i,row in enumerate(survey):
 q=row['q'];kind=q['habitat']
 if kind=='optional_camp':continue
 anchor=(q['x'],q['z']);radius=4 if kind=='scenic_water_edge' else 7 if kind=='forest_herd' else 15
 mask={v for v in h if math.hypot(v[0]-anchor[0],v[1]-anchor[1])<=radius}
 good={v for v in mask if passable(v)}
 # Scenic/forage anchors use the real 7x7 surveyed cells at exact height.
 sample=[]
 for x,z,t in row['sample']:
  if (x,z) in good and t[1] in allowed and t[2:4]==[air,air] and h[x,z]==q['y']:sample.append((x,z))
 chosen=[]
 for v in sorted(sample,key=lambda v:math.hypot(v[0]-anchor[0],v[1]-anchor[1])):
  if all(math.hypot(v[0]-a,v[1]-b)>=2.2 for a,b in chosen):chosen.append(v)
  if len(chosen)==(1 if kind=='predator_range' else 2 if kind=='scenic_water_edge' else 3):break
 area='h'+str(i);areas[area]={'kind':kind,'anchor':[anchor[0],h[anchor],anchor[1]],'cells':[[x,h[x,z],z] for x,z in sorted(good)]}
 for n,(x,z) in enumerate(chosen):slots.append({'id':area+'_'+str(n),'habitat':area,'kind':kind,'spawn':[x,h[x,z],z]})
# Exact authored route from a predator to nearest herd (additional BDS survey required).
pred=[s for s in slots if s['kind']=='predator_range'][0];herd=[s for s in slots if s['kind']=='forest_herd']
start=(pred['spawn'][0],pred['spawn'][2]);nearest=sorted(herd,key=lambda s:math.hypot(s['spawn'][0]-start[0],s['spawn'][2]-start[1]))
q=collections.deque([start]);prev={start:None};goal=None
targets={(s['spawn'][0],s['spawn'][2]) for s in nearest if math.hypot(s['spawn'][0]-start[0],s['spawn'][2]-start[1])<24}
while q:
 v=q.popleft()
 if v in targets:goal=v;break
 for n in [(v[0]+1,v[1]),(v[0]-1,v[1]),(v[0],v[1]+1),(v[0],v[1]-1)]:
  if n in prev or n not in h or math.hypot(n[0]-start[0],n[1]-start[1])>25 or abs(h[n]-h[v])>1 or not passable(n):continue
  prev[n]=v;q.append(n)
route=[]
while goal is not None:route.append([goal[0],h[goal],goal[1]]);goal=prev[goal]
route.reverse()
data={'status':'authored topology; 21 spawn anchors and 13 initial predator route cells BDS verified','areas':areas,'slots':slots,'predator_to_herd':route}
assert all(v['clear'] for v in evidence['checks']);expected={tuple(v['t']['q']) for v in evidence['checks']};assert all(tuple(s['spawn']) in expected for s in slots) and all(tuple(q) in expected for q in route);(root/'behavior_pack/scripts/northwood_life_plan.js').write_text('export const LIFE_PLAN='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
print('SLOTS',collections.Counter(s['kind'] for s in slots),'areas',len(areas),'predator route',len(route),route)
