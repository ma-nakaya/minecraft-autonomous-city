# -*- coding: utf-8 -*-
"""Only measured loaded, passable habitat cells; connected range masks and bounded local slots."""
from pathlib import Path
import json,collections,math
R=Path(__file__).resolve().parents[1]
e=json.loads((R/'docs/reed_life_survey.json').read_text(encoding='utf8'))
by=collections.defaultdict(list)
for v in e:by[v['t']['id']].append(v)
areas={};slots=[];used=set()
for k,rows in sorted(by.items(),key=lambda v:(v[0].startswith('territorial'),v[0])):
 a=next(v for v in rows if v['t']['anchor']);assert a['clear']
 kind=a['t']['kind'];x,y,z=a['t']['q']
 anchor=x,z
 allowed={(v['t']['q'][0],v['t']['q'][2]):v['t']['q'][1] for v in rows if v['clear'] and (v['t']['q'][0],v['t']['q'][2]) not in used}
 assert anchor in allowed
 queue=collections.deque([anchor]);seen={anchor}
 while queue:
  u=queue.popleft()
  for q in [(u[0]+1,u[1]),(u[0]-1,u[1]),(u[0],u[1]+1),(u[0],u[1]-1)]:
   if q in seen or q not in allowed or abs(allowed[q]-allowed[u])>1:continue
   seen.add(q);queue.append(q)
 assert len(seen)>=12
 used.update(seen)
 areas[k]={'kind':kind,'anchor':[x,y,z],'cells':[[a,allowed[a,b],b] for a,b in sorted(seen)]}
 selected=[anchor]
 for q in sorted(seen,key=lambda v:(math.hypot(v[0]-x,v[1]-z),v)):
  if q in selected or any(math.hypot(q[0]-a,q[1]-b)<2.4 for a,b in selected):continue
  selected.append(q)
  if len(selected)==(3 if kind=='shallow_fish' else 2):break
 if kind=='territorial':selected=[anchor]
 for n,(a,b) in enumerate(selected):slots.append({'id':k+'_'+str(n),'kind':kind,'habitat':k,'spawn':[a,allowed[a,b],b]})
data={'surveyed':len(e),'clear':sum(v['clear'] for v in e),'areas':areas,'slots':slots}
(R/'behavior_pack/scripts/reed_life_plan.js').write_text('export const REED_LIFE_PLAN='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
print('REEF LIFE',collections.Counter(v['kind'] for v in slots),'habitat cells',sum(len(v['cells']) for v in areas.values()))
