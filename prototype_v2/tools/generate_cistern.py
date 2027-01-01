from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1]
survey=json.loads((R/'docs/cistern_survey.json').read_text(encoding='utf8'))
before={(x,y,z):t for x,y,z,t in survey['observed']}
assert len(before)==3360 and not survey['bad'] and not survey['entities']
N='lanternmap:';A='minecraft:air';S='minecraft:stone_bricks';desired={}
def put(x,y,z,t,states=None):
 assert 350<=x<=361 and 76<=z<=86 and -60<=y<=-47
 assert (x,y,z) in before
 desired[x,y,z]=(t,states)
for x in range(350,362):
 for z in range(76,87):
  y=max(y for y in range(-60,-46) if before[x,y,z]!=A);assert -58<=y<=-56
  for Y in range(y,-55):put(x,Y,z,S)
  if (x in (350,361) or z in (76,86)) and not (x==350 and z in (83,84)):
   for Y in range(-55,-52):put(x,Y,z,N+'stone')
  if x in (350,361) and z in (76,86):
   for Y in range(-55,-51):put(x,Y,z,N+'beam')
# Partial roof over the old machinery and reward nook. Open centre for water/sky visibility.
for x in range(350,362):
 for z in (76,86):put(x,-52,z,N+'roof')
for x in (350,361):
 for z in range(77,86):put(x,-52,z,N+'roof')
# Reward compartment, wall and two-wide actual gate.
gate=[]
for z in range(77,86):
 for y in range(-55,-52):
  if z in (83,84) and y in (-55,-54):put(358,y,z,N+'metal');gate.append([358,y,z])
  else:put(358,y,z,N+'stone')
for x in range(358,362):
 for z in range(77,86):put(x,-52,z,N+'roof')
# Native water source in elevated reservoir, a real dam, and lower stone channel.
for x in range(351,358):
 for z in (79,81):
  for y in (-56,-55):put(x,y,z,S)
for x in (351,357):
 for y in (-56,-55):put(x,y,80,S)
for x in range(352,357):put(x,-57,80,S)
for x in (352,353):put(x,-56,80,S)
for x in (354,355,356):put(x,-56,80,A);put(x,-55,80,A)
put(356,-55,80,S) # a narrow crossing deck above the lower flowing cell
dam=[353,-55,80];put(*dam,N+'metal')
source=[352,-55,80];put(*source,'minecraft:water',{'liquid_depth':0})
# Separate native lever circuits, real measured signals at final dust.
leverA=[351,-55,77];leverB=[357,-55,85];wireA=[[x,-55,77] for x in (352,353,354)];wireB=[[x,-55,85] for x in (356,355,354)]
for q in [leverA,leverB]:put(*q,'minecraft:lever',{'lever_direction':'up_east_west','open_bit':False})
for q in wireA+wireB:put(*q,'minecraft:redstone_wire')
valveA=[351,-55,78];valveB=[357,-55,84];put(*valveA,N+'cistern_intake');put(*valveB,N+'cistern_outlet')
# Distinct valve pedestal lights and nook survey marker, no obstruction along access.
put(351,-55,85,N+'beam');put(351,-54,85,N+'lamp')
put(360,-55,84,N+'survey_tag')
put(360,-55,78,N+'beam');put(360,-54,78,N+'lamp')
marker=[360,-55,84]
# Keep water placed last; native flow blocked by solid dam and measured walls.
edits=[]
for q,(t,states) in sorted(desired.items(),key=lambda a:(a[0]==tuple(source),a[0][1],a[0][2],a[0][0])):
 old=before[q]
 if old==t and states is None:continue
 # no existing non-terrain construction in footprint
 assert old in (A,N+'ground',N+'stone'),(q,old,t)
 edits.append([*q,old,t]+([states] if states else []))
guards=[[x,y,z,t] for (x,y,z),t in before.items() if (x,y,z) not in desired and 349<=x<=362 and 75<=z<=87 and -58<=y<=-52 and (x in (349,362) or z in (75,87))]
assert not any(tuple(v[:3]) in {tuple(q[:3]) for q in edits} for v in guards)
# These cells may change due to native flow after unlocking. All other material stays immutable.
flow=[[x,y,80] for x in range(353,357) for y in (-56,-55) if x!=353 or y!=-56]
spill=[[x,y,z] for x in range(351,358) for z in (78,82) for y in (-55,-54)]
plan={'edits':edits,'guards':guards,'leverA':leverA,'leverB':leverB,'valveA':valveA,'valveB':valveB,'wireA':wireA,'wireB':wireB,'dam':dam,'source':source,'target':[356,-56,80],'flow':flow,'spill':spill,'gate':gate,'marker':marker,'entry':[349,-55,83],'deadlineMs':10000}
raw=json.dumps(plan,separators=(',',':'),ensure_ascii=False);plan['digest']=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/cistern_plan.js').write_text('export const CISTERN_PLAN='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('CISTERN',len(edits),len(guards),plan['digest'])
