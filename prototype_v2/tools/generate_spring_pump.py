from pathlib import Path
import json,hashlib
b=Path(__file__).resolve().parents[1];rows=json.loads((b/'docs/spring_pump_survey_v1030.json').read_text(encoding='utf8'));assert len(rows)==900 and all(len(a)==14 and None not in a for _,_,a in rows)
m={(x,y,z):a[y+61] for x,z,a in rows for y in range(-61,-47)}
edits={};guards={};fixed={};N='lanternmap:';AIR='minecraft:air';STONE='minecraft:stone_bricks'
def ed(q,t,states=None):
 old=m[q];assert old==AIR,(q,old,t)
 assert q not in edits and q not in guards
 edits[q]=[*q,old,t]+([states] if states else [])
def guard(q):
 assert q not in edits;guards[q]=[*q,m[q]]
def floor(x,z,y=-56):
 # Foundation only in surveyed air, existing terrain support never replaced.
 for yy in range(-58,y):
  q=(x,yy,z);t=m[q]
  if t==AIR:ed(q,STONE)
  else:assert t in [N+'ground',N+'moss',N+'stone',N+'path'],(q,t);guard(q)
 q=(x,y,z);ed(q,STONE);fixed[q]=STONE
plate=(618,-55,65);lever=(619,-55,66);wires=[(618,-55,66),(618,-55,67)];piston=(618,-55,69);relay=(618,-56,69);source=(617,-55,70);before=(618,-55,70);after=(618,-55,71);outlet=(620,-55,70);control=(617,-56,65);cache=(620,-57,72)
# Actual compact tank and signal strip above existing ground.
for x in range(616,622):
 for z in range(69,72):floor(x,z)
for z in range(65,68):floor(618,z)
floor(619,66)
for x in range(616,622):
 for z in range(69,72):
  q=(x,-55,z)
  if x in (616,621) or z in (69,71):
   if q in (piston,after):continue
   ed(q,STONE);fixed[q]=STONE
# The movable plug is the only initial barrier.
ed(plate,'minecraft:stone_pressure_plate',{'redstone_signal':0})
ed(lever,'minecraft:lever',{'lever_direction':'up_east_west','open_bit':False})
for q in wires:ed(q,'minecraft:redstone_wire',{'redstone_signal':0})
ed(piston,'minecraft:piston',{'facing_direction':2})
ed(before,'minecraft:oak_planks')
for q in (after,outlet,(619,-55,70),(618,-55,68)):
 guard(q);assert m[q]==AIR
ed(control,N+'survey_tag');ed(cache,N+'cache')
for q in [(617,-57,65),(620,-58,72)]:
 guard(q);assert m[q] in [N+'ground',N+'moss',N+'path']
# Protect the dry exterior; the actual outlet is bounded by closed walls.
leaks=[]
for x in range(616,622):
 for z in (68,72):
  q=(x,-55,z)
  if q in edits or q in guards:continue
  assert m[q]==AIR;guard(q);leaks.append(q)
for z in range(69,72):
 for x in (615,622):
  q=(x,-55,z)
  if q in edits or q in guards:continue
  guard(q);assert m[q] not in ['minecraft:water','minecraft:flowing_water'];leaks.append(q)
# Relay is dynamic, remove it from fixed wall checks.
fixed.pop(relay)
# Water source last, only after containment is installed.
ed(source,'minecraft:water')
assert list(edits)[-1]==source
p={'id':'spring_pump_103','edits':list(edits.values()),'guards':list(guards.values()),'plate':plate,'lever':lever,'wires':wires,'piston':piston,'relay':relay,'source':source,'before':before,'after':after,'outlet':outlet,'control':control,'cache':cache,'sealed':[[*q,t] for q,t in fixed.items()],'leaks':leaks,'facing':2}
p['digest']=hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()
(b/'behavior_pack/scripts/spring_pump_plan.js').write_text('export const SPRING_PUMP_PLAN='+json.dumps(p,separators=(',',':'))+';\n',encoding='utf8')
print('PUMP',len(edits),'edits',len(guards),'guards',p['digest'])
