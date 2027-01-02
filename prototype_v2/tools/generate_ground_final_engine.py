# -*- coding: utf-8 -*-
"""Original finale: a bedrock-grounded subterranean engine beneath a natural ridge.
The eastern passage reconnects to the guard outpost. Only install after frozen-world survey."""
from pathlib import Path
from collections import deque
import math,random,json,hashlib
from terrain_core import neighbors,volumes,assert_exact
R=Path(__file__).resolve().parents[1];N='lanternmap:';X0,X1,Z0,Z1=896,975,96,159
H={};walk={};ceil={};outside=set()
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  edge=min(x-X0,X1-x,z-Z0,Z1-z)
  relief=7+18*math.exp(-((x-940)/27)**2-((z-130)/19)**2)+4*math.exp(-((x-920)/17)**2-((z-108)/12)**2)+1.6*math.sin(x/7)*math.cos(z/9)
  H[x,z]=-60+max(0,min(24,edge,round(relief)))
def carve(x,z,f,c,open_sky=False):
 assert (x,z) in H and f>=-60 and c>=f+3
 if (x,z) in walk:assert walk[x,z]==f
 walk[x,z]=f;ceil[x,z]=max(c,ceil.get((x,z),c))
 if open_sky:outside.add((x,z));H[x,z]=f
 else:H[x,z]=max(H[x,z],c+1)
