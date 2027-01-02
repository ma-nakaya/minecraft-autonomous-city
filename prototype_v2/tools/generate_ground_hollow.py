# -*- coding: utf-8 -*-
"""Original hollow ridge: a real carved transport laboratory and two-route escape.
Draft for the next chapter; install only after a frozen-world survey.
"""
from pathlib import Path
from collections import deque
import math,random,json,hashlib
from terrain_core import neighbors,relax,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=752,831,88,167
H={}
# Build a genuinely three-dimensional ridgeline with irregular peaks, not a rectangular wall.
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  wave=1.7*math.sin((x-754)/9)+1.4*math.cos((z-91)/11)+math.sin((x+z)/7)
  relief=8+14*math.exp(-((x-796)/28)**2-((z-123)/22)**2)+4*math.exp(-((x-782)/17)**2-((z-145)/15)**2)+wave
  H[x,z]=-60+max(0,min(22,edge,round(relief)))
# Native footpath from Kayeri's northeast road. 1-block maximum grade.
walk={};ceil={};outside=set()
def carve(x,z,f,c,open_sky=False):
 assert (x,z) in H and f>=-60 and c>=f+3
 if (x,z) in walk:assert walk[x,z]==f,(x,z,f,walk[x,z])
 walk[x,z]=f;ceil[x,z]=max(c,ceil.get((x,z),c))
 if open_sky:outside.add((x,z));H[x,z]=f
 else:H[x,z]=max(H[x,z],c+1)
