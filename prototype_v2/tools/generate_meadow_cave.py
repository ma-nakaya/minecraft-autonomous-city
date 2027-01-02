from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1]
N='lanternmap:';AIR='minecraft:air'
d=json.loads((R/'docs/meadow_wayfarer_survey_v1260.json').read_text(encoding='utf8'))
old={(x,i-60,z):t for x,z,col in d['rows'] for i,t in enumerate(col)}
assert len(old)==8568 and not d['unloaded'] and not d['entities']
h={(x,z):max(y for y in range(-60,-43) if old[x,y,z]!=AIR) for x,z,_ in d['rows']}
ed={};guards=set();walk=[]
def edit(q,t):
 assert q in old
 if old[q]!=t:
  assert old[q] in (N+'ground',N+'stone',N+'moss',AIR), (q,old[q],t)
  if q in ed:assert ed[q]==t,(q,ed[q],t)
  ed[q]=t
def floor(x,z,y,material=N+'stone'):
 q=(x,y,z);assert old[q] in (N+'ground',N+'stone',N+'moss',N+'path')
 if old[q]!=N+'path':edit(q,material)
 for yy in (y+1,y+2):edit((x,yy,z),AIR)
 walk.append([x,y+1,z]);guards.add(q)
 for yy in (y-1,y+1,y+2):guards.add((x,yy,z))
# Half-eroded footpath climbing gently from actual road at (225,-187).
approach=[(225,-187),(226,-187),(227,-187),(227,-186),(228,-186),(229,-186),(229,-185),(230,-185),(231,-185),(231,-184),(232,-184),(233,-184),(233,-183)]
for i,(x,z) in enumerate(approach):
 y=h[x,z]
 floor(x,z,y,N+'moss' if i%3==0 else N+'ground')
# Irregular mouth with a continuous 2-cell wide passage and interior, natural existing rock overhead.
for x in range(234,242):
 for z in (-183,-182):floor(x,z,-54)
for x in range(241,246):
 for z in range(-184,-179):floor(x,z,-54)
# Chamber roof follows the real hill; only add a small irregular overhang where existing roof is absent.
for x in range(234,246):
 for z in range(-184,-179):
  if [x,-53,z] not in walk:continue
  roof=(x,-51,z)
  if old[roof]==AIR and x>=235:edit(roof,N+'stone')
  guards.add(roof)
# Second exit ascends rather than teleporting through upper ground.
exitpath=[(243,-180,-54),(243,-179,-54),(243,-178,-53),(243,-177,-52),(243,-176,-51),(243,-175,-51)]
for x,z,y in exitpath:
 floor(x,z,y)
 # Three blocks of headroom on the rising outdoor exit permit natural jumping.
 if (x,y+3,z) in ed:ed.pop((x,y+3,z));edit((x,y+3,z),AIR)
 else:edit((x,y+3,z),AIR)
 guards.add((x,y+3,z))
# Roof edge and two jagged stone ribs conceal the opening without blocking the walk.
for x,z,levels in [(235,-184,[-53,-52,-51]),(236,-184,[-53,-52,-51,-50]),(237,-181,[-52,-51,-50]),(235,-181,[-53,-52,-51]),(238,-184,[-51,-50]),(240,-185,[-51,-50,-49])]:
 for y in levels:
  if [x,y,z] not in walk and (x,y,z) not in ed and old[x,y,z]==AIR:edit((x,y,z),N+'stone')
# Low bushes and naturally clustered growth along the flank, not a uniform lawn.
for x,z in [(232,-188),(233,-188),(233,-189),(234,-189),(239,-188),(240,-188),(241,-189),(229,-181),(230,-181),(230,-180),(231,-180)]:
 y=h[x,z]
 if old[x,y+1,z]==AIR and (x,y+1,z) not in ed:edit((x,y+1,z),N+'foliage')
# Physical storage in the dry alcove, with a nearby wall lantern for the dark route.
cache=(245,-53,-183);lamp=(245,-52,-184)
assert ed.get(cache,AIR)==AIR and old[cache] in (AIR,N+'stone',N+'ground')
ed[cache]=N+'cache'
assert old[lamp] in (AIR,N+'stone',N+'ground')
ed[lamp]=N+'lamp'
walk=[list(q) for q in dict.fromkeys(map(tuple,walk)) if (q[0],q[2]) not in ((cache[0],cache[2]),(lamp[0],lamp[2]))]
for x,y,z in walk:
 for xx,yy,zz in [(x,y,z),(x,y+1,z),(x,y-1,z)]:guards.add((xx,yy,zz))
# Existing road's exact original blocks and open headroom are preserved.
for x,z in [(225,-188),(225,-187),(225,-186),(226,-188)]:
 y=h[x,z]
 for yy in (y,y+1,y+2):guards.add((x,yy,z))
guards={q for q in guards if q in old and q not in ed}
def final(q):return ed.get(q,old[q])
for x,y,z in walk:
 assert final((x,y,z))==AIR and final((x,y+1,z))==AIR and final((x,y-1,z)) in (N+'stone',N+'ground',N+'moss',N+'path'),(x,y,z)
p={'id':'meadow-wayfarer-cave','edits':[[*q,old[q],v] for q,v in sorted(ed.items())],'guards':[[*q,old[q]] for q in sorted(guards)],'cache':list(cache),'walk':walk,'entrance':[[*approach[-1][:1],h[approach[-1]]+1,approach[-1][1]],[234,-53,-183]],'exit':[[x,y+1,z] for x,z,y in exitpath]}
p['digest']=hashlib.sha256(json.dumps(p,separators=(',',':'),sort_keys=True).encode()).hexdigest()
(R/'behavior_pack/scripts/meadow_cave_plan.js').write_text('export const MEADOW_CAVE='+json.dumps(p,separators=(',',':'))+';\nexport const MEADOW_CAVE_KEY="lanternmap:meadow.cave.v1";\n',encoding='utf8')
print(len(p['edits']),len(p['guards']),len(p['walk']),p['digest'])
