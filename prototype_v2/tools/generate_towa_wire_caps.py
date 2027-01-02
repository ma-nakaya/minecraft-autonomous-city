from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts'
rows=json.loads((R/'docs/towa_wire_caps_measured_v1410.json').read_text(encoding='utf8'))
assert len(rows)==4
edits=[];guards={};overrides=[]
for row in rows:
 x,y,z=row['p'];B={tuple(v[:3]):v[3] for v in row['blocks']}
 assert B[(0,0,0)]=='minecraft:redstone_wire' and B[(0,1,0)]=='minecraft:air'
 source=S/(row['id']+'.js');s=source.read_text(encoding='utf8');plan=json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
 q=(x,y+1,z);prior=next((v for v in plan.get('edits',[])+plan.get('guards',[]) if tuple(v[:3])==q),None)
 if prior:
  # Old air was an intentional installer scope; cap revision is applied only
  # after that physical site completed and keeps the old install ledger.
  assert prior[3]=='minecraft:air' or len(prior)>=5 and prior[4]=='minecraft:air',prior
  overrides.append({'oldPlan':row['id'],'row':prior})
 edits.append([*q,'minecraft:air','lanternmap:wire_case'])
 guards[(x,y,z)]='minecraft:redstone_wire'
 guards[(x,y-1,z)]=B[(0,-1,0)]
plan={'id':'towa-wire-caps-v1','edits':sorted(edits),'guards':[[*q,v] for q,v in sorted(guards.items())],'verifiedOldAir':overrides}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'towa_wire_caps_plan.js').write_text('export const TOWA_WIRE_CAPS='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('Towa circuit caps',len(edits),len(guards),len(overrides))
