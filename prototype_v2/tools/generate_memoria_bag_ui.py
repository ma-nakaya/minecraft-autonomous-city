from pathlib import Path
from PIL import Image,ImageDraw
import json
R=Path(__file__).resolve().parents[1]/'resource_pack'
out=R/'textures/ui/memoria/bag';out.mkdir(parents=True,exist_ok=True)
gold=(231,188,104,255);light=(244,231,188,255);teal=(61,161,153,255);red=(195,72,72,255);blue=(91,151,191,255);dark=(26,39,51,255)
def icon(name,draw):
 im=Image.new('RGBA',(32,32),(0,0,0,0));p=ImageDraw.Draw(im);p.rounded_rectangle((1,1,30,30),radius=5,fill=dark,outline=(164,131,78,255),width=1);draw(p);im.save(out/(name+'.png'))
def sword(p):
 p.polygon([(24,5),(26,7),(14,19),(11,16)],fill=light);p.line((9,14,16,21),fill=gold,width=3);p.line((12,19,7,24),fill=blue,width=3)
def berry(p):
 p.ellipse((6,12,18,24),fill=red);p.ellipse((14,10,26,23),fill=(218,104,87,255));p.line((15,12,18,5),fill=teal,width=3);p.polygon([(17,7),(26,5),(22,12)],fill=teal)
def ore(p):p.polygon([(16,5),(25,13),(23,23),(16,28),(7,21),(7,13)],fill=teal,outline=gold);p.line((16,5,16,28),fill=light,width=1);p.line((7,13,25,13),fill=light,width=1)
def mapicon(p):
 p.polygon([(5,8),(12,5),(20,8),(27,5),(27,23),(20,26),(12,23),(5,26)],fill=gold);p.line((12,5,12,23,20,26,20,8),fill=(121,87,53,255),width=1);p.line((8,19,16,12,23,15),fill=teal,width=2)
def bag(p):
 p.rounded_rectangle((7,10,25,27),radius=4,fill=(141,100,68,255),outline=gold);p.arc((11,4,21,14),180,360,fill=gold,width=2);p.rectangle((11,16,21,23),fill=(174,137,79,255),outline=light)
def armor(p):
 p.polygon([(7,8),(12,5),(16,10),(20,5),(25,8),(28,15),(23,17),(22,27),(10,27),(9,17),(4,15)],fill=blue,outline=gold);p.line((16,11,16,25),fill=light,width=2)
def settings(p):
 p.ellipse((7,7,25,25),fill=blue,outline=gold,width=2);p.ellipse((12,12,20,20),fill=dark,outline=light);p.line((16,4,16,8),fill=gold,width=3);p.line((16,24,16,28),fill=gold,width=3);p.line((4,16,8,16),fill=gold,width=3);p.line((24,16,28,16),fill=gold,width=3)
def close(p):p.line((8,8,24,24),fill=light,width=3);p.line((24,8,8,24),fill=light,width=3)
for name,fn in [('combat',sword),('food',berry),('material',ore),('quest',mapicon),('other',bag),('equipment',armor),('settings',settings),('close',close)]:icon(name,fn)
im=Image.new('RGBA',(248,48),(0,0,0,0));p=ImageDraw.Draw(im);p.rounded_rectangle((1,1,246,46),radius=7,fill=(17,33,46,255),outline=gold,width=2);p.rounded_rectangle((5,5,242,42),radius=4,outline=teal,width=1);p.line((47,7,47,40),fill=gold,width=1);im.alpha_composite(Image.open(out/'other.png'),(8,8));im.save(out/'header.png')
# Only append an optional decorative header to the standard ActionForm. All
# native buttons, scroll, click mapping, close and ordinary forms stay intact.
marker="((#title_text = '旅のバッグ [M]') or (#title_text = '装備 [M]'))"
header={'type':'image','texture':'textures/ui/memoria/bag/header','size':[216,42],'anchor_from':'top_middle','anchor_to':'top_middle','localize':False,'bindings':[{'binding_name':'#title_text','binding_type':'global'},{'binding_type':'view','source_property_name':marker,'target_property_name':'#visible'}],'controls':[{'wordmark':{'type':'label','text':'MEMORIA','color':[1,.88,.63],'shadow':True,'font_scale_factor':1.2,'anchor_from':'top_left','anchor_to':'top_left','offset':[49,5]}},{'name':{'type':'label','text':'#text','localize':False,'color':[.65,.88,.86],'anchor_from':'top_left','anchor_to':'top_left','offset':[49,24],'bindings':[{'binding_name':'#title_text','binding_name_override':'#text'}]}}]}
j={'namespace':'server_form','long_form_scrolling_content':{'modifications':[{'array_name':'controls','operation':'insert_front','value':{'memoria_optional_bag_header@server_form.memoria_optional_bag_header':{}}}]},'memoria_optional_bag_header':header}
(R/'ui/server_form.json').write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('Original eight bag category icons and optional form header')
