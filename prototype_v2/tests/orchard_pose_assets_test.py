import json
from pathlib import Path
R=Path(__file__).resolve().parents[1]/'resource_pack'
def read(f):return json.loads((R/f).read_text(encoding='utf8'))
def overlap(a,b):return all(a['origin'][i]<=b['origin'][i]+b['size'][i] and b['origin'][i]<=a['origin'][i]+a['size'][i] for i in range(3))
a=read('animations/lanternmap.animation.json')['animations']
for m in ['carry','carrywalk']:
 v=a['animation.lanternmap.orchard.'+m]
 assert v['bones']['leftarm']['rotation']==v['bones']['rightarm']['rotation']==[0,0,0]
for i in range(2):
 g=read('models/entity/orchard_carry_'+str(i)+'.geo.json')['minecraft:geometry'][0];b={x['name']:x for x in g['bones']}
 for side in ['leftarm','rightarm']:
  arm=b[side];hand=arm['cubes'][3];forearm=arm['cubes'][1]
  assert hand['origin'][2]+hand['size'][2]<0 and overlap(hand,forearm)
  for cargo in ['cargo_wood','cargo_parts','cargo_grain','cargo_meal']:
   assert any(overlap(hand,c) for c in b[cargo]['cubes']),(i,side,cargo)
rc=read('render_controllers/orchard_keeper.render.json')['render_controllers']['controller.render.lanternmap.orchard_keeper']
assert len(rc['arrays']['geometries']['Array.forms'])==6
assert "query.property('lanternmap:carrying') > 0 ? 4 : 0" in rc['geometry']
print('PASS Haru both hands actually reach the carried wood, parts, grain and meal tray; animated arms neutral in carry states')
