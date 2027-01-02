import json
from pathlib import Path
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1]/'resource_pack'
f=R/'ui/hud_screen.json';j=json.loads(f.read_text(encoding='utf8'))
markers=['MemoriaBattleHUD_v1_'+str(i) for i in range(13)]
def visible(expr):return [{'binding_name':'#hud_subtitle_text_string','binding_type':'global'},{'binding_type':'view','source_property_name':expr,'target_property_name':'#visible'}]
def is_marker(m):return "(#hud_subtitle_text_string = '"+m+"')"
any_rich='('+' or '.join(map(is_marker,markers))+')'
# Original Memoria colors: deep slate, brass, and a warm threat meter.
d=R/'textures/ui/memoria';d.mkdir(parents=True,exist_ok=True)
frame=Image.new('RGBA',(256,48),(0,0,0,0));p=ImageDraw.Draw(frame)
p.rounded_rectangle((2,2,253,45),radius=7,fill=(12,22,34,235),outline=(155,121,65,255),width=2)
p.rounded_rectangle((5,5,250,42),radius=4,outline=(50,98,102,255),width=1)
for x in [4,251]:
 for y in [4,43]:p.polygon([(x,y-2),(x+2,y),(x,y+2),(x-2,y)],fill=(236,194,111,255))
frame.save(d/'battle_frame.png')
for n in range(13):
 im=Image.new('RGBA',(256,16),(0,0,0,0));p=ImageDraw.Draw(im)
 p.rounded_rectangle((0,0,255,15),radius=3,fill=(25,20,28,255),outline=(124,96,68,255),width=1)
 for i in range(12):
  x=4+i*21;fill=(198,65,61,255) if n>3 else (235,120,56,255)
  p.rectangle((x,3,x+18,12),fill=fill if i<n else (57,42,47,255))
  if i<n:p.line((x,3,x+18,3),fill=(255,165,113,255),width=1)
 im.save(d/('battle_hp_'+str(n)+'.png'))
mods=j['root_panel']['modifications'];name='memoria_battle@hud.memoria_battle_panel'
if not any(name in x.get('value',{}) for x in mods):mods.append({'array_name':'controls','operation':'insert_back','value':{name:{}}})
panel={'type':'image','texture':'textures/ui/memoria/battle_frame','size':[220,37],'anchor_from':'top_middle','anchor_to':'top_middle','offset':[0,25],'layer':21,'bindings':visible(any_rich),'controls':[]}
panel['controls'].append({'heading':{'type':'label','size':[208,16],'anchor_from':'top_middle','anchor_to':'top_middle','offset':[0,3],'font_scale_factor':0.8,'localize':False,'text':'#text','text_alignment':'center','shadow':True,'color':[1,.93,.76],'bindings':[{'binding_name':'#hud_title_text_string','binding_name_override':'#text','binding_type':'global'}]}})
for n,m in enumerate(markers):
 panel['controls'].append({'health_'+str(n):{'type':'image','texture':'textures/ui/memoria/battle_hp_'+str(n),'size':[192,9],'anchor_from':'bottom_middle','anchor_to':'bottom_middle','offset':[0,-5],'bindings':visible(is_marker(m))}})
j['memoria_battle_panel']=panel
normal="((not (#hud_subtitle_text_string = 'LanternMapHUD_v1')) and (not "+any_rich+"))"
for k in ['hud_title_text/title_frame/title','hud_title_text/subtitle_frame/subtitle']:
 j[k]['modifications'][0]['value'][1]['source_property_name']=normal
f.write_text(json.dumps(j,ensure_ascii=False,indent=2)+chr(10),encoding='utf8')
print('Original Memoria battle frame and 13 health gauges')
