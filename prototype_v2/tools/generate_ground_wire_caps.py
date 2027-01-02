from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts'
rows=json.loads((R/'docs/ground_wire_caps_measured_v1420.json').read_text(encoding='utf8'));assert len(rows)==14
edits=[];guards={};overrides=[];sources=[]
for row in rows:
 x,y,z=row['p'];B={tuple(v[:3]):v[3] for v in row['blocks']}
 src=S/(row['id']+'.js');s=src.read_text(encoding='utf8');plan=json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
 if row['expected']=='minecraft:redstone_wire':
  assert B[(0,0,0)]=='minecraft:redstone_wire' and B[(0,1,0)]=='minecraft:air';q=(x,y+1,z)
  prior=next((v for v in plan.get('edits',[])+plan.get('guards',[]) if tuple(v[:3])==q),None)
  if prior:
   assert prior[3]=='minecraft:air' or len(prior)>=5 and prior[4]=='minecraft:air',prior
   overrides.append({'oldPlan':row['id'],'row':prior})
  edits.append([*q,'minecraft:air','lanternmap:wire_case']);guards[(x,y,z)]='minecraft:redstone_wire';guards[(x,y-1,z)]=B[(0,-1,0)]
 elif row['id']=='spring_pump_plan':
  assert B[(0,0,-1)]=='minecraft:air' and B[(0,1,0)]=='minecraft:piston'
  q=(x,y,z-1)
  assert not any(tuple(v[:3])==q for v in plan.get('edits',[])+plan.get('guards',[]))
  edits.append([*q,'minecraft:air','minecraft:stone_bricks'])
  guards[(x,y,z)]='minecraft:stone_bricks';guards[(x,y+1,z)]='minecraft:piston';sources.append([x,y,z])
 elif row['id']=='west_cart_plan':
  # The dynamic source below the original piston is already enclosed by four beams and floor.
  assert all(B[d]=='lanternmap:beam' for d in [(-1,0,0),(1,0,0),(0,0,1),(0,0,-1)]) and B[(0,1,0)]=='minecraft:piston'
  for dx,dy,dz in [(-1,0,0),(1,0,0),(0,0,1),(0,0,-1),(0,-1,0),(0,1,0)]:guards[(x+dx,y+dy,z+dz)]=B[(dx,dy,dz)]
  guards[(x,y,z)]='minecraft:stone_bricks';sources.append([x,y,z])
 else:raise AssertionError(row)
assert len(edits)==13 and len({tuple(v[:3]) for v in edits})==13
plan={'id':'ground-west-cistern-workshop-spring-caps-v1','edits':sorted(edits),'guards':[[*q,v] for q,v in sorted(guards.items())],'dynamicSources':sources,'verifiedOldAir':overrides}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'ground_wire_caps_plan.js').write_text('export const GROUND_WIRE_CAPS='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('ground caps',len(edits),len(guards),len(overrides),len(sources))
