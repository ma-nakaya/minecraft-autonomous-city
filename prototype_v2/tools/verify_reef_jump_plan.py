from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parents[1];survey=json.loads((root/'docs/reef_jump_survey.json').read_text(encoding='utf8'));d={(x,y,z):t for x,y,z,t in survey};assert len(d)==len(survey)==540
edits=[]
def col(x,z,lo,hi,top=False):
 for y in range(lo,hi+1):
  old=d[(x,y,z)];assert old in ('minecraft:water','minecraft:flowing_water','minecraft:air')
  edits.append([x,y,z,old,'lanternmap:moss' if top and y==hi else 'lanternmap:stone'])
for c in [(20,-81,47,48,True),(20,-80,47,47),(20,-82,47,47),(18,-81,44,48,True),(18,-80,44,47),(18,-82,44,46),(19,-80,45,46),(19,-82,45,46),(18,-79,44,45)]:col(*c)
g=set()
for x,z,lo in [(20,-81,47),(20,-80,47),(20,-82,47),(18,-81,44),(18,-80,44),(18,-82,44),(19,-80,45),(19,-82,45),(18,-79,44)]:g.add((x,lo-1,z))
for x in range(15,23):
 for y in (49,50):g.add((x,y,-81))
for x in (17,19):
 for y in (47,48):g.add((x,y,-81))
for x in (15,16,21,22):
 for y in (47,48):g.add((x,y,-81))
guards=[[*q,d[q]] for q in sorted(g)]
col(19,-81,45,46);guards.append([19,44,-81,d[(19,44,-81)]])
for x,y,z,after in [(21,48,-81,'lanternmap:stone'),(17,47,-81,'lanternmap:stone'),(17,48,-81,'lanternmap:moss'),(19,47,-80,'lanternmap:stone')]:
 old=d[(x,y,z)];assert old in ('minecraft:air','minecraft:water','minecraft:flowing_water');edits.append([x,y,z,old,after])
changed={tuple(x[:3]) for x in edits};assert len(changed)==len(edits)==28
guards=[g for g in guards if tuple(g[:3]) not in changed];guardset={tuple(g[:3]) for g in guards}
for q in [(17,46,-81),(19,48,-80),(19,49,-80),(19,50,-80)]:
 if q not in guardset and q not in changed:guards.append([*q,d[q]])
assert len(guards)==39
plan={'id':'reef_jump_v1','edits':edits,'guards':guards,'surveyCells':len(survey),'landing':[[22,49,-81],[20,49,-81],[18,49,-81],[17,49,-81],[16,48,-81],[15,49,-81]]}
plan['digest']=hashlib.sha256(json.dumps(plan,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
out=root/'behavior_pack/scripts/reef_jump_plan.js';render='export const REEF_JUMP='+json.dumps(plan,separators=(',',':'))+';\n'
assert out.read_text(encoding='utf8')==render,'measured plan differs'
print('reef jump verified',len(edits),len(guards),plan['digest'])
