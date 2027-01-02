from pathlib import Path
import json,hashlib,math,collections
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts';raw=json.loads((R/'docs/towa_measured_v1270.json').read_text(encoding='utf8'));assert raw['n']==70760 and raw['unloaded']==0
B={(x,y,z):t for x,z,c in raw['rows'] for y,t in enumerate(c,64)};AIR='minecraft:air';N='lanternmap:'
def readobj(n):
 s=(S/n).read_text(encoding='utf8');return json.loads(s[s.index('{'):s.rindex('}')+1])
def readarr(n):
 s=(S/n).read_text(encoding='utf8');return json.JSONDecoder().raw_decode(s[s.index('['):])[0]
def xyz(x):return tuple(x[k] for k in ['x','y','z'])
protected=set()
for f in ['home_interior_plan.js','interior_plan.js']:
 p=readobj(f);protected.update(xyz(o.get('p',o)) for o in p['edits']+p['guards'])
for f in ['town_route_plan.js','inn_workshop_plan.js','market_facility_plan.js']:
 protected.update(xyz(o.get('p',o)) for o in readarr(f))
layout=readobj('layout.js');edits={};proof={}
def put(x,y,z,t):
 q=(x,y,z)
 assert B[q]==AIR and q not in protected and q not in edits,(q,B[q],q in protected)
 edits[q]=N+t
def wall(x,z,top=75,plaster=True):
 for y in range(71,top+1):put(x,y,z,'beam' if y in [71,top] or not plaster else 'plaster')
# Workshop: private sleeping room, arch to work floor; public hearth and tools retained.
for z in [-13,-12,-11]:wall(10,z,75,z==-12)
for x in [7,8]:wall(x,-8,73,x==7)
for x in [7,8,9,10]:put(x,74,-8,'beam')
# Shipping office: owner sleeping quarter and separate cargo bay, open aisle toward reception.
for z in [15,16]:wall(10,z,75,z==16)
for x in [7,8]:wall(x,13,73,x==7)
for x in [7,8,9,10]:put(x,74,13,'beam')
for z in [14,15,16]:wall(14,z,74,z==15)
# Always check existing routes with conservative 0.35 collision radius.
pts=layout['waypoints'];edges=[]
for a,b in layout['edges']:
 x,z,y=pts[a]['x'],pts[a]['z'],pts[a]['y'];xx,zz,yy=pts[b]['x'],pts[b]['z'],pts[b]['y']
 if y!=71 or yy!=71:continue
 for i in range(max(1,math.ceil(math.hypot(xx-x,zz-z)*8))+1):
  t=i/max(1,math.ceil(math.hypot(xx-x,zz-z)*8))
  for dx in [-.35,0,.35]:
   for dz in [-.35,0,.35]:
    p=(math.floor(x+(xx-x)*t+dx),math.floor(z+(zz-z)*t+dz));assert not any((p[0],h,p[1]) in edits for h in [71,72]),(a,b,p)
 if any(n.startswith(('mitsu','oru')) for n in (a,b)):edges.append([a,b])
def bfs(zone,entry,after):
 def walk(p):
  x,z=p
  return B[x,70,z] not in (AIR,'minecraft:water','minecraft:flowing_water') and all((edits.get((x,y,z),B[x,y,z]) if after else B[x,y,z])==AIR for y in [71,72])
 assert walk(entry); seen={entry};todo=[entry]
 for x,z in todo:
  for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
   q=x+dx,z+dz
   if q in zone and q not in seen and walk(q):seen.add(q);todo.append(q)
 return seen
H=readobj('home_interior_plan.js');guards=set();walks=[]
for role,a,b,c,d,roomId,entry in [('mitsu',6,19,-16,-3,'workshop',(12,-3)),('oru',6,19,6,18,'dispatch',(12,6))]:
 zone={(x,z) for x in range(a,b+1) for z in range(c,d+1)};old=bfs(zone,entry,False);new=bfs(zone,entry,True)
 res=next(v for v in layout['residents'] if v['id']==role);goals={k:(math.floor(res[k]['x']),math.floor(res[k]['z'])) for k in ['home','work','spawn']}
 assert all(v in new for v in goals.values()),(role,goals)
 room=next(v for v in H['rooms'] if v['id']==roomId);obj={}
 for o in room['objects']:
  x,y,z=xyz(o['p']);adj=sorted({(x+dx,z+dz) for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]}&new);assert adj,(role,o);obj[o['name']+'@'+str((x,z))]=adj
  for yy in [70,71,72]:guards.add((x,yy,z))
 for x,z in new:
  walks.append([x,71,z]);guards.update((x,y,z) for y in [70,71,72])
 for k in ['bedBlock','bedFootBlock']:
  x,y,z=xyz(res[k]);guards.update((x,yy,z) for yy in [70,71,72])
 proof[role]={'before':len(old),'after':len(new),'goals':goals,'furnitureApproaches':obj}
guards.update((x,70,z) for x,y,z in edits if y==71);guards-=edits.keys()
plan={'id':'towa-workshop-dispatch-rooms','edits':[[*q,B[q],edits[q]] for q in sorted(edits)],'guards':[[*q,B[q]] for q in sorted(guards)],'walk':sorted(walks),'proof':{'surveyCells':raw['n'],'routeEdges':edges,'rooms':proof}}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'towa_workshop_dispatch_plan.js').write_text('export const TOWA_WORKSHOP_DISPATCH='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('edits',len(edits),'guards',len(guards),'walks',len(walks),plan['digest'],proof)
