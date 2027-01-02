from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];N='lanternmap:';AIR='minecraft:air';STONE=N+'stone'
s=json.loads((R/'docs/towa_measured_v1270.json').read_text(encoding='utf8'));assert s['n']==70760 and not s['unloaded']
old={(x,y+64,z):t for x,z,c in s['rows'] for y,t in enumerate(c)}
ed={};guards=set();walk=[]
def edit(q,t):
 assert q in old and old[q] in (STONE,AIR),(q,old.get(q),t)
 ed[q]=t
def chamber(x,z):
 assert old[x,65,z]==STONE and old[x,69,z] in (STONE,N+'ground'), (x,z)
 for y in range(66,69):edit((x,y,z),AIR)
 guards.add((x,65,z));guards.add((x,69,z));walk.append([x,66,z])
# Preserve existing point-room and water channel. Extend on the surveyed solid rock behind its cabinet.
for x in range(-23,-15):
 for z in range(21,26):
  if (x,z) in [(-20,23),(-20,24)]:continue # retained native stone baffle
  chamber(x,z)
# Separate alternate route to existing drainage corridor.
for x,z in [(-15,23),(-15,24),(-14,24),(-13,24),(-13,23)]:
 if old[x,66,z]==AIR and old[x,67,z]==AIR:guards.update((x,y,z) for y in [65,66,67]);walk.append([x,66,z])
 else:chamber(x,z)
# Behind the two-input physical lock is the actual sabotage evidence, not an extra reward button.
for x,z in [(-22,26),(-23,27),(-22,27),(-21,27)]:
 chamber(x,z)
target=(-23,66,24);ta_wire=(-22,66,24);ta_lamp=(-21,66,24)
plate=(-17,66,22);pb_wire=(-17,66,23);pb_lamp=(-17,66,24)
gate=[(-22,66,26),(-22,67,26)];evidence=(-22,66,27);loan=(-22,66,21)
# Use a native weighted plate so a dropped material or a living player can keep it active.
for q,t in [(target,'minecraft:target'),(ta_wire,'minecraft:redstone_wire'),(ta_lamp,'minecraft:redstone_lamp'),(plate,'minecraft:light_weighted_pressure_plate'),(pb_wire,'minecraft:redstone_wire'),(pb_lamp,'minecraft:redstone_lamp'),(evidence,N+'survey_tag'),(loan,N+'home_cargo_shelf')]:
 edit(q,t)
for q in gate:edit(q,N+'metal')
# Entrance from old cabinet room must remain open through a neighboring cell.
# The shelf must not block the entrance: -21,21 is a second clear opening.
for q in [(-22,66,20),(-21,66,20),(-21,67,20),(-23,66,20),(-21,66,18),(-21,67,18),(-18,66,18),(-13,66,23)]:
 guards.add(q)
# Gate and lights are dynamic after commissioning; installer verifies initial types before activation.
for x,z in [(-23,22),(-18,25)]:edit((x,68,z),N+'lamp')
# Only keep guards outside edit set; old open tutorial door is protected by separate mechanic, not a precondition.
guards={q for q in guards if q not in ed and q not in [(-21,66,18),(-21,67,18)]}
ed={q:t for q,t in ed.items() if old[q]!=t}
walk=[q for q in walk if ed.get(tuple(q),old[tuple(q)]) in (AIR,'minecraft:redstone_wire','minecraft:light_weighted_pressure_plate')]
p={'id':'towa_waterwork_action','edits':[[*q,old[q],t] for q,t in sorted(ed.items())],'guards':[[*q,old[q]] for q in sorted(guards)],'target':target,'targetWire':ta_wire,'targetLamp':ta_lamp,'plate':plate,'plateWire':pb_wire,'plateLamp':pb_lamp,'gate':gate,'evidence':evidence,'loan':loan,'walk':walk,'bounds':[-24,65,20,-13,69,27]}
p['digest']=hashlib.sha256(json.dumps(p,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(R/'behavior_pack/scripts/towa_waterwork_plan.js').write_text('export const TOWA_WATERWORK='+json.dumps(p,separators=(',',':'))+';\nexport const TOWA_WATERWORK_KEY="lanternmap:towa.waterwork.site.v1";\n',encoding='utf8')
print('edits',len(p['edits']),'guards',len(p['guards']),'walk',len(walk),p['digest'])
