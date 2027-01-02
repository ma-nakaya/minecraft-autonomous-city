# -*- coding: utf-8 -*-
import json,re
from pathlib import Path
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parents[1]; bp=R/'behavior_pack'; rp=R/'resource_pack'
def dump(p,obj): p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
item=json.loads((bp/'items/traveler_map.json').read_text(encoding='utf8'));obj=item['minecraft:item'];obj['description']['identifier']='lanternmap:field_bag';c=obj['components'];c['minecraft:icon']['textures']['default']='lanternmap_field_bag';c['minecraft:display_name']['value']='item.lanternmap:field_bag.name';c['minecraft:interact_button']='バッグを開く';del c['lanternmap:open_traveler_map'];c['lanternmap:open_field_bag']={};dump(bp/'items/field_bag.json',item)
im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im);d.rectangle((5,1,10,3),fill='#6f492d');d.rectangle((6,2,9,3),fill='#daaf72');d.polygon([(3,4),(12,4),(14,7),(14,13),(12,15),(3,15),(1,13),(1,7)],fill='#482e22');d.rectangle((3,5,12,13),fill='#9e6b40');d.rectangle((3,5,12,8),fill='#c78f55');d.rectangle((4,6,5,13),fill='#6d4831');d.rectangle((10,6,11,13),fill='#6d4831');d.rectangle((6,8,9,10),fill='#eec77c');d.rectangle((7,9,8,10),fill='#514033');d.rectangle((6,12,9,13),fill='#684933');im.save(rp/'textures/items/field_bag.png')
p=rp/'textures/item_texture.json';icons=json.loads(p.read_text(encoding='utf8'));icons['texture_data']['lanternmap_field_bag']={'textures':'textures/items/field_bag'};dump(p,icons)
for lang,label in [('ja_JP','旅のバッグ'),('en_US','Traveler Bag')]:
 p=rp/f'texts/{lang}.lang';s=p.read_text(encoding='utf8');s='\n'.join(l for l in s.splitlines() if not l.startswith('item.lanternmap:field_bag.name='));p.write_text(s+'\nitem.lanternmap:field_bag.name='+label+'\n',encoding='utf8')
p=rp/'texts/ja_JP.lang';labels={}
for line in p.read_text(encoding='utf8').splitlines():
 m=re.match(r'(?:item|tile)\.(lanternmap:[^=]+?)\.name=(.*)',line)
 if m:labels[m[1]]=m[2]
labels.update({'minecraft:bow':'弓','minecraft:arrow':'矢','minecraft:cobblestone':'丸石','minecraft:bread':'パン','minecraft:apple':'リンゴ','minecraft:shield':'盾','minecraft:iron_sword':'鉄の剣','minecraft:wooden_sword':'木の剣','minecraft:stone_sword':'石の剣'})
item_icons={}
for f in (bp/'items').glob('*.json'):
 try:
  o=json.loads(f.read_text(encoding='utf8'))['minecraft:item'];id=o['description']['identifier'];i=o.get('components',{}).get('minecraft:icon',{});k=i if isinstance(i,str) else i.get('textures',{}).get('default');path=icons['texture_data'].get(k,{}).get('textures')
  if isinstance(path,str) and (rp/(path+'.png')).exists():item_icons[id]=path
 except (KeyError,TypeError,AttributeError):pass
(bp/'scripts/bag_labels.js').write_text('export const BAG_LABELS='+json.dumps(labels,ensure_ascii=False,separators=(',',':'))+';\nexport const BAG_ICONS='+json.dumps(item_icons,separators=(',',':'))+';\n',encoding='utf8')
