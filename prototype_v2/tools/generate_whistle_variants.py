from pathlib import Path
import json,copy
from PIL import Image,ImageDraw
r=Path(__file__).resolve().parents[1];bp=r/'behavior_pack';rp=r/'resource_pack'
def emit(p,v):
 p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
base=json.loads((bp/'items/binding_whistle.json').read_text(encoding='utf-8'))
atlas=rp/'textures/item_texture.json';a=json.loads(atlas.read_text(encoding='utf-8'))
variants=[
 ('guard_whistle','守りの笛','Ward Whistle',['beam','beam','material_pipe_shell','material_pipe_shell'],(91,135,188),(217,190,114),'shield'),
 ('life_whistle','癒やしの笛','Mending Whistle',['beam','beam','material_resin','material_crystal'],(167,111,152),(115,215,172),'petal')]
for name,ja,en,ingredients,color,accent,shape in variants:
 ident='lanternmap:'+name;icon='lanternmap_'+name
 item=copy.deepcopy(base);x=item['minecraft:item'];x['description']['identifier']=ident;x['components']['minecraft:icon']['textures']['default']=icon;x['components']['minecraft:display_name']['value']='item.'+ident+'.name'
 emit(bp/('items/'+name+'.json'),item)
 emit(bp/('recipes/'+name+'.json'),{'format_version':'1.21.0','minecraft:recipe_shapeless':{'description':{'identifier':ident},'tags':['crafting_table'],'ingredients':[{'item':'lanternmap:'+v} for v in ingredients],'result':{'item':ident,'count':1},'unlock':{'context':'AlwaysUnlocked'}}})
 im=Image.new('RGBA',(32,32));d=ImageDraw.Draw(im)
 d.line((6,26,22,10),fill=(59,42,43,255),width=8);d.line((6,25,22,9),fill=(156,111,75,255),width=4)
 if shape=='shield':
  d.polygon([(16,3),(29,3),(30,13),(23,19),(15,12)],fill=color,outline=(34,50,72));d.line((22,5,22,15),fill=accent,width=2);d.line((18,9,27,9),fill=accent,width=2)
 else:
  d.ellipse((16,2,29,16),fill=color,outline=(76,40,69),width=2);d.ellipse((21,4,26,13),fill=accent);d.ellipse((18,7,28,10),fill=accent);d.ellipse((21,7,25,11),fill=(248,229,140))
 im.save(rp/('textures/items/'+name+'.png'));a['texture_data'][icon]={'textures':'textures/items/'+name}
 for lang,label in [('ja_JP',ja),('en_US',en)]:
  p=rp/('texts/'+lang+'.lang');key='item.'+ident+'.name='
  lines=[v for v in p.read_text(encoding='utf-8').splitlines() if not v.startswith(key)]
  p.write_text('\n'.join(lines+[key+label])+'\n',encoding='utf-8')
emit(atlas,a)

