from pathlib import Path
import json,hashlib,math
R=Path(__file__).resolve().parents[1]; S=R/'behavior_pack/scripts'; raw=json.loads((R/'docs/valley_measured_v1280.json').read_text(encoding='utf8'));assert raw['n']==195657 and raw['unloaded']==0
B={(x,y,z):t for x,z,c in raw['rows'] for y,t in enumerate(c,48)}; A='minecraft:air';N='lanternmap:'
def obj(f):
 t=(S/f).read_text(encoding='utf8');return json.loads(t[t.index('{'):t.rindex('}')+1])
def arr(f):
 t=(S/f).read_text(encoding='utf8');return json.JSONDecoder().raw_decode(t[t.index('['):])[0]
def xyz(o):return tuple(o[k] for k in ['x','y','z'])
protected=set()
for f in ['home_interior_plan.js','interior_plan.js']:
 j=obj(f);protected.update(xyz(o.get('p',o)) for o in j['edits']+j['guards'])
for f in ['town_route_plan.js','inn_workshop_plan.js','market_facility_plan.js']:
 protected.update(xyz(o.get('p',o)) for o in arr(f))
for f in ['valley_grove_plan.js','valley_wind_plan.js']:
 j=obj(f);protected.update(tuple(o[:3]) for o in j['edits']+j['guards'])
E={};guards=set();furniture={}
def put(x,y,z,t):
 q=x,y,z;assert B[q]==A and q not in protected and q not in E,(q,B[q],q in protected);E[q]=N+t if ':' not in t else t
# Split the pharmacy home from the work area without changing any existing route or furnishing.
for z in [-13,-12,-11,-9,-8,-7,-6]:
 for y in range(71,75):put(77,y,z,'beam' if y in [71,74] or z in [-13,-11,-9,-6] else 'plaster')
for z in [-10,-5]:
 for y in [73,74]:put(77,y,z,'beam')
# Western abandoned house: compact sleeping, meal and writing areas; no invented occupant.
for x,z,t in [(66,16,'bed'),(66,15,'bed_foot'),(71,16,'home_cupboard'),(71,12,'home_map_desk'),(67,12,'home_dining_table'),(66,12,'home_stool'),(70,9,'home_bookshelf'),(66,9,'home_wash_basin')]:
 put(x,71,z,t);furniture[(x,71,z)]=t
put(71,72,12,'survey_tag'); record=(71,72,12)
# Eastern public workshop: genuine crafting table and storage, bench approached from the aisle.
for x,z,t in [(86,10,'home_tool_rack'),(86,11,'home_parts_cabinet'),(86,12,'home_artisan_bench'),(93,10,'home_cargo_shelf'),(93,11,'home_cargo_shelf'),(93,12,'home_blueprint_desk'),(88,16,'home_stool'),(93,17,'home_cupboard'),(89,17,'home_wash_basin')]:
 put(x,71,z,t);furniture[(x,71,z)]=t
# Sign attached to measured facade plane at the public entrance.
put(86,73,7,'workshop_sign');sign=(86,73,7)
L=obj('layout.js');edges=[]
for a,b in L['edges']:
 p,q=L['waypoints'][a],L['waypoints'][b]
 if p['y']!=71 or q['y']!=71:continue
 n=max(1,math.ceil(math.hypot(q['x']-p['x'],q['z']-p['z'])*8))
 for i in range(n+1):
  t=i/n
  for dx in [-.35,0,.35]:
   for dz in [-.35,0,.35]:
    x,z=math.floor(p['x']+(q['x']-p['x'])*t+dx),math.floor(p['z']+(q['z']-p['z'])*t+dz)
    assert not any((x,y,z) in E for y in [71,72]),(a,b,x,z)
 if a.startswith('yuno') or b.startswith('yuno'):edges.append([a,b])
walk=[];proof={};H=obj('home_interior_plan.js');rooms=[('abandoned_house',65,72,7,17,(68,7)),('public_workshop',85,94,8,18,(89,8)),('yuno',68,88,-14,-4,(78,-4))]
for name,x1,x2,z1,z2,entry in rooms:
 zone={(x,z) for x in range(x1,x2+1) for z in range(z1,z2+1)}
 def ok(p,after):
  x,z=p;return B[x,70,z] not in [A,'minecraft:water','minecraft:flowing_water'] and all((E.get((x,y,z),B[x,y,z]) if after else B[x,y,z])==A for y in [71,72])
 def bfs(after):
  assert ok(entry,after),entry; seen={entry};todo=[entry]
  for x,z in todo:
   for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
    q=x+dx,z+dz
    if q in zone and q not in seen and ok(q,after):seen.add(q);todo.append(q)
  return seen
 before,after=bfs(False),bfs(True);assert len(after)>15
 items={q:t for q,t in furniture.items() if (q[0],q[2]) in zone}
 if name=='yuno':
  home=next(v for v in H['rooms'] if v['id']=='east');items.update({xyz(v['p']):v['name'] for v in home['objects']});res=next(v for v in L['residents'] if v['id']=='yuno');goals={k:(math.floor(res[k]['x']),math.floor(res[k]['z'])) for k in ['home','work','spawn']};assert all(v in after for v in goals.values());
  for k in ['bedBlock','bedFootBlock']:x,y,z=xyz(res[k]);guards.update((x,h,z) for h in [70,71,72])
 approaches={}
 for (x,y,z),t in items.items():
  adj=sorted({(x+dx,z+dz) for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]}&after);assert adj,(name,t,x,z);approaches[t+'@'+str((x,z))]=adj
  guards.update((x,h,z) for h in [70,71,72])
 for x,z in after: walk.append([x,71,z]);guards.update((x,y,z) for y in [70,71,72])
 proof[name]={'before':len(before),'after':len(after),'approaches':approaches,'entry':entry}
guards.update((x,70,z) for x,y,z in E if y==71);guards.add((86,73,8));guards-=E.keys()
P={'id':'old_settlement_rooms_v1','edits':[[*q,B[q],E[q]] for q in sorted(E)],'guards':[[*q,B[q]] for q in sorted(guards)],'walk':sorted(walk),'record':record,'sign':sign,'bench':[86,71,12],'proof':{'surveyCells':raw['n'],'routeEdges':edges,'rooms':proof}}
P['digest']=hashlib.sha256(json.dumps(P,sort_keys=True,separators=(',',':')).encode()).hexdigest();(S/'old_settlement_rooms_plan.js').write_text('export const OLD_SETTLEMENT_ROOMS='+json.dumps(P,separators=(',',':'))+';\n',encoding='utf8'); print('edits',len(E),'guards',len(guards),'walk',len(walk),P['digest'],proof)

