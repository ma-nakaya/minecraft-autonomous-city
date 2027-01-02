from pathlib import Path
import json, hashlib, math
r=Path.cwd()
p=json.loads((r/'behavior_pack/scripts/ground_kayeri_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0])
h={(x,z):y for x,z,y in p['height']}
v={}
for x,y,z,X,Y,Z,t in p['volumes']:
 for a in range(x,X+1):
  for b in range(z,Z+1):
   for c in range(y,Y+1):v[a,c,b]=t
wet={(x,z) for x,z in p['wet'] if v.get((x,-57,z))=='minecraft:water' and (x,-56,z) not in v}
def comp(cells):
 found=set(); todo=[]
 for q in sorted(cells):
  if q in found:continue
  l=[q];found.add(q)
  for a,b in l:
   for t in [(a+1,b),(a-1,b),(a,b+1),(a,b-1)]:
    if t in cells and t not in found:found.add(t);l.append(t)
  todo.append(l)
 return sorted(todo,key=len,reverse=True)[0]
water=comp(wet);print('water',len(water),min(water),max(water))
areas={'pond':{'kind':'fish','cells':[[x,-57,z] for x,z in sorted(water)]}};slots=[]
def spaced(cells,n):
 out=[]
 for q in sorted(cells,key=lambda q:(q[0]*147+q[1]*53)%293):
  if all(math.hypot(q[0]-a,q[1]-b)>3 for a,b in out):out.append(q)
  if len(out)==n:return out
 assert False,(len(cells),out)
for i,(x,z) in enumerate(spaced(water,4)):slots.append({'id':'pond'+str(i+1),'kind':'fish','habitat':'pond','spawn':[x,-57,z]})
used=set(water)
for i,(cx,cz) in enumerate([(670,137),(723,88),(741,145)]):
 candidates={}
 for x in range(cx-6,cx+7):
  for z in range(cz-6,cz+7):
   y=h.get((x,z))
   if y is None or (x,z) in used or (x,z) in p['wet'] or (x,y+1,z) in v or (x,y+2,z) in v:continue
   if v.get((x,y,z)) not in ['lanternmap:ground','lanternmap:moss','lanternmap:stone']:continue
   candidates.setdefault(y,set()).add((x,z))
 y,patch=max(((y,comp(c)) for y,c in candidates.items() if c),key=lambda x:len(x[1]));assert len(patch)>=9,(cx,cz,patch)
 name='glade'+str(i+1);used.update(patch);areas[name]={'kind':'hare','cells':[[x,y+1,z] for x,z in sorted(patch)]}
 x,z=sorted(patch,key=lambda q:(q[0]-cx)**2+(q[1]-cz)**2)[0];slots.append({'id':'hare'+str(i+1),'kind':'hare','habitat':name,'spawn':[x,y+1,z]});print(name,len(patch),[x,y+1,z])
data={'id':p['id'],'areas':areas,'slots':slots};raw=json.dumps(data,separators=(',',':'))
(r/'behavior_pack/scripts/kayeri_life_plan.js').write_text('export const KAYERI_LIFE_PLAN='+raw+';\nexport const KAYERI_LIFE_SHA='+json.dumps(hashlib.sha256(raw.encode()).hexdigest())+';\n',encoding='utf8')
