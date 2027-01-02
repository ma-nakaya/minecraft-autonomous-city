from pathlib import Path
import json,hashlib,random,math,collections
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts';N='lanternmap:';AIR='minecraft:air'
raw=json.loads((R/'docs/valley_measured_v1280.json').read_text(encoding='utf8'));assert raw['n']==195657 and not raw['unloaded']
B={(x,y,z):t for x,z,c in raw['rows'] for y,t in enumerate(c,48)}
# The surveyed neighborhood contains existing bridge supports, roads, basin water, annex, tower and residents.
# Only add air-space vegetation and rock (no excavating authored blocks); avoid registered route footprints.
layout=json.loads((S/'layout.js').read_text(encoding='utf8').split('=',1)[1].rsplit(';',1)[0]) if False else None
t=(S/'layout.js').read_text(encoding='utf8');layout=json.loads(t[t.index('{'):t.rindex('}')+1])
routes=set()
for a,b in layout['edges']:
 p,q=layout['waypoints'][a],layout['waypoints'][b];n=max(1,math.ceil(math.dist((p['x'],p['y'],p['z']),(q['x'],q['y'],q['z']))*8))
 for i in range(n+1):
  k=i/n;x=p['x']+(q['x']-p['x'])*k;y=p['y']+(q['y']-p['y'])*k;z=p['z']+(q['z']-p['z'])*k
  for dx in [-.55,0,.55]:
   for dz in [-.55,0,.55]:
    for yy in [math.floor(y-.1),math.floor(y+.9),math.floor(y+1.9)]:routes.add((math.floor(x+dx),yy,math.floor(z+dz)))
entities=raw['entities'];ed={};guards=set();features=[]
def empty(q):
 x,y,z=q
 return B.get(q)==AIR and q not in routes and q not in ed and not any(math.hypot(e['loc']['x']-(x+.5),e['loc']['z']-(z+.5))<1.25 and abs(e['loc']['y']-y)<2 for e in entities)
def footprint(q,y,minR=1):
 return all(B.get((x,y,z)) in (N+'ground',N+'moss') for x,z in q)
def place(kind,coords,yfloor):
 if not coords or not all(empty(q) for q in coords):return False
 bottom={(x,z) for x,y,z in coords if y==yfloor+1}
 if not footprint(bottom,yfloor):return False
 ed.update(coords);guards.update((x,yfloor,z) for x,z in bottom);features.append({'kind':kind,'cells':len(coords),'base':sorted([list(x) for x in bottom])});return True
# Asymmetric canopy: narrow trunk, offset foliage, missing corners, irregular height.
def tree(x,z,y,h,seed):
 rng=random.Random(seed);c={(x,y+i,z):N+'beam' for i in range(1,h+1)};dx,dz=rng.choice([(0,0),(1,0),(-1,0),(0,1),(0,-1)])
 for yy,rad in [(y+h-1,1),(y+h,2),(y+h+1,1)]:
  for a in range(-rad,rad+1):
   for b in range(-rad,rad+1):
    if abs(a)+abs(b)>rad+1 or (abs(a)==rad and abs(b)==rad and rng.random()<.8):continue
    q=(x+a+dx,yy,z+b+dz);c.setdefault(q,N+'foliage')
 return place('tree',c,y)
def rock(x,z,y,shape):
 c={}
 for a,b,h in shape:
  for i in range(1,h+1):c[(x+a,y+i,z+b)]=N+'moss' if i==h and (a+b)%3==0 else N+'stone'
 return place('rock',c,y)
# Valley floor: low rocky outcrops leave curved walk lanes around old pillars.
for x,z,shape in [(33,12,[(0,0,2),(1,0,1),(0,1,1)]),(37,15,[(0,0,1),(1,0,2),(1,1,2),(2,1,1)]),(48,11,[(0,0,1),(-1,0,2),(-1,1,1)]),(47,20,[(0,0,2),(1,0,2),(1,1,1),(0,2,1)]),(34,27,[(0,0,1),(0,1,2),(1,1,1)])]:rock(x,z,50,shape)
for x,z,h,seed in [(32,16,3,9),(37,22,3,17),(50,15,4,23),(46,30,3,11),(33,31,4,31)]:tree(x,z,50,h,seed)
# East upper grove: existing path and spawn kept open; a natural irregular edge with tall and small trees.
for x,z,h,seed in [(60,-14,5,4),(62,-9,4,8),(61,4,5,10),(59,14,4,13),(62,20,4,16),(82,22,5,20),(84,26,3,22),(94,-7,3,42),(67,-24,4,53),(79,-24,3,61)]:tree(x,z,70,h,seed)
for x,z,shape in [(60,-5,[(0,0,1),(1,0,2),(1,-1,1)]),(62,10,[(0,0,2),(1,0,2),(1,1,1)]),(83,23,[(0,0,2),(1,0,3),(2,0,1),(1,1,1)]),(93,23,[(0,0,1),(1,0,2),(0,1,1)])]:rock(x,z,70,shape)
# Check navigable walk graph around the resulting plants; preserve major traverse routes and no forced crossing.
def walk(x,z,y):
 return B.get((x,y,z)) in (N+'ground',N+'path',N+'moss',N+'stone') and all(ed.get((x,y+i,z),B.get((x,y+i,z)))==AIR for i in (1,2))
def reach(zone,start,y):
 if not walk(*start,y):return set()
 found={start};todo=[start]
 for x,z in todo:
  for a,b in [(1,0),(-1,0),(0,1),(0,-1)]:
   q=x+a,z+b
   if q in zone and q not in found and walk(*q,y):found.add(q);todo.append(q)
 return found
v=reach({(x,z) for x in range(30,53) for z in range(6,24)},(36,7),50)
g=reach({(x,z) for x in range(58,97) for z in range(-25,31)},(60,-24),70)
assert len(v)>250 and len(g)>200,(len(v),len(g))
# Exact readback guards include paths around the features only, not whole unrelated world.
for x,z in [(36,7),(40,12),(45,20),(50,21),(90,-25),(88,-26),(94,-25),(99,-26)]:
 y=50 if z>=6 else 70
 for i in [0,1,2]:
  q=(x,y+i,z)
  if q not in ed and q in B:guards.add(q)
assert not (guards&ed.keys());assert len(features)>=12
plan={'id':'sky-valley-grove','edits':[[*q,B[q],ed[q]] for q in sorted(ed)],'guards':[[*q,B[q]] for q in sorted(guards)],'features':features,'proof':{'survey':raw['n'],'valleyWalk':len(v),'groveWalk':len(g)}}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'valley_grove_plan.js').write_text('export const VALLEY_GROVE='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('features',len(features),'edits',len(ed),'guards',len(guards),'walk',len(v),len(g),plan['digest'])
