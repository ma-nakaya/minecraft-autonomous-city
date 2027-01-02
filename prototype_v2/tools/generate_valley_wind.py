from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts';N='lanternmap:';AIR='minecraft:air'
raw=json.loads((R/'docs/valley_measured_v1280.json').read_text(encoding='utf8'));B={(x,y,z):t for x,z,c in raw['rows'] for y,t in enumerate(c,48)}
g=json.loads((S/'valley_grove_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0]);assert raw['n']==195657 and not raw['unloaded'];G={tuple(a[:3]):a[4] for a in g['edits']}
ed={};guards=set()
def put(q,t,state=None):
 assert B[q]==AIR and q not in G and q not in ed,(q,B[q]);ed[q]=(t,state)
# A little abandoned wind-control passage built against an existing stone pillar (x39,z11).
# One-block aisle x40, 2-block headroom, two piston heads at z10 & z13.
for z in range(9,15):
 for y in [51,52]:
  if z in [10,13] and y==51:put((39,y,z),'minecraft:piston',{'facing_direction':4})
  elif B[39,y,z]==AIR:put((39,y,z),N+'stone' if z in [9,14] else N+'beam')
  else:guards.add((39,y,z))
  put((41,y,z),N+'stone' if z in [9,14] else N+'plaster')
 put((40,53,z),N+'beam')
 for x in [39,40,41]:guards.add((x,50,z))
 for y in [51,52]:guards.add((40,y,z))
# Power contacts are outside the aisle, only exact source cell toggles. Lamp visible on side of apparatus.
for z in [10,13]:
 put((38,51,z),'minecraft:stone_bricks')
 put((38,52,z),'minecraft:redstone_lamp')
 guards.add((38,50,z))
# Roofed shelter/reward mark positioned beyond both shutters, reachable without jumping.
put((40,51,15),N+'cache')
put((39,51,8),N+'survey_tag')
put((41,51,8),N+'lamp')
for q in [(40,50,8),(40,50,15),(40,52,15),(40,53,15),(39,50,8),(41,50,8),(40,51,7),(40,52,7),(40,51,8),(40,52,8)]:guards.add(q)
guards-=ed.keys()
plan={'id':'sky-valley-wind-shutters','edits':[[*q,B[q],t]+([st] if st else []) for q,(t,st) in sorted(ed.items())],'guards':[[*q,B[q]] for q in sorted(guards)],'pistons':[[39,51,10],[39,51,13]],'sources':[[38,51,10],[38,51,13]],'heads':[[40,51,10],[40,51,13]],'lamps':[[38,52,10],[38,52,13]],'cache':[40,51,15],'hint':[39,51,8],'walk':[[40,51,z] for z in range(7,15)]}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'valley_wind_plan.js').write_text('export const VALLEY_WIND='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('edits',len(ed),'guards',len(guards),'digest',plan['digest'])
