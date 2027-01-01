# -*- coding: utf-8 -*-
"""Create a deterministic additive plan from the exact isolated BDS survey."""
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[1];data=json.loads((root/'docs/sky_basin_survey_excerpt.json').read_text(encoding='utf8'))
g={(x,y,z):t for x,y,z,t in data['cells']};N='lanternmap:';air='minecraft:air';ed={};guards={}
def before(q):
 x,y,z=q;assert 28<=x<=58 and -33<=z<=33 and 49<=y<=73,q
 return g[x,y,z]
def add(q,after,state=None,allow=(air,)):
 q=tuple(q);old=before(q);assert old in allow or old==after,(q,old,after)
 if old==after and state is None:guards[q]=old;return
 row=[*q,old,after]
 if state is not None:row.append(state)
 assert q not in ed or ed[q]==row,(q,ed.get(q),row)
 ed[q]=row
def guard(q):
 q=tuple(q);guards[q]=before(q)
def support(q):
 q=tuple(q);t=before(q)
 if t==air:add(q,N+'stone')
 else:guard(q);assert t in (N+'stone',N+'ground',N+'path'),(q,t)
# Existing bridge approach stays intact.
for x in (37,38):
 for z in (24,25,26):
  for y in (70,71,72):guard((x,y,z))
# Stairs ascending south, consecutive 20 blocks. Top south step touches original bridge.
steps=[]
for i,z in enumerate(range(23,3,-1)):
 y=70-i
 for x in (37,38):
  add((x,y,z),'minecraft:stone_brick_stairs',{'weirdo_direction':2,'upside_down_bit':False})
  support((x,y-1,z))
  for dy in (1,2):assert before((x,y+dy,z))==air;guard((x,y+dy,z))
  steps.append([x,y,z])
 for x in (36,39):
  rail=(x,y+1,z);t=before(rail)
  if t==air:add(rail,N+'beam')
  else:assert t==N+'stone';guard(rail)
  support((x,y,z))
 # Vertical structural piers with alternating columns; no continuous barricade.
 if z in (23,17,11):
  for x in (36,39):
   for yy in range(51,y):support((x,yy,z))
# Ground-level turning path; doesn't remove ancient columns or bridge.
for x,z in [(37,4),(38,4),(38,3),(39,3),(38,2),(39,2),(39,1),(40,1),(40,2),(41,1),(41,2)]:
 add((x,50,z),N+'path',allow=(N+'ground',N+'stone',N+'path'));assert before((x,51,z))==before((x,52,z))==air;guard((x,51,z));guard((x,52,z))
# Rain catch room at original empty lower floor east of stair, roof and structural walls.
room=[40,-3,49,3];door={(40,1),(40,2)}
for x in range(40,50):
 for z in range(-3,4):
  add((x,50,z),N+'stone',allow=(N+'ground',N+'stone',N+'path')) if (x,50,z) not in ed else None
  add((x,55,z),N+'stone')
  if x in (40,49) or z in (-3,3):
   for y in range(51,55):
    if (x,z) in door and y<54:guard((x,y,z));continue
    tile=N+'stone' if y==51 or y==54 or (x+z)%3==0 else N+'plaster'
    if y==53 and x==49 and z in (-1,1):tile=N+'glass'
    add((x,y,z),tile)
# Concrete tank with water behind low stone wall; actual water placed last.
water=[]
for z in range(-1,2):
 for x in (47,48):water.append((x,51,z))
for z in range(-2,3):
 add((46,51,z),N+'metal')
 for x in (47,48):
  if z in (-2,2):add((x,51,z),N+'stone')
  else:
   for y in (52,53):guard((x,y,z))
# Visible control desk and signs. Leave clear transit in front of it.
clue=[42,51,-2];console=[43,51,-2];add(clue,N+'survey_tag');add(console,N+'utility_valve');add((44,51,-2),N+'metal')
for x,z in [(41,-2),(45,2)]:add((x,52,z),N+'lamp');support((x,51,z))
# Guard walking space, including the two real door openings.
for x in range(41,46):
 for z in range(-1,3):
  for y in (51,52,53):guard((x,y,z))
for q in water:add(q,'minecraft:water')
guards={q:t for q,t in guards.items() if q not in ed}
edits=[ed[q] for q in sorted(ed) if q not in water]+[ed[q] for q in water]
plan={'id':'sky_basin_pump','v':1,'surveyBounds':[28,-33,58,33,49,73],'steps':steps,'entry':[37,71,25],'landing':[38,51,4],'room':room,'clue':clue,'console':console,'water':[list(q) for q in water],'edits':edits,'guards':[[*q,t] for q,t in sorted(guards.items())]}
raw=json.dumps(plan,separators=(',',':'));digest=hashlib.sha256(raw.encode()).hexdigest()
(root/'behavior_pack/scripts/sky_basin_plan.js').write_text('export const BASIN_PLAN='+raw+';\nexport const BASIN_SHA='+json.dumps(digest)+';\n',encoding='utf8')

print('SKY BASIN',len(edits),'edits',len(guards),'guards',len(steps),'stairs',len(water),'water',digest)
