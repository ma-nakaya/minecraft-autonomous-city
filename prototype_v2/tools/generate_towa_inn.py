from pathlib import Path
import json, math, hashlib, sys, collections
BASE=Path(__file__).resolve().parents[1]
OUT=BASE/'behavior_pack/scripts'
SRC=OUT
SURVEY=BASE/'docs/towa_measured_v1270.json'
AIR='minecraft:air'; NS='lanternmap:'
data=json.loads(SURVEY.read_text(encoding='utf8'))
assert data['n']==70760 and data['unloaded']==0
blocks={(x,y,z):t for x,z,col in data['rows'] for y,t in enumerate(col,64)}
def jsobj(name):
 s=(SRC/name).read_text(encoding='utf8');return json.loads(s[s.index('{'):s.rindex('}')+1])
def jsa(name):
 s=(SRC/name).read_text(encoding='utf8');return json.JSONDecoder().raw_decode(s[s.index('['):])[0]
def xyz(p):return tuple(p[k] for k in ('x','y','z'))
def add_protection(n,p,source):
 for e in p:
  q=xyz(e.get('p',e))
  n[q].add(source)
protected=collections.defaultdict(set)
for fn in ('home_interior_plan.js','interior_plan.js'):
 p=jsobj(fn)
 add_protection(protected,p['edits']+p['guards'],fn)
for fn in ('town_route_plan.js','inn_workshop_plan.js','market_facility_plan.js','merchant_build_plan.js'):
 try:add_protection(protected,jsa(fn),fn)
 except Exception as e:
  # This last plan can use a different format. Its site is further north, report explicitly.
  if fn!='merchant_build_plan.js':raise
  print('not parsed:',fn,str(e))
layout=jsobj('layout.js')
nagi=next(r for r in layout['residents'] if r['id']=='nagi')
desired={}
def put(x,y,z,t):
 p=(x,y,z)
 assert p not in desired,p
 assert blocks[p]==AIR,(p,blocks[p])
 assert p not in protected,(p,protected[p])
 desired[p]=NS+t
# Private bedroom/records alcove: short east partition and western privacy wing.
# Existing bed, cupboard, books, home/bed routes and all original fixtures remain.
for z in (-13,-12,-11):
 for y in range(71,76):
  put(-14,y,z,'beam' if z in (-13,-11) or y in (71,75) else 'plaster')
for x in (-18,-17):
 for y in range(71,74):
  put(x,y,-8,'beam' if x==-17 or y==71 else 'plaster')
# Visible open arch marks entrance to private sleeping quarter but leaves traversable 2-high passage.
for x in range(-18,-13):
 put(x,74,-8,'beam')
# Eastern back room: divide public/work desk from north archive with two supporting uprights
# and open crossbeam, protecting existing map desk and walking cell.
for z in (-14,-13,-12,-11):
 if z in (-14,-11):
  for y in range(71,75):put(-11,y,z,'beam')
 put(-11,75,z,'beam')
# Existing facade and porch are protected by inn_workshop.v1. No facade mutation.\n# Compare exact route footprint with all known resident waypoint edges at y71/72.
points=layout['waypoints'];sections=[]
for a,b in layout['edges']:
 p,q=points[a],points[b]
 if p['y']!=71 or q['y']!=71:continue
 n=max(1,math.ceil(math.hypot(q['x']-p['x'],q['z']-p['z'])*8))
 footprint=set()
 for i in range(n+1):
  x=p['x']+(q['x']-p['x'])*i/n;z=p['z']+(q['z']-p['z'])*i/n
  for dx in (-.35,0,.35):
   for dz in (-.35,0,.35):
    footprint.add((math.floor(x+dx),math.floor(z+dz)))
 if not any(-20<=x<=-5 and -16<=z<=1 for x,z in footprint):continue
 for x,z in footprint:
  for y in (71,72):
   assert (x,y,z) not in desired,(a,b,(x,y,z))
 sections.append((a,b))
