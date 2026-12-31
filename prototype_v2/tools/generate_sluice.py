# -*- coding: utf-8 -*-
"""Independent waterworks district: original geometry, no previous-volume edits."""
import json,hashlib,math
from pathlib import Path
R=Path(__file__).resolve().parents[1];NS='lanternmap:'
def plan(n):
 s=(R/'behavior_pack/scripts'/f'{n}_plan.js').read_text(encoding='utf8')
 return json.loads(s.split(n.upper()+'_PLAN=',1)[1].split(';\n',1)[0])
old=plan('east');assert old['columns']==4248
prev={(x,z):y for x,z,y in old['height']}
X0,X1,Z0,Z1=156,205,-194,-156
h={}
for x in range(X0,X1+1):
 for z in range(Z0,Z1+1):
  edge=min(x-X0+1,X1-x+1,z-Z0+1,Z1-z+1)
  broad=14+round(3*math.sin(x*.12+z*.13)+2*math.cos(z*.19))
  h[x,z]=-61+max(1,min(edge,broad))
# The old civil works stand on a low shelf, not a floating box.
for x in range(168,196):
 for z in range(-184,-164):h[x,z]=min(h[x,z],-52)
for _ in range(30):
 changed=False
 for (x,z),y in list(h.items()):
  n=min(y,*[h.get(q,prev.get(q,-61))+1 for q in ((x-1,z),(x+1,z),(x,z-1),(x,z+1))])
  if n<y:h[x,z]=n;changed=True
 if not changed:break
assert not set(h)&set(prev)
print("PLATFORM", min(h[x,z] for x in range(169,196) for z in range(-182,-169)),max(h[x,z] for x in range(169,196) for z in range(-182,-169)));assert all(h[x,z]==-52 for x in range(169,196) for z in range(-182,-169))
for (x,z),y in h.items():
 for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
  q=(x+dx,z+dz);assert abs(y-h.get(q,prev.get(q,-61)))<=1,(x,z,q,y)
floor=-52;Y=floor+1;upper={};surface={}
def put(x,y,z,kind):
 assert (x,z) in h and y>h[x,z] and y<=-39,(x,y,z,h.get((x,z)))
 upper[x,y,z]=NS+kind
def box(x,y,z,X,Y,Z,k):
 for xx in range(x,X+1):
  for zz in range(z,Z+1):
   for yy in range(y,Y+1):put(xx,yy,zz,k)
road=set()
for x in range(156,170):
 z=-176+round(2*math.sin((x-156)*.2))
 for d in (-1,0,1):road.add((x,z+d))
for x in range(169,196):
 for z in range(-182,-169):surface[x,z]='path' if abs(z+176)<=1 else 'stone'
# Open courtyard, enclosed pump chamber and archive chamber.
for x in range(169,196):
 for z in (-182,-170):
  for y in range(Y,Y+4):put(x,y,z,'beam' if y==Y+3 else 'glass' if y==Y+1 and x%4==0 else 'stone')
for x in (169,183,191,195):
 for z in range(-181,-170):
  for y in range(Y,Y+4):
   if x==169 and z==-176 and y<=Y+1:continue
   if x in (183,191) and z==-176 and y<=Y+1:put(x,y,z,'sluice_door')
   else:put(x,y,z,'beam' if y==Y+3 else 'stone')
box(183,Y+4,-182,195,Y+4,-170,'roof')
box(185,Y+5,-180,193,Y+5,-172,'roof')
# Lintel and wayfinding lights; an open courtyard gives a distant view of the pump.
for x,z in [(169,-175),(169,-177),(182,-171),(182,-181),(194,-171)]:
 put(x,Y+4,z,'lamp')
for x,z in [(158,-177),(163,-176),(167,-176)]:
 y=h[x,z+2];put(x,y+1,z+2,'beam');put(x,h[x,z+2]+2,z+2,'lamp')
# Rail and calibrated pressure plates are ordinary floor solids, with visual on/off state.
rail=[[x,Y,-177] for x in range(171,177)]
for x in range(171,176):surface[x,-177]='sluice_rail'
plates=[{'id':'a','x':176,'y':floor,'z':-177},{'id':'b','x':179,'y':floor,'z':-173}]
for q in plates:surface[q['x'],q['z']]='sluice_plate_off'
# A heavy crate occupies the first rail cell; it is never an inventory item.
put(*rail[0],'sluice_weight')
# Two-level tank (3x3 interior), full physical water sources once primed. All sides solid.
# Tank is visible through custom glass walls; no open flow to the walking route.
tank=[]
for x in range(185,190):
 for z in range(-181,-176):
  if x in (185,189) or z in (-181,-177):
   for y in (Y,Y+1,Y+2):put(x,y,z,'glass' if y==Y+1 else 'stone')
  else:
   for y in (Y,Y+1):tank.append([x,y,z])
  surface[x,z]='stone'
