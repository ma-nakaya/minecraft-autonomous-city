"""Original v0.5 creature / whistle assets; does not regenerate prior art."""
from pathlib import Path
from PIL import Image, ImageDraw
import random,json
ROOT=Path(__file__).resolve().parents[1];BP=ROOT/'behavior_pack';RP=ROOT/'resource_pack'
def emit(path,ob):
 path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(ob,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def cube(origin,size,uv):return dict(origin=origin,size=size,uv=uv)
def bone(name,pivot,cubes,parent=None):return dict(name=name,pivot=pivot,cubes=cubes,**({'parent':parent} if parent else {}))
def asset(name,jp,en,health,width,height,bones,base,accent,anim):
 ident='lanternmap:'+name; res='lanternmap.'+name
 emit(BP/f'entities/{name}.json',{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':ident,'is_spawnable':False,'is_summonable':True,'properties':{'lanternmap:bonded':{'type':'bool','default':False,'client_sync':True},'lanternmap:alert':{'type':'bool','default':False,'client_sync':True}}},'components':{'minecraft:type_family':{'family':['lanternmap_ecology',name]},'minecraft:health':{'value':health,'max':health},'minecraft:collision_box':{'width':width,'height':height},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.17},'minecraft:movement.basic':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:nameable':{'always_show':False}}}})
 emit(RP/f'models/entity/{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.'+res,'texture_width':128,'texture_height':128,'visible_bounds_width':5,'visible_bounds_height':5,'visible_bounds_offset':[0,1.5,0]},'bones':bones}]})
 rng=random.Random(name);im=Image.new('RGBA',(128,128));pix=im.load()
 for y in range(128):
  for x in range(128):
   v=rng.randint(-12,12);p=accent if ((x//6+y//9)%7==0 or 48<=y<64) else base
   pix[x,y]=tuple(max(0,min(255,q+v)) for q in p)+(255,)
 out=RP/f'textures/entity/{name}.png';out.parent.mkdir(parents=True,exist_ok=True);im.save(out)
 emit(RP/f'animations/{name}.animation.json',{'format_version':'1.8.0','animations':{'animation.'+res+'.idle':{'loop':True,'bones':anim[0]},'animation.'+res+'.move':{'loop':True,'bones':anim[1]},'animation.'+res+'.alert':{'loop':True,'bones':anim[2]}}})
 emit(RP/f'entity/{name}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':ident,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.'+res},'animations':{'idle':'animation.'+res+'.idle','move':'animation.'+res+'.move','alert':'animation.'+res+'.alert'},'scripts':{'animate':['idle',{'move':'query.modified_move_speed > 0.02'},{'alert':"query.property('lanternmap:alert')"}]},'render_controllers':['controller.render.'+res]}}})
 emit(RP/f'render_controllers/{name}.render.json',{'format_version':'1.10.0','render_controllers':{'controller.render.'+res:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
 for lang,txt in [('ja_JP',jp),('en_US',en)]:
  p=RP/f'texts/{lang}.lang'; key=f'entity.{ident}.name=';raw=p.read_text(encoding='utf-8');p.write_text('\n'.join(x for x in raw.splitlines() if not x.startswith(key))+'\n'+key+txt+'\n',encoding='utf-8')
mete=[bone('root',[0,0,0],[]),bone('body',[0,6,0],[cube([-4,3,-5],[8,6,10],[0,0]),cube([-3,9,-3],[6,3,6],[0,48]),cube([-3,6,-9],[6,4,4],[40,0])],'root'),bone('sprout',[0,11,0],[cube([-1,11,-1],[2,6,2],[40,48]),cube([-4,13,-1],[4,2,5],[0,64]),cube([0,14,-4],[5,2,4],[16,64])],'body'),bone('eyes',[0,7,-9],[cube([-2,7,-9],[1,1,1],[60,48]),cube([1,7,-9],[1,1,1],[62,48])],'body')]
for i,(x,z) in enumerate([(-3,-3),(3,-3),(-3,4),(3,4)]):mete.append(bone(f'leg{i}',[x,4,z],[cube([x-1,0,z-1],[2,5,2],[20+i*8,24])],'body'))
asset('mete','芽蹄','Mete',12,.62,.85,mete,(69,115,86),(209,202,111),({'sprout':{'rotation':[0,0,'math.sin(query.anim_time * 120) * 12']}},{f'leg{i}':{'rotation':[f'math.sin(query.anim_time * 550 + {i*180}) * 25',0,0]} for i in range(4)},{'sprout':{'rotation':[0,0,25]}}))
rek=[bone('root',[0,0,0],[]),bone('thorax',[0,20,0],[cube([-9,12,-7],[18,12,16],[0,0]),cube([-5,16,-15],[10,7,8],[40,0]),cube([-2,16,-17],[4,3,3],[56,48])],'root'),bone('jaw',[0,15,-14],[cube([-6,11,-18],[12,4,7],[0,24])],'thorax'),bone('crest',[0,24,1],[cube([-2,24,-4],[4,14,10],[0,48]),cube([-9,24,0],[7,8,3],[20,48]),cube([2,24,0],[7,8,3],[40,48])],'thorax')]
for i,(x,z) in enumerate([(-8,-5),(8,-5),(-8,6),(8,6)]):
 rek.append(bone(f'leg{i}',[x,14,z],[cube([x-2,4,z-2],[4,12,4],[0+i*12,72]),cube([x-3,0,z-4],[6,4,6],[0+i*12,92])],'thorax'))
asset('rekkyu','裂穹','Rekkyu',42,1.36,2.6,rek,(62,45,73),(213,102,68),({'crest':{'rotation':[0,0,'math.sin(query.anim_time * 96) * 6']}},{f'leg{i}':{'rotation':[f'math.sin(query.anim_time * 400 + {i*180}) * 17',0,0]} for i in range(4)},{'jaw':{'rotation':[22,0,0]},'crest':{'rotation':[-9,0,0]}}))

p=BP/'entities/mete.json';v=json.loads(p.read_text(encoding='utf8'));e=v['minecraft:entity'];e['components']['minecraft:interact']={'interactions':[{'cooldown':0.8,'use_item':False,'swing':False,'interact_text':'action.interact.lanternmap.bind_mete','on_interact':{'filters':{'all_of':[{'test':'is_family','subject':'other','value':'player'},{'test':'bool_property','subject':'self','domain':'lanternmap:bonded','value':False}]},'event':'lanternmap:bind_mete','target':'self'}}]};e['events']={'lanternmap:bind_mete':{}};emit(p,v)
p=BP/'entities/rekkyu.json';v=json.loads(p.read_text(encoding='utf8'));ent=v['minecraft:entity'];ent['components']['minecraft:interact']={'interactions':[{'cooldown':1.2,'use_item':False,'swing':True,'interact_text':'action.interact.lanternmap.staff_attack','on_interact':{'filters':{'test':'is_family','subject':'other','value':'player'},'event':'lanternmap:staff_attack','target':'self'}}]};ent['events']={'lanternmap:staff_attack':{}};emit(p,v)
# Separate bonded kokuashi identifier, not handled by the original territorial controller.
bp=json.loads((BP/'entities/kokuashi.json').read_text(encoding='utf-8'))
e=bp['minecraft:entity'];e['description']['identifier']='lanternmap:bond_kokuashi';e['description']['properties']['lanternmap:bonded']={'type':'bool','default':True,'client_sync':True};e['components']['minecraft:type_family']={'family':['lanternmap_ecology','bond_kokuashi']}
emit(BP/'entities/bond_kokuashi.json',bp)
rp=json.loads((RP/'entity/kokuashi.entity.json').read_text(encoding='utf-8'));rp['minecraft:client_entity']['description']['identifier']='lanternmap:bond_kokuashi';emit(RP/'entity/bond_kokuashi.entity.json',rp)
# Reusable crafted binding tool. Craft condition doesn't consume an item during the ledger transaction.
emit(BP/'items/binding_whistle.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:binding_whistle','menu_category':{'category':'equipment'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_binding_whistle'}},'minecraft:max_stack_size':1,'minecraft:display_name':{'value':'item.lanternmap:binding_whistle.name'},'minecraft:interact_button':'笛を使う','lanternmap:use_whistle':{}}}})
emit(BP/'recipes/binding_whistle.json',{'format_version':'1.21.0','minecraft:recipe_shaped':{'description':{'identifier':'lanternmap:binding_whistle'},'tags':['crafting_table'],'pattern':['B','B'],'key':{'B':{'item':'lanternmap:beam'}},'result':{'item':'lanternmap:binding_whistle','count':1},'unlock':{'context':'AlwaysUnlocked'}}})
out=RP/'textures/items/binding_whistle.png';out.parent.mkdir(parents=True,exist_ok=True)
im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
d.line((7,26,24,9),fill=(68,42,36,255),width=7);d.line((7,25,24,8),fill=(172,129,76,255),width=4);d.ellipse((17,2,30,15),fill=(80,151,140,255),outline=(32,75,79,255),width=2);d.ellipse((21,6,26,11),fill=(255,219,113,255));im.save(out)
p=RP/'textures/item_texture.json';v=json.loads(p.read_text(encoding='utf-8')) if p.exists() else {'resource_pack_name':'lanternmap','texture_name':'atlas.items','texture_data':{}}
v['texture_data']['lanternmap_binding_whistle']={'textures':'textures/items/binding_whistle'};emit(p,v)
# Basic original player's weapon; no player-leveled stats. Recipes fit in the 2x2 inventory.
emit(BP/'items/guard_staff.json',{'format_version':'1.21.90','minecraft:item':{'description':{'identifier':'lanternmap:guard_staff','menu_category':{'category':'equipment'}},'components':{'minecraft:icon':{'textures':{'default':'lanternmap_guard_staff'}},'minecraft:max_stack_size':1,'minecraft:display_name':{'value':'item.lanternmap:guard_staff.name'},'minecraft:hand_equipped':True,'minecraft:interact_button':'攻撃','lanternmap:use_staff':{},'minecraft:damage':1,'minecraft:durability':{'max_durability':96}}}})
emit(BP/'recipes/guard_staff.json',{'format_version':'1.21.0','minecraft:recipe_shaped':{'description':{'identifier':'lanternmap:guard_staff'},'tags':['crafting_table'],'pattern':[' B','BB'],'key':{'B':{'item':'lanternmap:beam'}},'result':{'item':'lanternmap:guard_staff','count':1},'unlock':{'context':'AlwaysUnlocked'}}})
out=RP/'textures/items/guard_staff.png';im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
d.line((5,27,25,7),fill=(57,37,27,255),width=7);d.line((5,27,25,7),fill=(151,111,71,255),width=4);d.ellipse((21,2,30,11),fill=(87,110,112,255),outline=(40,54,58,255),width=2);d.line((8,21,12,25),fill=(230,196,92,255),width=2);im.save(out)
v['texture_data']['lanternmap_guard_staff']={'textures':'textures/items/guard_staff'};emit(p,v)

for lang,whistle in [('ja_JP','結び笛'),('en_US','Binding Whistle')]:
 p=RP/f'texts/{lang}.lang';raw=p.read_text(encoding='utf-8');entries={'action.interact.lanternmap.bind_mete=':'捕獲' if lang=='ja_JP' else 'Bind','action.interact.lanternmap.staff_attack=':'攻撃' if lang=='ja_JP' else 'Attack','item.lanternmap:guard_staff.name=':'護身杖' if lang=='ja_JP' else 'Guard Staff','item.lanternmap:binding_whistle.name=':whistle,'entity.lanternmap:bond_kokuashi.name=':'刻脚' if lang=='ja_JP' else 'Kokuashi'}
 p.write_text('\n'.join(x for x in raw.splitlines() if not any(x.startswith(k) for k in entries))+'\n'+'\n'.join(k+v for k,v in entries.items())+'\n',encoding='utf-8')
print('Generated Mete, Rekkyu, bonded Kokuashi, and Binding Whistle')

# Original Mete harvest pose, driven only while the actual bonded helper is at the field.
p=BP/'entities/mete.json';v=json.loads(p.read_text(encoding='utf8'));v['minecraft:entity']['description']['properties']['lanternmap:harvesting']={'type':'bool','default':False,'client_sync':True};emit(p,v)
p=RP/'animations/mete.animation.json';v=json.loads(p.read_text(encoding='utf8'));v['animations']['animation.lanternmap.mete.harvest']={'loop':True,'bones':{'body':{'rotation':['18+math.sin(query.anim_time*260)*12',0,0]},'sprout':{'rotation':[0,0,'math.sin(query.anim_time*260)*18']}}};emit(p,v)
p=RP/'entity/mete.entity.json';v=json.loads(p.read_text(encoding='utf8'));d=v['minecraft:client_entity']['description'];d['animations']['harvest']='animation.lanternmap.mete.harvest';d['scripts']['animate'].append({'harvest':"query.property('lanternmap:harvesting')"});emit(p,v)
