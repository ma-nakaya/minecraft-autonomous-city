# Original shoreline textures and two geometrically distinct salt-tolerant plants.
from generate_assets import BP,RP,Art,emit,cube,bone,geometry
import json,random
N='lanternmap:'
tp=RP/'textures/terrain_texture.json';tt=json.loads(tp.read_text(encoding='utf8'))
specs={'coast_sand':((185,164,123),'潮砂','Tidal sand'),'coast_saltgrass':((102,153,115),'潮草','Saltgrass'),'coast_fanreed':((71,123,139),'扇葦','Fan reed')}
for name,(col,ja,en) in specs.items():
 a=Art(32,32);a.noise(0,0,32,32,col,random.Random(name),12)
 if name!='coast_sand':
  for x in range(2,32,4):a.line(x,0,x,31,(min(col[0]+35,255),min(col[1]+25,255),min(col[2]+15,255)))
 a.save(RP/'textures/blocks'/(name+'.png'));tt['texture_data']['lanternmap_'+name]={'textures':'textures/blocks/'+name}
 c={'minecraft:geometry':'geometry.lanternmap.block','minecraft:material_instances':{'*':{'texture':'lanternmap_'+name,'render_method':'opaque'}},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.5},'minecraft:destructible_by_explosion':{'explosion_resistance':100},'minecraft:loot':'loot_tables/blocks/field_empty.json'}
 if name!='coast_sand':
  parts=[([-5,0,-2],[2,9,3]),([-1,0,-1],[2,14,2]),([4,0,0],[2,11,3])] if name=='coast_saltgrass' else [([-1,0,-1],[2,12,2]),([-7,9,-2],[14,2,4]),([-5,11,-2],[10,3,4]),([-3,14,-2],[6,2,4])]
  emit(RP/'models/blocks'/(name+'.geo.json'),geometry(name,[bone('root',[0,0,0],[cube(a,b,(0,0),uvsize=(32,32)) for a,b in parts])],32,32,2,2,[0,.5,0]))
  c.update({'minecraft:geometry':'geometry.lanternmap.'+name,'minecraft:collision_box':False,'minecraft:selection_box':{'origin':[-7,0,-7],'size':[14,16,14]}})
 emit(BP/'blocks'/(name+'.json'),{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':N+name},'components':c}})
emit(tp,tt)
for i,lang in enumerate(('ja_JP','en_US')):
 p=RP/'texts'/(lang+'.lang');lines=p.read_text(encoding='utf8').splitlines();pairs={'tile.'+N+k+'.name':v[i+1] for k,v in specs.items()};lines=[l for l in lines if l.split('=',1)[0] not in pairs];lines.extend(k+'='+v for k,v in pairs.items());p.write_text('\n'.join(lines)+'\n',encoding='utf8')
