from pathlib import Path
import math,json
R=Path(__file__).resolve().parents[1]
p=R/'behavior_pack/functions/setup.mcfunction'
base=R/'tools/setup_base.mcfunction'
if not base.exists():base.write_text(p.read_text(encoding='utf-8').split('# TERRAIN_V3')[0].rstrip()+'\n',encoding='utf-8')
s=base.read_text(encoding='utf-8')
cmd=[]
def fill(x,y,z,X,Y,Z,b):
 cmd.append(f'fill {x} {y} {z} {X} {Y} {Z} {b if ":" in b else "lanternmap:"+b}')
# Rounded skirts: interior anchors remain untouched, valley stays open.
for lo,hi,zlo,zhi in [(-22,28,-28,28),(57,96,-25,30)]:
 rectangles={}
 for x in range(lo-24,hi+25):
  runs=[]
  for z in range(zlo-24,zhi+25):
   dx=max(lo-x,0,x-hi); dz=max(zlo-z,0,z-zhi)
   d=math.hypot(dx,dz)
   if dx==dz==0 or 29<=x<=56 or d>24: continue
   h=max(48,70-int(d))
   if runs and runs[-1][2]==h and runs[-1][1]+1==z: runs[-1]=(runs[-1][0],z,h)
   else: runs.append((z,z,h))
  for z0,z1,h in runs:
   key=(z0,z1,h)
   spans=rectangles.setdefault(key,[])
   if spans and spans[-1][1]==x-1:spans[-1]=(spans[-1][0],x)
   else:spans.append((x,x))
 for (z0,z1,h),spans in rectangles.items():
  for x0,x1 in spans:
   fill(x0,48,z0,x1,h,z1,'stone');fill(x0,h,z0,x1,h,z1,'ground')
# Accessible rescue stairs from valley floor to BOTH towns, no bridge bypass.
paths=[]
for start,direction,z in [(7,1,-35),(78,-1,36)]:
 route=[]
 for i in range(23):
  x=start+direction*i; y=70-i
  fill(x,48,z-1,x,y,z+1,'stone')
  fill(x,y,z-1,x,y,z+1,'path')
  fill(x,y+1,z-1,x,y+3,z+1,'minecraft:air')
  route.append([x,y+1,z])
 # elevated access from plateau to stair head
 target=-28 if z<0 else 30
 fill(start,48,min(z,target),start,70,max(z,target),'stone')
 fill(start,70,min(z,target),start,70,max(z,target),'path')
 fill(start,71,min(z,target),start,73,max(z,target),'minecraft:air')
 paths.append(route)
# two-block high cliff parapets, keeping bridge and viewpoint approach open
for x in [28,57]:
 for z in range(-24,25):
  if -8<=z<=3:continue
  fill(x,71,z,x,72,z,'stone')
# Roof pitches and chimneys; existing doors/anchor floors untouched.
for x0,x1,z0,z1 in [(-20,-5,-15,-4),(5,20,-15,-4),(5,20,7,19),(67,89,-15,-4)]:
 for k in range(4):
  fill(x0-1+k,77+k,z0-1,x1+1-k,77+k,z1+1,'roof')
 fill(x0+2,78,z0+2,x0+3,82,z0+3,'stone')
# Orchard and working garden outside the circulation graph.
for x,z in [(-18,21),(-12,22),(88,21),(94,22)]:
 fill(x,71,z,x,74,z,'beam');fill(x-2,74,z-2,x+2,76,z+2,'foliage')
for x in range(-19,-6,3):
 fill(x,71,15,x,71,18,'moss')
# Exploration paths: no changes to the creature shelf z=-27..-24.
fill(24,70,-19,26,70,-7,'path');fill(24,71,-19,26,72,-7,'minecraft:air')
fill(25,70,-22,25,70,-19,'path');fill(25,71,-22,25,72,-19,'minecraft:air')
# Safe side of beacon; do not overwrite tower/lamp or adjacent roof.
fill(95,70,-12,96,70,0,'path');fill(95,71,-12,96,72,0,'minecraft:air')
fill(79,70,0,96,70,0,'path');fill(79,71,0,96,72,0,'minecraft:air')
# Ensure deck ends cannot be mistaken for intact bridge.
fill(37,71,-1,37,72,1,'stone');fill(49,71,-1,49,72,1,'stone')
# Preserve the existing layout and add observation target/route anchors.
layout=R/'behavior_pack/scripts/layout.js'
raw=layout.read_text(encoding='utf-8'); data=json.loads(raw[raw.index('{'):raw.rindex('}')+1])
def waypoint(k,x,z):data['waypoints'][k]={'x':x+.5,'y':71,'z':z+.5}
for k,x,z in [('cargoTurn',24,-19),('cargoApproach',25,-19),('oldCargoLine',25,-21),('brokenBridge',35,0),('ridgeTrail',42,27),('lightTurn',95,0),('lightView',95,-12)]:waypoint(k,x,z)
data['sites']['lightView']=data['waypoints']['lightView']
# Preserve existing edge list; insert ridgeTrail by splitting containing segment.
for edge in [['ridge_west','ridge_east']]:
 if edge in data['edges']:data['edges'].remove(edge)
for edge in [('overlook_corner','cargoTurn'),('cargoTurn','cargoApproach'),('cargoApproach','oldCargoLine'),('west_ridge_street','brokenBridge'),('ridge_west','ridgeTrail'),('ridgeTrail','ridge_east'),('east_street','lightTurn'),('lightTurn','lightView')]:
 if list(edge) not in data['edges']:data['edges'].append(list(edge))
layout.write_text('// Coordinates generated together with setup.mcfunction. Walk graph excludes broken span.\nexport const LAYOUT = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n',encoding='utf-8')
stages=[]
for i in range(0,len(cmd),500):
 name=f'terrain_{i//500:02d}'
 p.with_name(name+'.mcfunction').write_text('\n'.join(cmd[i:i+500])+'\n',encoding='utf-8')
 stages.append(name)
p.write_text(s+'# TERRAIN_V3: fresh-world only; never replay setup on an occupied world\n'+'\n'.join('function '+n for n in stages)+'\n',encoding='utf-8')
(R/'tests/recovery_routes.json').write_text(json.dumps(paths),encoding='utf-8')
print(len(cmd),'terrain/decor commands')

