# -*- coding: utf-8 -*-
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[1];N='lanternmap:';air='minecraft:air';S=N+'stone';GR=N+'ground'
observed={(x,y,z):t for x,y,z,t in json.loads((root/'docs/mine_survey_excerpt.json').read_text(encoding='utf8'))['cells']}
used={};ed={};guards={}
def before(q):
 q=tuple(q);t=observed[q];used[q]=t;return t
def add(q,t,allow=(air,)):
 q=tuple(q);old=before(q);assert old in allow or old==t,(q,old,t)
 if old==t:guards[q]=old;return
 row=[*q,old,t];assert q not in ed or ed[q]==row,(q,ed.get(q),row);ed[q]=row
def guard(q):
 q=tuple(q);guards[q]=before(q)
# New low protective rail follows existing north edge. Low viewpoint leaves panorama.
rail=[]
for x in range(29,57):
 q=(x,51,-38);t=before(q);floor=before((x,50,-38))
 if t==air and floor in (GR,S):add(q,N+'beam');rail.append(list(q))
 else:guard(q)
 if x in (32,38,44,50,56) and t==air:
  add((x,52,-38),N+'lamp')
 guard((x,50,-38))
# Curving footpath from saved player location to mine near western wall.
trail=[(x,-36) for x in range(33,42)]+[(33,z) for z in range(-35,-30)]+[(x,-31) for x in range(30,33)]+[(30,-30),(30,-29),(31,-28)]
for x,z in trail:
 if before((x,51,z))==before((x,52,z))==air and before((x,50,z)) in (GR,S,N+'path'):
  add((x,50,z),N+'path',allow=(GR,S,N+'path'))
  for y in (51,52):guard((x,y,z))
# Two openings in existing west cliff and a genuinely excavated winding room.
rooms=set()
def rect(x0,x1,z0,z1):return {(x,z) for x in range(x0,x1+1) for z in range(z0,z1+1)}
rooms |= rect(25,29,-32,-28) # safe entrance/ambient habitat
rooms |= rect(22,25,-31,-29) # westward corridor
rooms |= rect(21,23,-29,-25) # turn south, no line of sight from entrance into combat
rooms |= rect(19,25,-25,-20) # optional combat chamber
rooms |= rect(25,29,-22,-21) # secondary exit trail
# Carve interior stone only. Leave old ceiling and floor structurally intact.
for x,z in sorted(rooms):
 for y in range(51,55):add((x,y,z),air,allow=(S,air))
 guard((x,50,z));guard((x,55,z))
 assert before((x,50,z)) in (S,GR) and before((x,55,z))==S
# Override selected formerly carved cells with authentic furniture/lighting. Need original before and no unplanned erase.
def inside(q,t):
 q=tuple(q);assert (q[0],q[2]) in rooms;old=before(q);assert old==S;qrow=[*q,old,t];ed[q]=qrow
# Timber uprights and crossbars decorate openings with adequate 3-block clearance.
for x,z in [(25,-32),(25,-28),(29,-32),(29,-28),(19,-25),(19,-20),(25,-25),(25,-20)]:
 for y in range(51,55):inside((x,y,z),N+'beam')
for x in (26,27,28):
 inside((x,54,-28),N+'beam')
for x,z in [(27,-32),(23,-27),(20,-24),(24,-20)]:
 inside((x,54,z),N+'lamp')
clue=[28,51,-32];sample=[20,51,-20]
inside(clue,N+'survey_tag');inside(sample,N+'gather_crystal')
# Decorative ore in surviving walls and mine braces near entrance. No old stone dug outside the rooms.
for x,y,z in [(19,52,-24),(19,53,-24),(20,53,-20),(24,53,-20)]:
 inside((x,y,z),N+'metal')
# Floor paths in hallways use existing stone where needed; no destructive underside.
for x,z in sorted(rooms):
 if (x+z)%3==0 and before((x,50,z))==S:add((x,50,z),N+'path',allow=(S,))
# Safe cave creature vs hostile chamber positions; all spawn/patrol foot and body checked by plan.
slots=[
 {'id':'glow_a','type':'glow_crawler','x':27,'y':51,'z':-30,'zone':[26,28,-31,-30],'patrol':[[26,-31],[28,-30]]},
 {'id':'claw_a','type':'mine_claw','x':21,'y':51,'z':-23,'zone':[20,24,-24,-21],'patrol':[[21,-24],[24,-23],[22,-21]]},
 {'id':'claw_b','type':'mine_claw','x':23,'y':51,'z':-21,'zone':[20,24,-24,-21],'patrol':[[23,-22],[20,-23],[24,-24]]},
]
for s in slots:
 for x,z in [(s['x'],s['z']),*s['patrol']]:
  assert (x,z) in rooms,(s,x,z)
  for y in (51,52):assert ed.get((x,y,z),[None,None,None,None,before((x,y,z))])[4]==air,(s,x,y,z)
# Verification includes precisely retained ceiling and supporting floors, excluding actual edits.
guards={q:t for q,t in guards.items() if q not in ed}
data={'id':'sky_north_mine','v':1,'rail':rail,'clue':clue,'sample':sample,'entrances':[[29,51,-31],[29,51,-22]],'slots':slots,'edits':list(ed.values()),'guards':[[*q,t] for q,t in sorted(guards.items())]}
raw=json.dumps(data,separators=(',',':'));data['digest']=hashlib.sha256(raw.encode()).hexdigest()
(root/'behavior_pack/scripts/mine_plan.js').write_text('export const MINE_PLAN='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')

print('MINE',len(data['edits']),len(data['guards']),'rail',len(rail),'interior floor',len(rooms),'slots',len(slots),data['digest'])
