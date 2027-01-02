from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[1];survey=json.loads((root/'docs/signal_jetty_survey.json').read_text(encoding='utf8'));d={(x,y,z):t for x,y,z,t in survey};assert len(d)==len(survey)==960
rows=[]
def edit(x,y,z,after):
 old=d[(x,y,z)];assert old in ('minecraft:water','minecraft:flowing_water','minecraft:air');rows.append([x,y,z,old,'lanternmap:'+after])
for x in range(37,42):edit(x,-24,-165,'beam')
for x in (37,38,41):edit(x,-24,-164,'beam')
for y in range(-28,-24):edit(38,y,-165,'stone' if y<=-27 else 'beam')
edit(41,-25,-165,'beam');edit(41,-23,-164,'beam')
keys={tuple(a[:3]) for a in rows};assert len(keys)==len(rows)==14
guardset={(38,-29,-165),(41,-26,-165),(36,-23,-165),(42,-25,-165)}
for x in range(36,43):
 for y in (-23,-22):guardset.add((x,y,-165))
for x in (39,40):
 for y in (-25,-24):guardset.add((x,y,-164))
assert not guardset&keys
guards=[[*k,d[k]] for k in sorted(guardset)];assert len(guards)==21
p={'id':'signal_jetty_v1','edits':rows,'guards':guards,'surveyCells':len(survey),'route':[[42,-24,-165],[41,-23,-165],[40,-23,-165],[39,-23,-165],[38,-23,-165],[37,-23,-165],[36,-22,-165]]}
p['digest']=hashlib.sha256(json.dumps(p,separators=(',',':')).encode()).hexdigest()
assert (root/'behavior_pack/scripts/signal_jetty_plan.js').read_text(encoding='utf8')=='export const SIGNAL_JETTY='+json.dumps(p,separators=(',',':'))+';\n'
print('jetty plan verified',len(rows),len(guards),p['digest'])
