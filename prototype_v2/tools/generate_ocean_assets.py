# Original deep-water alien: a giant three-tailed glider with asymmetrical luminescent fins.
from pathlib import Path
from generate_assets import BP,RP,Art,emit,bone,cube
import random,math,wave,struct,json
N='lanternmap:';name='abyss_glider';res=N+name
# Bounding box smaller than animated silhouette: 4.4 x 3.2 blocks; original model over 10 blocks across the long axis.
def c(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(24,24) if uv==(165,166) else (64,64))
bs=[bone('root',[0,0,0],[]),bone('body',[0,24,0],[c([-20,8,-38],[40,28,68]),c([-13,13,-54],[26,22,20]),c([-15,23,-61],[30,10,16]),c([-16,32,-24],[32,6,33])],'root'),bone('jaw',[0,13,-44],[c([-15,5,-62],[30,7,21]),*[c([i,12,-62],[3,5,4],(165,166)) for i in (-12,-6,0,6,12)]],'body'),bone('upper_teeth',[0,24,-48],[*[c([i,18,-61],[3,5,4],(165,166)) for i in (-12,-6,0,6,12)]],'body'),bone('eyes',[0,25,-46],[c([-16,25,-49],[6,5,8],(165,166)),c([10,25,-49],[6,5,8],(165,166)),c([-5,32,-48],[10,4,5],(165,166))],'body')]
for sign,label in [(-1,'left'),(1,'right')]:
 x=0 if sign==1 else -62
 bs.append(bone('fin_'+label,[sign*18,21,-8],[c([x,19,-17],[62,4,34],(0,80)),c([x+(30 if sign==1 else 0),16,-2],[32,5,28],(0,120)),c([x+(48 if sign==1 else 0),17,5],[14,3,16],(165,166))],'body'))
