"""Original Kayeri residents, separate identity family with two palettes."""
from generate_assets import BP, RP, emit, resident_texture
from PIL import Image
import json
def load(p):return json.loads(p.read_text(encoding='utf8'))
for i,(source,col) in enumerate([(5,(133,74,91)),(6,(67,109,150))]):
    resident_texture(source)
    im=Image.open(RP/'textures/entity'/f'resident_{source}.png').convert('RGBA')
    for x0,y0 in [(0,0),(0,16),(80,0),(80,16)]:
        for y in range(y0,y0+16):
            for x in range(x0,x0+16):
                r,g,b,a=im.getpixel((x,y));d=(r+g+b)//3-95
                im.putpixel((x,y),tuple(max(0,min(255,c+d)) for c in col)+(a,))
    im.save(RP/'textures/entity'/f'kayeri_{i}.png')
n='lanternmap:kayeri_resident'
e=load(BP/'entities/village_resident.json');en=e['minecraft:entity'];en['description']['identifier']=n;en['components']['minecraft:type_family']={'family':['lanternmap_kayeri_resident']}
en['components']['minecraft:interact']['interactions'][0]['swing']=True
en['description']['properties']['lanternmap:talk_request']={'type':'bool','default':False,'client_sync':False}
en['events']['lanternmap:talk']={'set_property':{'lanternmap:talk_request':True}}
emit(BP/'entities/kayeri_resident.json',e)
e=load(RP/'entity/village_resident.entity.json');d=e['minecraft:client_entity']['description'];d['identifier']=n;d['textures']={'skin0':'textures/entity/kayeri_0','skin1':'textures/entity/kayeri_1'};emit(RP/'entity/kayeri_resident.entity.json',e)
for lang,name in [('ja_JP','カエリの里の住民'),('en_US','Kayeri resident')]:
 p=RP/'texts'/f'{lang}.lang';key='entity.'+n+'.name';rows=[s for s in p.read_text(encoding='utf8').splitlines() if s.split('=',1)[0]!=key];p.write_text('\n'.join(rows+[key+'='+name])+'\n',encoding='utf8')
