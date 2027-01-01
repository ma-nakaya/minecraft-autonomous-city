# -*- coding: utf-8 -*-
from pathlib import Path
import json,hashlib
r=Path(__file__).resolve().parents[1];data=json.loads((r/'docs/basin_annex_survey.json').read_text(encoding='utf8'));g={(x,y,z):t for x,z,vals in data['basin'] for y,t in zip(range(49,66),vals)}
old=json.loads((r/'behavior_pack/scripts/sky_basin_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0]);mine=json.loads((r/'behavior_pack/scripts/mine_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0]);reserved={tuple(q[:3]) for p in (old,mine) for field in ('edits','guards') for q in p[field]};A='minecraft:air';N='lanternmap:';ed={};guards={}
def keep(q):
 q=tuple(q);assert g[q] is not None;guards[q]=g[q]
def put(q,t,allow=(A,),state=None):
 q=tuple(q);b=g[q];assert b in allow or b==t,(q,b,t);assert q not in reserved or b==t,(q,'old site reserved');assert q not in ed,(q,'duplicate');
 if b==t and state is None:keep(q);return
 assert q not in reserved;ed[q]=[*q,b,t]+([state] if state else [])
path=[]
for x,z in [(39,z) for z in range(1,-5,-1)]+[(40,z) for z in range(-4,-19,-1)]+[(41,-18)]+[(40,z) for z in range(-19,-23,-1)]+[(41,z) for z in range(-22,-31,-1)]+[(x,-30) for x in range(40,29,-1)]+[(30,-31),(30,-32)]:
 if (x,z) in path:continue
 path.append((x,z));q=(x,50,z);assert g[x,51,z]==g[x,52,z]==A,(x,z)
 if q in reserved:keep(q)
 else:put(q,N+'path',allow=(N+'ground',N+'stone',N+'path',N+'moss'))
 for y in (51,52):keep((x,y,z))
# Main room at surveyed clear cells. West doors, separate locked archive, actual roof.
for x in range(42,51):
 for z in range(-22,-13):
  put((x,50,z),N+'stone',allow=(N+'ground',N+'stone'))
  put((x,55,z),N+'stone')
  if x in (42,50) or z in (-22,-14) or x==47:
   for y in range(51,55):
    if x==42 and z in (-18,-17) and y<54:keep((x,y,z));continue
    if x==47 and z==-18 and y<53:put((x,y,z),N+'metal');continue
    t=N+'stone' if y in (51,54) or x==47 else N+'plaster'
    if y==53 and x==50 and z in (-20,-16):t=N+'glass'
    put((x,y,z),t)
# Distinct working and storage furnishings, keeping circulation and lever access clear.
for q,t in [((43,51,-20),N+'survey_tag'),((43,51,-16),N+'home_parts_cabinet'),((45,51,-19),N+'empty_crate'),((48,51,-21),N+'home_bookshelf'),((49,51,-21),N+'home_map_desk'),((49,51,-20),N+'survey_tag'),((49,51,-15),N+'empty_crate'),((43,53,-21),N+'lamp'),((46,53,-15),N+'lamp'),((49,53,-16),N+'lamp')]:put(q,t)
leverA=[44,51,-21];leverB=[44,51,-15];wireA=[[45,51,-21],[46,51,-21]];wireB=[[45,51,-15],[46,51,-15]]
switchA=[43,51,-21];switchB=[43,51,-17];put(switchA,N+'cistern_intake');put(switchB,N+'cistern_outlet')
for q in [leverA,leverB]:put(q,'minecraft:lever',state={'lever_direction':'up_east_west','open_bit':False})
for q in wireA+wireB:put(q,'minecraft:redstone_wire')
# Irregular path-side lamps, low stone ruins & vegetation pockets (not corridors of identical walls).
for q in [(38,51,-5),(41,51,-10),(38,51,-18),(42,51,-27),(33,51,-29)]:
 if g[q]==A and q not in reserved and q not in ed and q not in guards:
  put(q,N+'stone');put((q[0],52,q[2]),N+'lamp')
for q in [(36,51,-8),(36,51,-9),(35,51,-9),(35,51,-19),(36,51,-19),(36,51,-20),(44,51,-29),(45,51,-29),(45,51,-28)]:
 if g[q]==A and q not in reserved and q not in guards and q not in ed:put(q,N+'stone')
# Explicit clear approach plus interior transit. Native levers and wire live on floor, not in walls.
for q in [(43,51,-18),(44,51,-18),(45,51,-18),(46,51,-18),(48,51,-18),(49,51,-18),(49,51,-19),(44,51,-20),(44,51,-16)]:
 for dy in (0,1):keep((q[0],q[1]+dy,q[2]))
for q in ed:guards.pop(q,None)
plan={'id':'basin_annex_01','v':1,'path':[list(q) for q in path],'room':[42,-22,50,-14],'clue':[43,51,-20],'record':[49,51,-20],'leverA':leverA,'leverB':leverB,'switchA':switchA,'switchB':switchB,'wireA':wireA,'wireB':wireB,'gate':[[47,51,-18],[47,52,-18]],'edits':[ed[q] for q in sorted(ed)],'guards':[[*q,guards[q]] for q in sorted(guards)]}
plan['digest']=hashlib.sha256(json.dumps(plan,separators=(',',':')).encode()).hexdigest();(r/'behavior_pack/scripts/basin_annex_plan.js').write_text('export const BASIN_ANNEX_PLAN='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8');print('BASIN ANNEX',len(ed),len(guards),'path',len(path),plan['digest'])