for x in range(752,778):
 f=-60+min(3,max(0,(x-752)//3))
 for z in range(110,115):carve(x,z,f,f+4,x<=761)
for x in range(778,791):
 for z in range(107,125):carve(x,z,-57,-51)
for x in range(791,798):
 for z in range(116,121):carve(x,z,-57,-52)
for x in range(798,817):
 for z in range(109,136):carve(x,z,-57,-49)
for x in range(810,817):
 for z in range(136,143):carve(x,z,-57,-51)
for x in range(817,832):
 f=-57-max(0,min(3,(x-822)//3))
 for z in range(124,129):carve(x,z,f,f+4,x>=827)
# Connection between the entry corridor and the gallery, gallery and the arena.
for z in range(111,115):assert (777,z) in walk and (778,z) in walk
# Preserve all carved floor grades, blend exterior ridge. No underground cell may lack its planned roof.
# A sparse cave mouth intentionally cuts into the hill. Every other surface
# is eased from the ridge; avoid forcing the tunnel roof to collapse.
for _ in range(12):
 for q in H:
  if q in walk:continue
  near=[H.get(v,-61) for v in neighbors(*q)]
  if max(near)-H[q]>2 and min(H[q]-(-60),min(q[0]-X0,X1-q[0],q[1]-Z0,Z1-q[1]))>0:H[q]+=1
  if H[q]-min(near)>2 and H[q]>-60:H[q]-=1
for q in walk:
 if q not in outside:assert H[q]>=ceil[q]+1,(q,H[q],ceil[q])
for x,z in outside:assert H[x,z]==walk[x,z]
cells={}
for (x,z),y in H.items():
 for yy in range(-60,y+1):
  if (x,z) in walk and walk[x,z]<yy<=ceil[x,z]:continue
  cells[x,yy,z]=N+('ground' if yy==y else 'stone')
for (x,z),f in walk.items():cells[x,f,z]=N+('path' if (x,z) in outside else 'stone')
objects={}
def put(label,x,y,z,t):
 assert (x,z) in walk and walk[x,z]<y<=ceil[x,z],(label,x,y,z)
 assert (x,y,z) not in cells,(label,x,y,z,cells.get((x,y,z)))
 cells[x,y,z]=t;objects[label]=[x,y,z]
# Puzzle chamber: line of sight and simultaneous native signal, not a narrated sequence of switches.
for x,z in [(782,108),(788,108),(782,123),(788,123),(800,110),(814,110),(800,134),(815,134),(811,141)]:
 put('light_'+str(x)+'_'+str(z),x,-56,z,N+'lamp')
for x,z in [(779,108),(780,108),(780,123),(789,123),(810,140)]:
 put('cargo_'+str(x)+'_'+str(z),x,-56,z,N+'home_cargo_shelf')
# A high native target. Actual wire is separated from any unrelated redstone.
put('target_support',786,-54,110,N+'stone');put('wire_support',785,-54,110,N+'stone')
put('target',786,-53,110,'minecraft:target');put('target_wire',785,-53,110,'minecraft:redstone_wire');put('target_lamp',784,-53,110,'minecraft:redstone_lamp')
cells[784,-57,122]='minecraft:stone_bricks';cells[785,-57,122]='minecraft:stone_bricks';objects['plate_relay']=[785,-57,122]
put('hold_plate',784,-56,122,'minecraft:stone_pressure_plate');put('plate_wire',785,-56,122,'minecraft:redstone_wire');put('plate_lamp',786,-56,122,'minecraft:redstone_lamp');put('relay_clue',779,-56,111,N+'survey_tag')
gate=[]
for z in range(116,121):
 for y in range(-56,-51):
  if z in (117,118,119) and y in (-56,-55):
   label='gate_'+str(z)+'_'+str(y);put(label,791,y,z,N+'metal');gate.append(objects[label])
  else:put('wall_'+str(z)+'_'+str(y),791,y,z,N+'stone')
# Arena apparatus and a visible cell for the named captive. Actual story hooks later.
put('device_lamp',808,-54,130,'minecraft:redstone_lamp');put('device_relay',809,-54,130,N+'stone')
put('device_pedestal',808,-56,130,N+'stone');put('device_core',808,-55,130,N+'survey_tag')
put('captive_dais_1',813,-56,139,N+'stone');put('captive_dais_2',813,-55,139,N+'stone');put('research_desk',812,-56,140,N+'home_map_desk');put('research_record',812,-55,140,N+'survey_tag')
# The cell bars must be separated from the stage fight and a real side exit.
cell_gate=[]
for x in range(810,817):
 for y in (-56,-55,-54):
  label='cell_'+str(x)+'_'+str(y);put(label,x,y,136,N+'metal' if x in (812,813) else N+'stone')
  if x in (812,813):cell_gate.append(objects[label])
# The emergency exit is physically barred until the machine scene occurs.
exit_gate=[]
for z in range(124,129):
 for y in range(-56,-52):
  label='escape_'+str(z)+'_'+str(y)
  put(label,817,y,z,N+'metal' if z in (125,126,127) and y in (-56,-55,-54) else N+'stone')
  if z in (125,126,127) and y in (-56,-55,-54):exit_gate.append(objects[label])
# Nonrectangular surface trees, rocks and grass, away from the exposed trail.
rng=random.Random(1312027);trees=[]
for cx,cz,rad in [(764,143,8),(775,98,6),(795,151,9),(808,95,6),(823,145,6)]:
 for _ in range(30):
  x,z=cx+rng.randint(-rad,rad),cz+rng.randint(-rad,rad)
  if (x,z) not in H or (x,z) in outside or not X0+2<=x<=X1-2 or not Z0+2<=z<=Z1-2 or any(math.hypot(x-a,z-b)<5 for a,b in trees):continue
  y=H[x,z]+1;top=y+rng.choice((2,3,4))
  blocks={(x,k,z):N+'beam' for k in range(y,top+1)}
  for dx,dz in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(0,0)]:blocks[x+dx,top+1,z+dz]=N+'foliage'
  if any(p in cells or (p[0],p[2]) not in H for p in blocks):continue
  cells.update(blocks);trees.append((x,z))
# Physical route verification after gate opens (no imaginary doorway).
def clear(q,open_gate=True):
 x,z=q;y=walk.get(q)
 if y is None:return False
 return all((x,y+i,z) not in cells or open_gate and [x,y+i,z] in gate+exit_gate for i in (1,2))
start=(752,112);found={start};todo=deque([start])
while todo:
 q=todo.popleft()
 for v in neighbors(*q):
  if v not in found and clear(v) and abs(walk[q]-walk[v])<=1:found.add(v);todo.append(v)
for q in [(783,115),(797,118),(805,122),(815,125),(831,126)]:assert q in found,(q,len(found))
# Keep the two actual gated cells as the only sealed corridor.
blocked={start};todo=deque([start])
while todo:
 q=todo.popleft()
 for v in neighbors(*q):
  if v not in blocked and clear(v,False) and abs(walk[q]-walk[v])<=1:blocked.add(v);todo.append(v)
assert (805,122) not in blocked
# Compress vertically contiguous exact runs, then chunk-bounded rectangles.
layers={};by={}
for (x,y,z),t in cells.items():by.setdefault((x,z),[]).append((y,t))
for (x,z),rows in by.items():
 runs=[]
 for y,t in sorted(rows):
  if runs and runs[-1][1]+1==y and runs[-1][2]==t:runs[-1]=(runs[-1][0],y,t)
  else:runs.append((y,y,t))
 for lo,hi,t in runs:layers[x,z,lo,hi]=t
solid=volumes(layers);assert_exact(layers,solid)
p={'id':'hollow_09','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'volumes':solid,'waterStart':len(solid),'columns':len(H),'marker':objects['device_core'],'trees':trees,'objects':objects,'gate':gate,'cellGate':cell_gate,'exitGate':exit_gate,'walk':[[x,z,y] for (x,z),y in sorted(walk.items())],'arena':[798,109,816,135],'arenaStart':[803.5,-56,122.5],'warden':[809.5,-56,123.5],'prisoner':[813.5,-54,139.5],'playerExit':[831.5,-59,126.5],'entry':[752.5,-59,112.5]}
raw=json.dumps(p,separators=(',',':'));sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/ground_hollow_plan.js').write_text('export const GROUND_HOLLOW='+raw+';\nexport const GROUND_HOLLOW_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('HOLLOW DRAFT',len(H),'columns',len(cells),'solid cells',len(solid),'volumes',len(found),'reachable',len(trees),'trees',sha)
