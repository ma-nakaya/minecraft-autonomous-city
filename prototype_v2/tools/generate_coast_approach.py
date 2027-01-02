from pathlib import Path
import json,hashlib,math,random
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts';raw=json.loads((R/'docs/coast_measured_v1290.json').read_text(encoding='utf8'));assert raw['n']==112608 and raw['unloaded']==0
N='lanternmap:';A='minecraft:air';B={(x,y,z):t for x,z,c in raw['rows'] for y,t in enumerate(c,44)};floor={N+x for x in ['ground','moss','stone','path']};E={};G=set();F=[]
layout=(S/'layout.js').read_text(encoding='utf8');layout=json.loads(layout[layout.index('{'):layout.rindex('}')+1]);route=set()
for a,b in layout['edges']:
 p,q=layout['waypoints'][a],layout['waypoints'][b];n=max(1,math.ceil(math.dist(tuple(p[k] for k in 'xyz'),tuple(q[k] for k in 'xyz'))*8))
 for i in range(n+1):
  t=i/n;x=p['x']+(q['x']-p['x'])*t;y=p['y']+(q['y']-p['y'])*t;z=p['z']+(q['z']-p['z'])*t
  for dx in [-.55,0,.55]:
   for dz in [-.55,0,.55]:
    for yy in [math.floor(y-.1),math.floor(y+.9),math.floor(y+1.9)]:route.add((math.floor(x+dx),yy,math.floor(z+dz)))
def top(x,z):
 y=next((y for y in range(75,43,-1) if B.get((x,y,z))!=A),None);return y if y is not None and B.get((x,y,z)) in floor else None

def side(x,z):return -22<=x<=-4 or 18<=x<=24

def add(coords,kind):
 assert coords and all(q not in E and q not in route and q in B and B[q]==A for q in coords),(kind,[q for q in coords if q in E or q in route or B.get(q)!=A][:8]);E.update(coords);F.append({'kind':kind,'cells':len(coords)})
# Weathered ledge bends around its own outcrop; accessible from upslope, optional drop to lower path.
ledge=[(-12,-41),(-13,-41),(-12,-42),(-13,-42),(-14,-42),(-13,-43),(-14,-43),(-13,-44),(-14,-44),(-15,-43)]
D={}
for x,z in ledge:
 y=top(x,z);assert y is not None and y<58
 for h in range(y+1,59):D[x,h,z]=N+'moss' if h==58 and (x+z)%3==0 else N+'stone'
 G.add((x,y,z))
cache=(-14,59,-44);D[cache]=N+'cache';add(D,'windworn_ledge')
# Varied rounded rock clusters, rather than regular walls. Each column is supported by the surveyed slope.
for cx,cz,rx,rz,high,seed in [(-19,-34,3.3,2.1,3,129),(-7,-37,2.7,3.1,3,141),(-19,-48,3.5,2.3,3,194),(-7,-48,2.5,1.8,2,319),(21,-43,3.2,3.0,4,220),(21,-49,2.1,1.5,2,107),(22,-35,2.4,2.6,3,73)]:
 rng=random.Random(seed);D={};g=set()
 for x in range(math.floor(cx-rx),math.ceil(cx+rx)+1):
  for z in range(math.floor(cz-rz),math.ceil(cz+rz)+1):
   if not side(x,z) or not -51<=z<=-31:continue
   r=((x-cx)/rx)**2+((z-cz)/rz)**2
   if r>1+rng.uniform(-.2,.25):continue
   y=top(x,z);h=max(1,round(high*(1-min(1,r))+.25+rng.random()*.7));pts={(x,y+i,z):N+'moss' if i==h and rng.random()<.35 else N+'stone' for i in range(1,h+1)} if y is not None else {}
   if not pts or any(q in E or q in route or B.get(q)!=A for q in pts):continue
   D.update(pts);g.add((x,y,z))
 if D:add(D,'rock_bank');G.update(g)
# Scrubby coastal growth, uneven wind-shaped canopy, no repeated rows.
for x,z,seed,h in [(-15,-33,22,3),(-20,-40,64,2),(-6,-43,91,2),(-14,-50,43,3),(21,-39,72,2),(23,-46,15,2)]:
 y=top(x,z);rng=random.Random(seed);D={(x,y+i,z):N+'beam' for i in range(1,h+1)}
 for dy,r in [(h,1),(h+1,1)]:
  for dx in [-1,0,1]:
   for dz in [-1,0,1]:
    if abs(dx)+abs(dz)>1 and rng.random()<.75:continue
    D.setdefault((x+dx-1,y+dy,z+dz),N+'foliage')
 if all(q not in E and q not in route and B.get(q)==A for q in D):add(D,'wind_shrub');G.add((x,y,z))
# Exposed moss and stone at outcrop feet, outside the existing trail and all planned walk cells.
rng=random.Random(11929);erosion=0
for x in list(range(-21,-4))+list(range(19,24)):
 for z in range(-51,-31):
  if rng.random()>.10:continue
  y=top(x,z);q=(x,y,z);above=(x,y+1,z)
  if q in G or q in route or q in E or above in E or B[q]!=N+'ground':continue
  E[q]=N+('stone' if rng.random()<.55 else 'moss');erosion+=1
F.append({'kind':'erosion','cells':erosion})
# Recompute actual walking height after additions, preserving a full connected central descent.
def ft(x,z):
 for y in range(75,43,-1):
  t=E.get((x,y,z),B.get((x,y,z)))
  if t==A:continue
  if t in floor and all(E.get((x,y+i,z),B.get((x,y+i,z)))==A for i in [1,2]):return y
  return None
zone={(x,z) for x in range(-3,18) for z in range(-52,-27)};start=(6,-29);assert ft(*start) is not None;prev={start:None};todo=[start]
for x,z in todo:
 y=ft(x,z)
 for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]:
  q=x+dx,z+dz
  if q not in zone or q in prev:continue
  yy=ft(*q)
  if yy is not None and abs(yy-y)<=1:prev[q]=(x,z);todo.append(q)
ends=[q for q in prev if q[1]==-52];assert ends,(start,len(prev));end=min(ends,key=lambda p:abs(p[0]-6));path=[];u=end
while u is not None:path.append([u[0],ft(*u)+1,u[1]]);u=prev[u]
path.reverse();assert len(path)>20
for x,y,z in path:G.update((x,h,z) for h in [y-1,y,y+1])
route2=[(-12,-40),(-12,-41),(-12,-42),(-13,-42),(-13,-43),(-13,-44)];assert all(ft(*q)==58 for q in route2);assert ft(-14,-45)==53
for x,z in route2:G.update((x,y,z) for y in [58,59,60])
G-=E.keys();P={'id':'coast_approach_v1','edits':[[*q,B[q],E[q]] for q in sorted(E)],'guards':[[*q,B[q]] for q in sorted(G)],'features':F,'cache':cache,'walk':path,'ledgeWalk':[[x,59,z] for x,z in route2],'proof':{'surveyCells':raw['n'],'centralReach':len(prev),'supplyHeight':59,'lowerFloor':53}}
P['digest']=hashlib.sha256(json.dumps(P,sort_keys=True,separators=(',',':')).encode()).hexdigest();(S/'coast_approach_plan.js').write_text('export const COAST_APPROACH='+json.dumps(P,separators=(',',':'))+';\n',encoding='utf8');print('edits',len(E),'guards',len(G),'features',F,'path',path,'reach',len(prev),P['digest'])
