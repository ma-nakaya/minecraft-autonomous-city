from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts'
rows=json.loads((R/'docs/route_wire_caps_measured_v1430.json').read_text(encoding='utf8'));assert len(rows)==10
edits=[];guards={};overrides=[];sources=[]
for row in rows:
 x,y,z=row['p'];B={tuple(v[:3]):v[3] for v in row['blocks']};assert B[(0,1,0)]=='minecraft:air'
 raw=(S/(row['id']+'.js')).read_text(encoding='utf8');plan=json.JSONDecoder().raw_decode(raw[raw.index('{'):])[0]
 q=(x,y+1,z);prior=next((v for v in plan.get('edits',[])+plan.get('guards',[]) if tuple(v[:3])==q),None)
 if prior:
  assert prior[3]=='minecraft:air' or len(prior)>=5 and prior[4]=='minecraft:air',prior
  overrides.append({'oldPlan':row['id'],'row':prior})
 if row['expected']=='minecraft:redstone_wire':
  assert B[(0,0,0)]=='minecraft:redstone_wire'
  guards[(x,y,z)]='minecraft:redstone_wire';guards[(x,y-1,z)]=B[(0,-1,0)]
  edits.append([*q,'minecraft:air','lanternmap:wire_case'])
 else:
  assert row['id']=='northwood_archive_plan' and B[(0,0,0)] in ('minecraft:stone_bricks','minecraft:redstone_block')
  guards[(x,y,z)]='minecraft:stone_bricks';sources.append([x,y,z]);guards[(x,y-1,z)]=B[(0,-1,0)]
  edits.append([*q,'minecraft:air','lanternmap:source_case'])
assert len(edits)==10 and len(sources)==1 and len({tuple(v[:3]) for v in edits})==10
plan={'id':'ground-route-archive-kayeri-caps-v1','edits':sorted(edits),'guards':[[*q,v] for q,v in sorted(guards.items())],'dynamicSources':sources,'verifiedOldAir':overrides}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'route_wire_caps_plan.js').write_text('export const ROUTE_WIRE_CAPS='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('route caps',len(edits),len(guards),len(overrides),len(sources))
