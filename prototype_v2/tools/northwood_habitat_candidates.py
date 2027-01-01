# -*- coding: utf-8 -*-
"""Derive habitat candidate anchors from authored terrain; never mutate a world."""
import json,math
from pathlib import Path
r=Path(__file__).resolve().parents[1]
def plan():
 s=(r/'behavior_pack/scripts/ground_northwood_plan.js').read_text(encoding='utf8')
 return json.loads(s.split('=',1)[1].split(';',1)[0])
def candidates(p):
 h={(x,z):y for x,z,y in p['height']};lake=set(map(tuple,p['lake']));trees=set(map(tuple,p['trees']));paths={tuple(q) for road in p['paths'] for q in road};plants=set(map(tuple,p['flowers']+p['reeds']))
 a,_,b,c,_,d=p['ruin']
 def near(q,points):return min((math.hypot(q[0]-x,q[1]-z) for x,z in points),default=1000)
 def dist_ruin(q):return math.hypot(max(a-q[0],0,q[0]-c),max(b-q[1],0,q[1]-d))
 def open_patch(q,radius=1):
  y=h[q]
  for x in range(q[0]-radius,q[0]+radius+1):
   for z in range(q[1]-radius,q[1]+radius+1):
    k=(x,z)
    if k not in h or k in lake or k in plants or k in trees or abs(h[k]-y)>1 or dist_ruin(k)<7:return False
  return True
 slots=[];x0,z0,x1,z1=p['bounds']
 for q,y in h.items():
  x,z=q
  if min(x-x0,x1-x,z-z0,z1-z)<8 or not open_patch(q):continue
  dr=near(q,paths);dt=near(q,trees);dl=near(q,lake);du=dist_ruin(q)
  if dr<5 or du<11 or dt<3:continue
  slots.append({'x':x,'y':y+1,'z':z,'road':round(dr,1),'tree':round(dt,1),'water':round(dl,1),'ruin':round(du,1)})
 def choose(rows,num,spacing,score):
  out=[]
  for v in sorted(rows,key=score,reverse=True):
   if any(math.hypot(v['x']-q['x'],v['z']-q['z'])<spacing for q in out):continue
   out.append(v)
   if len(out)==num:break
  return out
 shore=choose([v for v in slots if 2<=v['water']<=6 and v['road']>=6],4,15,lambda v: -abs(v['water']-3)+min(v['road'],15)/20)
 forest=choose([v for v in slots if 3<=v['tree']<=9 and v['water']>=8 and 7<=v['road']<=24],4,20,lambda v: -abs(v['tree']-5)-abs(v['road']-12)/8)
 predators=choose([v for v in slots if v['z']<-306 and v['road']>=14 and v['ruin']>=16 and v['water']>=8 and v['y']>=-55],2,22,lambda v:v['y']+min(v['road'],25)/20)
 camps=choose([v for v in slots if 10<=v['road']<=20 and v['ruin']>=20 and v['water']>=10 and all(math.hypot(v['x']-q['x'],v['z']-q['z'])>=24 for q in predators) and open_patch((v['x'],v['z']),3)],2,30,lambda v:v['y']-abs(v['road']-14)/4)
 return {'status':'authored-candidates-only; verify actual BDS floor/body, route, line of sight and species-specific habitat before placement','scenic_water_edge':shore,'forest_herd':forest,'predator_range':predators,'optional_camp':camps,'safe_route_buffer':5,'ruin_safety_radius':11}
if __name__=='__main__':print(json.dumps(candidates(plan()),ensure_ascii=False,indent=2))
