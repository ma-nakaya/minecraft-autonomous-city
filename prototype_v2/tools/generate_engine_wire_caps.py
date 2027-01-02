from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts'
rows=json.loads((R/'docs/engine_wire_caps_measured_v1440.json').read_text(encoding='utf8'));assert len(rows)==17
edits=[];guards={};old=[];sources=[];enclosed=[]
for row in rows:
 x,y,z=row['p'];B={tuple(v[:3]):v[3] for v in row['blocks']}
 raw=(S/(row['id']+'.js')).read_text(encoding='utf8');plan=json.JSONDecoder().raw_decode(raw[raw.index('{'):])[0]
 q=(x,y+1,z);kind=row['expected'];above=B[(0,1,0)];origin=B[(0,0,0)]
 if kind=='dynamic source' and above=='minecraft:redstone_wire':
  # Source already completely surrounded by floor, four walls, and wire above.
  assert origin=='minecraft:stone_bricks' and all(B[off] in ('minecraft:stone_bricks','lanternmap:stone') for off in [(-1,0,0),(1,0,0),(0,0,-1),(0,0,1),(0,-1,0)])
  for dx,dy,dz in [(-1,0,0),(1,0,0),(0,0,-1),(0,0,1),(0,-1,0),(0,1,0)]:guards[(x+dx,y+dy,z+dz)]=B[(dx,dy,dz)]
  guards[(x,y,z)]=origin;sources.append([x,y,z]);enclosed.append([x,y,z]);continue
 assert above=='minecraft:air'
 prior=next((v for v in plan.get('edits',[])+plan.get('guards',[]) if tuple(v[:3])==q),None)
 if prior:
  assert prior[3]=='minecraft:air' or len(prior)>=5 and prior[4]=='minecraft:air',prior
  old.append({'oldPlan':row['id'],'row':prior})
 if kind=='minecraft:redstone_wire':
  assert origin=='minecraft:redstone_wire'
  guards[(x,y,z)]=origin;guards[(x,y-1,z)]=B[(0,-1,0)];edits.append([*q,'minecraft:air','lanternmap:wire_case'])
 else:
  assert origin in ('minecraft:redstone_block','lanternmap:stone','minecraft:stone_bricks')
  guards[(x,y,z)]=origin
  if kind=='dynamic source':sources.append([x,y,z])
  edits.append([*q,'minecraft:air','lanternmap:source_case'])
assert len(edits)==15 and len(sources)==8 and len(enclosed)==2 and len({tuple(v[:3]) for v in edits})==15
plan={'id':'ground-engine-hollow-caps-v1','edits':sorted(edits),'guards':[[*q,v] for q,v in sorted(guards.items())],'dynamicSources':sources,'enclosedSources':enclosed,'verifiedOldAir':old}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'engine_wire_caps_plan.js').write_text('export const ENGINE_WIRE_CAPS='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('engine caps',len(edits),len(guards),len(old),len(sources),len(enclosed))
