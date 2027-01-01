from pathlib import Path
import json,hashlib
r=Path(__file__).resolve().parents[1];raw=json.loads((r/'docs/spring_life_survey_v1020.json').read_text(encoding='utf8'))
areas={};allcells=set()
for name,a in raw['areas'].items():
 cells={}
 for x,y,z,block,floor,head in a['rows']:
  assert head=='minecraft:air' and (x,z) not in allcells and 512<=x<=655 and 16<=z<=159
  assert block in ['minecraft:water','minecraft:flowing_water'] if a['kind']=='fish' else block=='minecraft:air' and floor in ['lanternmap:ground','lanternmap:moss','lanternmap:path','lanternmap:stone']
  cells[x,z]=y;allcells.add((x,z))
 # Every retained habitat cell reachable by at most one-block step.
 start=next(iter(cells));seen={start};todo=[start]
 while todo:
  x,z=todo.pop()
  for q in [(x+1,z),(x-1,z),(x,z+1),(x,z-1)]:
   if q in cells and q not in seen and abs(cells[q]-cells[x,z])<=1:seen.add(q);todo.append(q)
 assert len(seen)==len(cells)
 areas[name]={'kind':a['kind'],'cells':[[x,y,z] for (x,z),y in sorted(cells.items())]}
slots=raw['slots'];assert len(slots)==12 and len({s['id'] for s in slots})==12
for s in slots:
 a=areas[s['habitat']];assert a['kind']==s['kind'] and s['spawn'] in a['cells']
p={'id':'springwood_06','areas':areas,'slots':slots};text=json.dumps(p,separators=(',',':'));sha=hashlib.sha256(text.encode()).hexdigest()
(r/'behavior_pack/scripts/spring_life_plan.js').write_text('export const SPRING_LIFE_PLAN='+text+';\nexport const SPRING_LIFE_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('SPRING_LIFE',len(allcells),'surveyed cells',len(areas),'habitats',len(slots),'slots',sha)