# Conservative walk graph: no stepping onto furniture; air at feet and head, solid floor.
zone={(x,z) for x in range(-19,-5) for z in range(-16,2)}
def at(p,after):return desired.get(p,blocks[p]) if after else blocks[p]
def walkable(x,z,after):
 return at((x,70,z),after) not in (AIR,'minecraft:water','minecraft:flowing_water') and all(at((x,y,z),after)==AIR for y in (71,72))
def bfs(start,after,forbidden=set()):
 assert walkable(*start,after) and start not in forbidden
 seen={start};queue=[start];parent={}
 for x,z in queue:
  for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
   p=(x+dx,z+dz)
   if p in zone and p not in seen and p not in forbidden and walkable(*p,after):
    seen.add(p);queue.append(p);parent[p]=(x,z)
 return seen,parent
gate=(-12,-3); before,_=bfs(gate,False);after,parents=bfs(gate,True)
assert after <= before
# Preserve all original furniture and accessible interaction cells; at least one approach remains.
home=jsobj('home_interior_plan.js')
room=next(x for x in home['rooms'] if x['id']=='inn')
goals={k:(math.floor(nagi[k]['x']),math.floor(nagi[k]['z'])) for k in ('home','spawn','work','meeting')}
goals.update({'public_hall':(-12,-8),'bed_side':(-16,-12),'bed_exit':(-16,-11),'porch_return':(-12,0),'entry_left':(-13,-4),'entry_right':(-11,-4)})
for k,q in goals.items():assert q in after,(k,q)
approaches={}
for f in room['objects']:
 x,y,z=xyz(f['p']);adj={(x+dx,z+dz) for dx,dz in ((1,0),(-1,0),(0,1),(0,-1))}
 a=sorted(adj & after)
 assert a,(f,a)
 approaches[f['name']+f'@{x},{z}']=a
# If one parent occupies central entrance tile, alternative side entry remains possible.
for q in ((-12,-4),(-11,-4),(-13,-4)):
 seen,_=bfs(gate,True,{q})
 assert goals['public_hall'] in seen,(q,'entry blocked')
# Every original furniture/bed within plan remains; exact floor and headroom along all after-walks,
# all supports and original fixtures are checked. Do not include altered cells as guards.
guard=set()
for x,z in after:
 for y in (70,71,72):guard.add((x,y,z))
for x,y,z in desired:
 if y==71:guard.add((x,70,z))
# protect every existing air/solid at original object/bed, plus sign and doorway; keep scope stable.
for f in room['objects']:
 x,y,z=xyz(f['p'])
 for yy in (70,71,72):guard.add((x,yy,z))
for k in ('bedBlock','bedFootBlock'):
 x,y,z=xyz(nagi[k])
 for yy in (70,71,72):guard.add((x,yy,z))
for x in (-18,-7):
 guard.add((x,71,-3))
for y in (73,74):guard.add((-12,y,-3))
guard-=desired.keys()
edits=[[*p,blocks[p],desired[p]] for p in sorted(desired,key=lambda p:(p[1],p[2],p[0]))]
guards=[[*p,blocks[p]] for p in sorted(guard)]
plan={'id':'towa-inn-rooms','edits':edits,'guards':guards,'walk':[[x,71,z] for x,z in sorted(after)],'zones':{'resident_private':[-18,-15,-15,-9],'public_dining':[-18,-14,-7,-5],'archive_desk':[-10,-7,-14,-8],'porch':[-17,-8,-3,-2]},'proof':{'surveyCells':data['n'],'oldReachable':len(before),'newReachable':len(after),'preservedRouteEdges':sections,'goals':goals,'interactApproaches':approaches}}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(OUT/'towa_inn_rooms_plan.js').write_text('export const TOWA_INN_ROOMS='+json.dumps(plan,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')

print('edits',len(edits),'guards',len(guards),'reachable',len(before),'->',len(after),'edges',len(sections),'digest',plan['digest'])
print('goals',goals)
print('approaches',approaches)


