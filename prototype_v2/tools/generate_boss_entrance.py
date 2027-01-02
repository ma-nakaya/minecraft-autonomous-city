from pathlib import Path
import json
R=Path(__file__).resolve().parents[1];B=R/'behavior_pack';F=R/'resource_pack'
def write(p,o):p.write_text(json.dumps(o,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
animations={
 'hollow_warden':{'animation_length':2,'loop':False,'override_previous_animation':True,'bones':{
  'root':{'position':{'0.0':[0,-4,0],'0.55':[0,-3,0],'1.3':[0,0,0],'2.0':[0,0,0]}},
  'body':{'rotation':{'0.0':[36,0,0],'0.6':[30,0,0],'1.4':[-3,0,0],'2.0':[0,0,0]}},
  'head':{'rotation':{'0.0':[-26,0,0],'0.8':[-25,0,0],'1.6':[7,0,0],'2.0':[0,0,0]}},
  'arm_l':{'rotation':{'0.0':[-55,0,-22],'0.7':[-30,0,-40],'1.5':[-8,0,-8],'2.0':[0,0,0]}},
  'arm_r':{'rotation':{'0.0':[-55,0,22],'0.7':[-30,0,40],'1.5':[-8,0,8],'2.0':[0,0,0]}}
 }},
 'final_regent':{'animation_length':2.2,'loop':False,'override_previous_animation':True,'bones':{
  'root':{'position':{'0.0':[0,-9,0],'0.45':[0,-6,0],'1.2':[0,2,0],'1.8':[0,.5,0],'2.2':[0,0,0]},'scale':{'0.0':[.45,.45,.45],'0.45':[.7,.7,.7],'1.2':[1.05,1.05,1.05],'2.2':[1,1,1]}},
  'body':{'rotation':{'0.0':[0,0,0],'0.5':[12,0,0],'1.2':[-8,0,0],'2.2':[0,0,0]}},
  'head':{'rotation':{'0.0':[24,0,0],'0.8':[16,0,0],'1.5':[-10,0,0],'2.2':[0,0,0]}},
  'arm_l':{'rotation':{'0.0':[-15,0,32],'0.6':[-35,0,15],'1.2':[-40,0,-65],'2.2':[0,0,0]}},
  'arm_r':{'rotation':{'0.0':[-15,0,-32],'0.6':[-35,0,-15],'1.2':[-40,0,65],'2.2':[0,0,0]}},
  'mantle':{'rotation':{'0.0':[10,0,0],'0.7':[20,0,0],'1.4':[-25,0,0],'2.2':[0,0,0]}}
 }}
}
for entity,a in animations.items():
 p=B/'entities'/f'{entity}.json';j=json.loads(p.read_text(encoding='utf8'));j['minecraft:entity']['description']['properties']['lanternmap:emerging']={'type':'bool','default':False,'client_sync':True};write(p,j)
 p=F/'entity'/f'{entity}.entity.json';j=json.loads(p.read_text(encoding='utf8'));d=j['minecraft:client_entity']['description'];n='animation.lanternmap.'+entity+'.entrance';d['animations']['entrance']=n
 cond="query.property('lanternmap:emerging')";out=[]
 for v in d['scripts']['animate']:
  if v=='entrance' or isinstance(v,dict) and 'entrance' in v:continue
  if isinstance(v,str):out.append({v:'!'+cond})
  else:
   for k,value in v.items():
    needle=' && !'+cond
    if value!='!'+cond and needle not in value:
     # Existing generator rewrites base; make repeat generation idempotent.
     v[k]='('+value+')'+needle
   out.append(v)
 out.append({'entrance':cond});d['scripts']['animate']=out;write(p,j)
 write(F/'animations'/f'{entity}.entrance.animation.json',{'format_version':'1.8.0','animations':{n:a}})
print('Original boss entrance animations: crouched warden and rising regent, synchronized property')