bs.append(bone('tail1',[0,23,25],[c([-13,13,25],[26,18,40],(0,80))],'body'))
bs.append(bone('tail2',[0,22,61],[c([-8,15,61],[16,14,32],(0,120)),c([-31,19,86],[62,4,17],(0,150))],'tail1'))
bs.append(bone('tail3',[0,21,93],[c([-4,17,93],[8,9,25],(0,120)),c([-23,19,110],[46,4,13],(165,166))],'tail2'))
geo={'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.lanternmap.'+name,'texture_width':256,'texture_height':256,'visible_bounds_width':19,'visible_bounds_height':9,'visible_bounds_offset':[0,1.5,1]},'bones':bs}]}
emit(RP/'models/entity'/f'{name}.geo.json',geo)
# Subtle dark teal plates, opaline ridges and bright golden sensory bands, no copied creature assets.
a=Art(256,256);rng=random.Random(name)
for y in range(256):
 for x in range(256):
  v=rng.randint(-9,9);base=(37,65,79) if (x//11+y//12)%5 else (63,99,110)
  if 165<=x<=235 and 166<=y<=220:base=(190,225,159) if (x//4+y//4)%4 else (248,233,118)
  elif (x+int(6*math.sin(y*.09)))%31<3:base=(88,148,150)
  a.px(x,y,tuple(max(0,min(255,k+v)) for k in base))
a.save(RP/'textures/entity'/f'{name}.png')
bp={'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':res,'is_spawnable':False,'is_summonable':True,'properties':{'lanternmap:alert':{'type':'bool','default':False,'client_sync':True},'lanternmap:windup':{'type':'bool','default':False,'client_sync':True},'lanternmap:attack_phase':{'type':'int','range':[0,4],'default':0,'client_sync':True}}},'components':{'minecraft:type_family':{'family':['lanternmap_abyss',name]},'minecraft:health':{'value':120,'max':120},'minecraft:collision_box':{'width':4.4,'height':3.2},'minecraft:physics':{'has_gravity':False,'has_collision':True},'minecraft:movement':{'value':0.2},'minecraft:movement.basic':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:persistent':{},'minecraft:knockback_resistance':{'value':1},'minecraft:breathable':{'breathes_air':True,'breathes_water':True,'total_supply':15,'suffocate_time':0},'minecraft:nameable':{'always_show':False}}}}
emit(BP/'entities'/f'{name}.json',bp)
prefix='animation.lanternmap.'+name+'.'
anim={'format_version':'1.8.0','animations':{
 prefix+'swim':{'loop':True,'bones':{'body':{'rotation':[0,0,'math.sin(query.anim_time*65)*3']},'fin_left':{'rotation':[0,0,'math.sin(query.anim_time*105)*16']},'fin_right':{'rotation':[0,0,'-math.sin(query.anim_time*105)*16']},'tail1':{'rotation':[0,'math.sin(query.anim_time*125)*16',0]},'tail2':{'rotation':[0,'math.sin(query.anim_time*125-50)*22',0]},'tail3':{'rotation':[0,'math.sin(query.anim_time*125-95)*28',0]}}},
 prefix+'bite_open':{'loop':True,'bones':{'jaw':{'rotation':[-48,0,0]},'body':{'rotation':[-5,0,0]}}},
 prefix+'bite_snap':{'loop':True,'bones':{'jaw':{'rotation':[6,0,0]},'body':{'rotation':[4,0,0],'position':[0,0,-10]}}},
 prefix+'tail_coil':{'loop':True,'bones':{'tail1':{'rotation':[0,-34,0]},'tail2':{'rotation':[0,-32,0]},'tail3':{'rotation':[0,-30,0]}}},
 prefix+'tail_swipe':{'animation_length':.3,'loop':True,'bones':{'tail1':{'rotation':{'0.0':[0,-30,0],'0.12':[0,15,0],'0.28':[0,38,0]}},'tail2':{'rotation':{'0.0':[0,-26,0],'0.12':[0,24,0],'0.28':[0,32,0]}},'tail3':{'rotation':{'0.0':[0,-22,0],'0.12':[0,33,0],'0.28':[0,29,0]}}}}
}}
emit(RP/'animations'/f'{name}.animation.json',anim)
moves=('bite_open','bite_snap','tail_coil','tail_swipe')
emit(RP/'entity'/f'{name}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':res,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{k:prefix+k for k in ('swim',*moves)},'scripts':{'animate':[{'swim':"query.property('lanternmap:attack_phase') == 0"},*[{k:f"query.property('lanternmap:attack_phase') == {i+1}"} for i,k in enumerate(moves)]]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/f'{name}.render.json',{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,value in [('ja_JP','潮裂の巨影'),('en_US','Abyss Glider')]:
 p=RP/'texts'/f'{lang}.lang';rows=p.read_text(encoding='utf8').splitlines();key='entity.'+res+'.name=';rows=[x for x in rows if not x.startswith(key)];rows.append(key+value);p.write_text('\n'.join(rows)+'\n',encoding='utf8')
# Original nonmusical alert sound design: filtered noise, short gliding low resonances and transient.
# Bedrock supports WAV: https://learn.microsoft.com/en-us/minecraft/creator/documents/introductiontosound
root=RP/'sounds/lanternmap';root.mkdir(parents=True,exist_ok=True)
for k,dur in [('abyss_call',3.2),('abyss_windup',1.1),('current',1.5)]:
 sr=22050;out=[];rng=random.Random(k);low=0.;phase=0.
 for i in range(int(sr*dur)):
  t=i/sr;u=t/dur;env=min(1,u*10,(1-u)*5);low=low*.96+rng.uniform(-1,1)*.04;freq=62-24*u+7*math.sin(t*5);phase+=freq*math.tau/sr
  if k=='abyss_call':v=env*(.34*math.sin(phase)+.12*math.sin(phase*1.91)+.22*low)
  elif k=='abyss_windup':v=env*(.3*math.sin(phase*2.1)+.16*math.sin(phase*3.32)+.32*low)
  else:v=env*(.48*low+.06*math.sin(phase))
  out.append(struct.pack('<h',int(max(-.8,min(.8,v))*32767)))
 with wave.open(str(root/(k+'.wav')),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(b''.join(out))
emit(RP/'sounds/sound_definitions.json',{'format_version':'1.14.0','sound_definitions':{'lanternmap.'+k:{'category':'hostile' if k!='current' else 'ambient','sounds':[{'name':'sounds/lanternmap/'+k,'stream':False}]} for k in ('abyss_call','abyss_windup','current')}})
print('Generated original Abyss Glider and three nonmusical cues')

# Original land sentinel: towering ivory-black stone stalker with layered antlers.
name='outer_stalker';res=N+name
def oc(o,s,uv=(0,0)):return cube(o,s,uv,uvsize=(16,16) if uv==(88,88) else (32,32))
bones=[bone('root',[0,0,0],[]),bone('body',[0,28,0],[oc([-8,17,-7],[16,22,14]),oc([-5,38,-5],[10,10,10]),oc([-3,46,-4],[6,8,8]),oc([-7,41,-7],[4,4,4],(88,88)),oc([3,41,-7],[4,4,4],(88,88))],'root')]
for i,x in enumerate((-8,8)):
 label='arm'+str(i);bones.append(bone(label,[x,36,0],[oc([x-3,17,-3],[6,19,6]),oc([x-4,9,-5],[8,10,8]),oc([x-4,8,-7],[3,7,4],(88,88))],'body'));bones.append(bone('leg'+str(i),[x/2,18,0],[oc([x/2-3,3,-3],[6,16,6]),oc([x/2-4,0,-6],[8,4,10])],'root'))
for x in [-7,7]:bones.append(bone('crown_'+str(abs(x))+'_'+('l' if x<0 else 'r'),[x,46,0],[oc([x-2,40,0],[4,15,4]),oc([x-5,49,-3],[10,4,6],(88,88))],'body'))
emit(RP/'models/entity'/f'{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':'geometry.lanternmap.'+name,'texture_width':128,'texture_height':128,'visible_bounds_width':6,'visible_bounds_height':5,'visible_bounds_offset':[0,1.8,0]},'bones':bones}]})
art=Art(128,128);rng=random.Random(name)
for y in range(128):
 for x in range(128):
  v=rng.randint(-10,10);col=(40,42,47) if (x//6+y//9)%4 else (175,173,155)
  if 88<=x<=104 and 88<=y<=104:col=(222,246,192)
  art.px(x,y,tuple(max(0,min(255,k+v)) for k in col))
art.save(RP/'textures/entity'/f'{name}.png')
emit(BP/'entities'/f'{name}.json',{'format_version':'1.21.0','minecraft:entity':{'description':{'identifier':res,'is_spawnable':False,'is_summonable':True,'properties':{'lanternmap:windup':{'type':'bool','default':False,'client_sync':True},'lanternmap:fading':{'type':'bool','default':False,'client_sync':True}}},'components':{'minecraft:type_family':{'family':['lanternmap_outer',name]},'minecraft:health':{'value':180,'max':180},'minecraft:collision_box':{'width':1.0,'height':3.35},'minecraft:physics':{'has_gravity':True,'has_collision':True},'minecraft:movement':{'value':.23},'minecraft:movement.basic':{},'minecraft:pushable':{'is_pushable':False,'is_pushable_by_piston':False},'minecraft:knockback_resistance':{'value':1},'minecraft:nameable':{'always_show':False}}}})
emit(RP/'animations'/f'{name}.animation.json',{'format_version':'1.8.0','animations':{'animation.lanternmap.'+name+'.walk':{'loop':True,'bones':{('leg'+str(i)):{'rotation':[f'math.sin(query.anim_time*500+{i*180})*25',0,0]} for i in range(2)}},'animation.lanternmap.'+name+'.windup':{'loop':True,'bones':{'arm0':{'rotation':[-95,0,0]},'arm1':{'rotation':[-95,0,0]}}},'animation.lanternmap.'+name+'.fade':{'loop':True,'bones':{'root':{'scale':[.45,.45,.45]}}}}})
emit(RP/'entity'/f'{name}.entity.json',{'format_version':'1.10.0','minecraft:client_entity':{'description':{'identifier':res,'materials':{'default':'entity_alphatest'},'textures':{'default':'textures/entity/'+name},'geometry':{'default':'geometry.lanternmap.'+name},'animations':{t:'animation.lanternmap.'+name+'.'+t for t in ('walk','windup','fade')},'scripts':{'animate':[{'walk':'query.modified_move_speed > 0.02'},{'windup':"query.property('lanternmap:windup')"},{'fade':"query.property('lanternmap:fading')"}]},'render_controllers':['controller.render.lanternmap.'+name]}}})
emit(RP/'render_controllers'/f'{name}.render.json',{'format_version':'1.10.0','render_controllers':{'controller.render.lanternmap.'+name:{'geometry':'Geometry.default','materials':[{'*':'Material.default'}],'textures':['Texture.default']}}})
for lang,value in [('ja_JP','白殻の追手'),('en_US','White Husk Stalker')]:
 path=RP/'texts'/f'{lang}.lang';rows=path.read_text(encoding='utf8').splitlines();key='entity.'+res+'.name=';rows=[x for x in rows if not x.startswith(key)];rows.append(key+value);path.write_text('\n'.join(rows)+'\n',encoding='utf8')
print('Generated original outer sentinel')
