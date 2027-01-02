# Existing meadow habitat and irregular berry groups derived from authored cells; runtime verifies real support and air.
from pathlib import Path
import json,hashlib,math
r=Path(__file__).resolve().parents[1]
p=json.loads((r/'behavior_pack/scripts/ground_tile_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0]);h={(x,z):y for x,z,y in p['height']};v={}
for x,y,z,X,Y,Z,t in p['volumes']:
 for a in range(x,X+1):
  for b in range(z,Z+1):
   for c in range(y,Y+1):v[a,c,b]=t
def components(cells):
 found=set();parts=[]
 for q in sorted(cells):
  if q in found:continue
  l=[q];found.add(q)
  for a,b in l:
   for t in [(a+1,b),(a-1,b),(a,b+1),(a,b-1)]:
    if t in cells and t not in found:found.add(t);l.append(t)
  parts.append(l)
 return sorted(parts,key=lambda x:(-len(x),x[0]))[0]
water=components({(x,z) for x,z in p['pond'] if v.get((x,-55,z))=='minecraft:water' and (x,-54,z) not in v});assert len(water)>=100
areas={'pond':{'kind':'fish','cells':[[x,-55,z] for x,z in sorted(water)]}};slots=[];fish=[]
for x,z in sorted(water,key=lambda q:(q[0]*147+q[1]*53)%293):
 if all(math.hypot(x-a,z-b)>4 for a,b in fish) and all((x+dx,z+dz) in water for dx in [-1,0,1] for dz in [-1,0,1]):fish.append((x,z))
 if len(fish)==3:break
assert len(fish)==3
for i,(x,z) in enumerate(fish):slots.append({'id':'fish'+str(i+1),'kind':'fish','habitat':'pond','spawn':[x,-55,z]})
for i,(cx,cz) in enumerate([(245,-210),(286,-136),(220,-134)]):
 candidates={}
 for x in range(cx-7,cx+8):
  for z in range(cz-7,cz+8):
   y=h.get((x,z))
   if y is None or (x,z) in p['pond'] or any((x,y+d,z) in v for d in [1,2]):continue
   if v.get((x,y,z)) not in ['lanternmap:ground','lanternmap:moss']:continue
   candidates.setdefault(y,set()).add((x,z))
 y,patch=max(((y,components(c)) for y,c in candidates.items() if c),key=lambda q:len(q[1]));assert len(patch)>=12
 # Spawn away from the edge of the same-level habitat.
 interior=[q for q in patch if all((q[0]+dx,q[1]+dz) in patch for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)])];assert interior
 name='glade'+str(i+1);areas[name]={'kind':'hare','cells':[[x,y+1,z] for x,z in sorted(patch)]}
 x,z=min(interior,key=lambda q:(q[0]-cx)**2+(q[1]-cz)**2);slots.append({'id':'hare'+str(i+1),'kind':'hare','habitat':name,'spawn':[x,y+1,z]})
berries=[]
for i,(x,z) in enumerate([(252,-191),(250,-192),(253,-193),(274,-170),(276,-171),(273,-168)]):
 y=h[x,z];floor=v.get((x,y,z));assert floor in ['lanternmap:ground','lanternmap:moss'] and all((x,y+d,z) not in v for d in [1,2,3])
 assert (x,z) not in p['pond'] and all([x,y+1,z] not in a['cells'] for a in areas.values())
 berries.append({'id':'meadow_berry_'+str(i+1),'pos':{'x':x,'y':y+1,'z':z},'support':floor,'block':'lanternmap:orchard_berry_ripe','depleted':'lanternmap:orchard_berry_bare','item':'lanternmap:orchard_berry','label':'\u68ee\u30d9\u30ea\u30fc'})
data={'id':p['id'],'areas':areas,'slots':slots,'berries':berries};raw=json.dumps(data,separators=(',',':'),ensure_ascii=False)
(r/'behavior_pack/scripts/meadow_life_plan.js').write_text('export const MEADOW_LIFE_PLAN='+raw+';\nexport const MEADOW_LIFE_SHA='+json.dumps(hashlib.sha256(raw.encode()).hexdigest())+';\n',encoding='utf8')
print('MEADOW LIFE',len(water),[(k,len(v['cells'])) for k,v in areas.items()],slots,berries)