# winding exposed ridge approach becomes enclosed. Three distinct routes: service shaft,
# archery flanking gallery and central engine chamber. No straight featureless tunnel.
for x in range(896,915):
 f=-60+min(3,(x-896)//4)
 for z in range(126,131):carve(x,z,f,f+4,x<=903)
for x in range(915,925):
 for z in range(119,139):carve(x,z,-57,-51)
for x in range(925,929):
 for z in range(126,131):carve(x,z,-57,-51)
for x in range(929,954):
 for z in range(116,142):carve(x,z,-57,-46)
for x in range(954,960):
 for z in range(127,132):carve(x,z,-57,-50)
for x in range(960,968):
 for z in range(121,137):carve(x,z,-57,-49)
for x in range(968,976):
 f=-57-max(0,min(3,(x-968)//2))
 for z in range(127,132):carve(x,z,f,f+4,x>=972)
for _ in range(18):
 for q in H:
  if q in walk:continue
  near=[H.get(v,-61) for v in neighbors(*q)]
  if max(near)-H[q]>2 and min(q[0]-X0,X1-q[0],q[1]-Z0,Z1-q[1])>0:H[q]+=1
  if H[q]-min(near)>2 and H[q]>-60:H[q]-=1
for q in walk:
 if q not in outside:assert H[q]>=ceil[q]+1,(q,H[q],ceil[q])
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
def wall_gate(x,z0,z1,door0,door1,name):
 gate=[]
 for z in range(z0,z1+1):
  for y in range(-56,-50):
   t=N+'metal' if door0<=z<=door1 and y<=-54 else N+'stone'
   key=f'{name}_{y}_{z}';put(key,x,y,z,t)
   if t==N+'metal':gate.append(objects[key])
 return gate
# An offset wall blocks a straight approach and deliberately separates aiming
# angles. The central corridor must be flanked, not a switch row beside a door.
for x,z in [(919,z) for z in range(125,131)]+[(920,125),(920,130)]:
 for y in range(-56,-52):put(f'gallery_baffle_{x}_{y}_{z}',x,y,z,N+'stone')
# Real puzzle: two opposing high targets with isolated lines of fire. Native signal and
# a physically moved stone weight are separate prerequisites. Each has its own proof.
for tag,x,z in [('north',921,121),('south',921,136)]:
 put(tag+'_support',x,-54,z,N+'stone')
 put(tag+'_wire_support',x-1,-54,z,N+'stone')
 put(tag+'_target',x,-53,z,'minecraft:target')
 put(tag+'_wire',x-1,-53,z,'minecraft:redstone_wire')
 put(tag+'_lamp',x-2,-53,z,'minecraft:redstone_lamp')
 put(tag+'_relay',x-3,-53,z,N+'stone')
# weight socket/receiver: actual placeable beam/weight item, floor power from a native relay.
# Its proof will require block + physical redstone readback; not an inventory possession.
cells[917,-57,133]='minecraft:stone_bricks';cells[918,-57,133]='minecraft:stone_bricks';objects['weight_relay']=[918,-57,133]
put('weight_socket',917,-56,133,'minecraft:stone_pressure_plate')
put('weight_wire',918,-56,133,'minecraft:redstone_wire')
put('weight_lamp',919,-56,133,'minecraft:redstone_lamp')
put('clue',916,-56,120,N+'survey_tag')
gate=wall_gate(925,126,130,127,129,'entry_gate')
battle_gate=[]
for z in range(126,131):
 for y in range(-56,-50):
  if 127<=z<=129 and y<=-54:battle_gate.append([928,y,z])
  else:put(f'battle_frame_{y}_{z}',928,y,z,N+'stone')
# Actual pillars, asymmetric lanes, and cover between the emitter and players.
for x,z in [(933,121),(938,139),(944,121),(950,137),(936,130),(947,130)]:
 for y in range(-56,-52):put(f'pillar_{x}_{z}_{y}',x,y,z,N+'stone' if y<-53 else N+'metal')
for x,z in [(930,117),(952,117),(930,140),(952,140),(920,120),(920,138),(963,122),(966,135)]:
 put(f'lamp_{x}_{z}',x,-56,z,N+'lamp')
# Three real shield conduits; the central boss is vulnerable only during a physical pulse window.
for tag,x,z in [('shield_a',934,118),('shield_b',951,125),('shield_c',941,141)]:
 put(tag+'_support',x,-54,z,N+'stone')
 put(tag+'_target',x,-53,z,'minecraft:target')
 put(tag+'_wire_support',x-1,-54,z,N+'stone')
 put(tag+'_wire',x-1,-53,z,'minecraft:redstone_wire')
 put(tag+'_lamp',x-2,-53,z,'minecraft:redstone_lamp')
 put(tag+'_relay',x-3,-53,z,N+'stone')
put('engine_pedestal',946,-56,118,N+'metal')
put('engine_core',946,-55,118,N+'survey_tag')
put('engine_lamp',946,-54,118,'minecraft:lit_redstone_lamp')
put('engine_relay',947,-54,118,'minecraft:redstone_block')
# After the actual antagonist defeat, a concrete readback shows the machine off; players
# can meet witnesses in the memorial room and leave for an optional open-world route.
exit_gate=wall_gate(954,127,131,128,130,'victory_gate')
put('memorial_desk',963,-56,125,N+'home_map_desk');put('memorial_record',963,-55,125,N+'survey_tag')
put('memorial_bench',964,-56,133,N+'home_dining_table')
put('world_map',965,-56,125,N+'survey_tag')
trees=[];rng=random.Random(1332027)
for cx,cz,rad in [(903,110,6),(907,149,7),(929,101,5),(955,151,6),(968,111,5)]:
 for _ in range(30):
  x,z=cx+rng.randint(-rad,rad),cz+rng.randint(-rad,rad)
  if (x,z) not in H or (x,z) in outside or not X0+2<=x<=X1-2 or not Z0+2<=z<=Z1-2 or any(math.hypot(x-a,z-b)<5 for a,b in trees):continue
  y=H[x,z]+1;top=y+rng.randint(2,4);blocks={(x,k,z):N+'beam' for k in range(y,top+1)}
  for dx,dz in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1)]:blocks[x+dx,top+1,z+dz]=N+'foliage'
  if any(q in cells or (q[0],q[2]) not in H for q in blocks):continue
  cells.update(blocks);trees.append((x,z))
def clear(q,open_gates):
 x,z=q;y=walk.get(q)
 return y is not None and all((x,y+i,z) not in cells or open_gates and [x,y+i,z] in gate+exit_gate for i in (1,2))
def reachable(open_gates):
 start=(896,128);seen={start};todo=deque([start])
 while todo:
  q=todo.popleft()
  for v in neighbors(*q):
   if v not in seen and clear(v,open_gates) and abs(walk[q]-walk[v])<=1:seen.add(v);todo.append(v)
 return seen
seen=reachable(True)
for q in [(916,129),(924,128),(930,128),(941,128),(950,128),(962,128),(975,129)]:assert q in seen,(q,len(seen))
assert (941,128) not in reachable(False)
layers={};by={}
for (x,y,z),t in cells.items():by.setdefault((x,z),[]).append((y,t))
for (x,z),rows in by.items():
 runs=[]
 for y,t in sorted(rows):
  if runs and runs[-1][1]+1==y and runs[-1][2]==t:runs[-1]=(runs[-1][0],y,t)
  else:runs.append((y,y,t))
 for lo,hi,t in runs:layers[x,z,lo,hi]=t
solid=volumes(layers);assert_exact(layers,solid)
p={'id':'final_engine_11','version':1,'bounds':[X0,Z0,X1,Z1],'baseY':-61,'baseType':'minecraft:grass_block','height':[[x,z,y] for (x,z),y in sorted(H.items())],'volumes':solid,'waterStart':len(solid),'columns':len(H),'marker':objects['engine_core'],'sideMarker':objects['memorial_record'],'trees':trees,'objects':objects,'gate':gate,'battleGate':battle_gate,'exitGate':exit_gate,'walk':[[x,z,y] for (x,z),y in sorted(walk.items())],'arena':[929,116,953,141],'arenaStart':[931.5,-56,128.5],'boss':[946.5,-56,127.5],'memorial':[961.5,-56,128.5],'playerExit':[975.5,-59,129.5],'entry':[896.5,-59,128.5]}
raw=json.dumps(p,separators=(',',':'));sha=hashlib.sha256(raw.encode()).hexdigest();(R/'behavior_pack/scripts/ground_final_engine_plan.js').write_text('export const GROUND_FINAL_ENGINE='+raw+';\nexport const GROUND_FINAL_ENGINE_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('FINALE DRAFT',len(H),'columns',len(cells),'solid cells',len(solid),'volumes',len(seen),'reachable',len(trees),'trees',sha)
