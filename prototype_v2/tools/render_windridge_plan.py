# -*- coding: utf-8 -*-
'''Plan view only, deterministic drawing from generated terrain and actual survey seams.'''
from pathlib import Path
import json,math
from PIL import Image,ImageDraw,ImageFont
r=Path(__file__).resolve().parents[1];s=(r/'behavior_pack/scripts/ground_windridge_plan.js').read_text(encoding='utf8');p=json.loads(s.split('=',1)[1].split(';',1)[0])
x0,z0,x1,z1=p['bounds'];scale=6;margin=55;W=(x1-x0+1)*scale;H=(z1-z0+1)*scale
im=Image.new('RGB',(W+2*margin+275,H+2*margin),(22,31,34));d=ImageDraw.Draw(im)
fontpath=Path('C:/Windows/Fonts/meiryo.ttc');font=ImageFont.truetype(str(fontpath),17) if fontpath.exists() else ImageFont.load_default()
head=ImageFont.truetype(str(fontpath),23) if fontpath.exists() else font
height={(x,z):y for x,z,y in p['height']}
def coord(x,z):return (margin+(x-x0)*scale,margin+(z-z0)*scale)
def pix(x,z):a,b=coord(x,z);return a+scale//2,b+scale//2
for (x,z),y in height.items():
 a,b=coord(x,z);t=(y+60)/14;shade=(height.get((x-1,z),y)-height.get((x+1,z),y)+height.get((x,z-1),y)-height.get((x,z+1),y))*9
 base=(int(87+50*t),int(143-25*t),int(87+20*t));color=tuple(max(0,min(255,v+shade)) for v in base)
 d.rectangle((a,b,a+scale-1,b+scale-1),fill=color)
for path in p['paths']:
 d.line([pix(x,z) for x,z in path],fill=(213,181,114),width=8,joint='curve')
for x,z in p['trees']:
 a,b=pix(x,z);d.ellipse((a-7,b-7,a+7,b+7),fill=(37,90,64),outline=(49,107,74),width=1)
for x,z in p['rocks']:
 a,b=pix(x,z);d.polygon([(a-4,b-3),(a+1,b-5),(a+5,b),(a+1,b+4),(a-5,b+2)],fill=(95,94,85))
for x,z in p['flowers']:
 a,b=pix(x,z);d.ellipse((a-1,b-1,a+1,b+1),fill=(238,198,117))
for label,xa,ya,za,xb,yb,zb in p['landmarks']:
 a,b=coord(xa,za);c,e=coord(xb+1,zb+1);d.rectangle((a,b,c,e),outline=(246,224,167),width=2,fill=(116,110,99))
for slot in p['slots']:
 x,y,z=slot['spawn'];a,b=pix(x,z);d.ellipse((a-4,b-4,a+4,b+4),fill=(238,208,149),outline=(60,46,27))
for z,lab in [(-336,'北の森・北道'),(-251,'北の森・谷道')]:
 a,b=pix(334,z);d.line((a-28,b,a,b),fill=(236,204,141),width=3);d.polygon([(a-27,b),(a-17,b-5),(a-17,b+5)],fill=(236,204,141))
d.text((margin,12),'風切りの丘｜地形計画図',font=head,fill=(235,233,216))
for v,lab in [(p['marker'],'見張り台'),(p['cache'],'岩屋の宝箱')]:
 x,y,z=v;a,b=pix(x,z);d.ellipse((a-6,b-6,a+6,b+6),fill=(244,210,111),outline=(31,35,30),width=2)
 d.line((a,b,a+28,b-16),fill=(255,247,223),width=1);d.text((a+30,b-24),lab,font=font,fill=(255,247,223),stroke_width=2,stroke_fill=(39,50,38))
legend=margin+W+25;d.text((legend,margin),'北 ↑',font=head,fill=(229,233,218))
for i,(lab,col) in enumerate([('曲がりくねった道',(213,181,114)),('群落',(37,90,64)),('岩と露頭',(95,94,85)),('草花',(238,198,117)),('カザシカの生息点',(238,208,149)),('発見と宝箱',(244,210,111))]):
 y=margin+55+i*37;d.rectangle((legend,y+2,legend+14,y+16),fill=col);d.text((legend+25,y),lab,font=font,fill=(226,231,223))
d.text((legend,margin+300),'高さ -60〜-46\n10,240地表区画\n2つの森との接続路\n地形計画に基づく図\n実機の画面ではありません',font=font,fill=(203,215,207),spacing=10)
im.save(r/'docs/windridge_plan_v1180.png')