# Walk south of the sealed tank to the valve and the final door.
fixtures={
 'sign':{'x':170,'y':Y,'z':-174,'block':NS+'survey_tag'},
 'reset':{'x':170,'y':Y,'z':-172,'block':NS+'sluice_reset'},
 'valve':{'x':187,'y':Y,'z':-174,'block':NS+'sluice_valve'},
 'archive':{'x':193,'y':Y,'z':-174,'block':NS+'survey_tag'},
}
for q in fixtures.values():put(q['x'],q['y'],q['z'],q['block'][len(NS):])
indicators=[[182,Y+2,-176],[190,Y+2,-176]]
for a in indicators:put(*a,'sluice_indicator_off')
door1=[[183,Y,-176],[183,Y+1,-176]];door2=[[191,Y,-176],[191,Y+1,-176]]
# A decorative valve header and pipe outlet visually explain the old pump.
put(187,Y+3,-178,'metal');put(187,Y+3,-177,'metal');put(187,Y+3,-176,'metal')
put(187,Y+3,-175,'metal')
# Outdoor trees/rock outcrops leave open, walkable paths.
for x,z in [(162,-189),(163,-185),(164,-164),(200,-181),(198,-162),(199,-188)]:
 y=h[x,z];put(x,y+1,z,'beam');put(x,y+2,z,'beam')
 for dx,dz in ((0,0),(1,0),(-1,0),(0,1),(0,-1)):put(x+dx,y+3,z+dz,'foliage')
walls=[]
for x in range(185,190):
 for z in range(-181,-176):
  walls.append([x,floor,z,NS+'stone'])
  if x in (185,189) or z in (-181,-177):
   for y in (Y,Y+1,Y+2):walls.append([x,y,z,NS+('glass' if y==Y+1 else 'stone')])
# Tank medium and electrical/door states are verified dynamically; never use native fluid outside bounded cells.
assert all(tuple(q) not in upper for q in tank)
columns={}
for (x,z),y in h.items():
 t=surface.get((x,z),'path' if (x,z) in road else 'ground' if (x*17+z*23)%8<5 else 'moss')
 rows=[(y,y,NS+t)]
 if y>-60:rows.insert(0,(-60,y-1,NS+'stone'))
 for (xx,yy,zz),t in upper.items():
  if (x,z)==(xx,zz):rows.append((yy,yy,t))
 rows.sort();merged=[]
 for lo,hi,t in rows:
  if merged and merged[-1][2]==t and merged[-1][1]+1==lo:merged[-1]=(merged[-1][0],hi,t)
  else:merged.append((lo,hi,t))
 columns[x,z]=merged
group={}
for (x,z),rows in columns.items():
 for lo,hi,t in rows:group.setdefault((x//16,z//16,lo,hi,t),set()).add((x,z))
vols=[]
for (cx,cz,lo,hi,t),cells in sorted(group.items()):
 while cells:
  x,z=min(cells);Z=z
  while (x,Z+1) in cells:Z+=1
  X=x
  while all((X+1,zz) in cells for zz in range(z,Z+1)):X+=1
  for xx in range(x,X+1):
   for zz in range(z,Z+1):cells.remove((xx,zz))
  step=max(1,4096//((X-x+1)*(Z-z+1)))
  for y in range(lo,hi+1,step):vols.append([x,y,z,X,min(hi,y+step-1),Z,t])
data={'v':1,'id':'ground_waterworks','bounds':[X0,-60,Z0,X1,-39,Z1],'columns':len(h),'blocks':sum((v[3]-v[0]+1)*(v[4]-v[1]+1)*(v[5]-v[2]+1) for v in vols),'volumes':vols,'height':[[x,z,y] for (x,z),y in sorted(h.items())],'rail':rail,'plates':plates,'fixtures':fixtures,'indicators':indicators,'door1':door1,'door2':door2,'tank':tank,'tankWalls':walls,'facility':[169,-52,-182,195,-39,-170]}
raw=json.dumps(data,separators=(',',':'));sha=hashlib.sha256(raw.encode()).hexdigest()
(R/'behavior_pack/scripts/sluice_plan.js').write_text('// Generated original east waterworks.\nexport const SLUICE_PLAN='+raw+';\nexport const SLUICE_SHA='+json.dumps(sha)+';\n',encoding='utf8')
print('SLUICE',len(h),len(vols),data['blocks'],sha,'tank cells',len(tank))

