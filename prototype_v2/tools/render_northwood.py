# -*- coding: utf-8 -*-
"""Render the actual generated woodland plan, not an in-game screenshot."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json,os
r=Path(__file__).resolve().parents[1]
p=json.loads((r/'behavior_pack/scripts/ground_northwood_plan.js').read_text(encoding='utf8').split('=',1)[1].split(';',1)[0])
fontpath=next(x for x in [os.environ.get('LANTERNMAP_JP_FONT'),r'C:\Windows\Fonts\YuGothM.ttc',r'C:\Windows\Fonts\meiryo.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'] if x and Path(x).exists())
f=ImageFont.truetype(fontpath,19);big=ImageFont.truetype(fontpath,30);small=ImageFont.truetype(fontpath,16)
im=Image.new('RGB',(1060,950),(237,231,210));d=ImageDraw.Draw(im);ox,oy,scale=27,75,6
def xy(x,z):return ox+(x-206)*scale,oy+(z+352)*scale
wet=set(map(tuple,p['lake']));trail=set(tuple(q) for a in p['paths'] for q in a)
for x,z,y in p['height']:
 xx,zz=xy(x,z);v=y+60;col=(97+v*6,142+v*4,87+v*4)
 if (x,z) in wet:col=(66,142,165)
 d.rectangle((xx,zz,xx+scale-1,zz+scale-1),fill=col)
for path in p['paths']:
 d.line([xy(*q) for q in path],fill=(201,185,146),width=15)
for x,z in p['trees']:
 xx,zz=xy(x,z);d.ellipse((xx-12,zz-12,xx+13,zz+13),fill=(39,92,52),outline=(24,65,43),width=2)
for name,color in [('flowers',(157,82,183)),('reeds',(195,173,67))]:
 for x,z in p[name]:
  xx,zz=xy(x,z);d.ellipse((xx-3,zz-3,xx+3,zz+3),fill=color)
x,y,z,X,Y,Z=p['ruin'];a,b=xy(x,z);c,e=xy(X,Z);d.rectangle((a,b,c,e),outline=(56,55,52),width=8,fill=(158,153,138));m,n=xy(p['marker'][0],p['marker'][2]);d.ellipse((m-7,n-7,m+7,n+7),fill=(255,226,135),outline=(35,36,40))
d.text((27,17),'北の森・水鏡の湖',font=big,fill=(36,48,43))
d.text((805,90),'施工図（上から）',font=f,fill=(36,48,43))
for i,t in enumerate(['16,384列',f'木 {len(p["trees"])}本',f'水面 {len(p["lake"]):,}列',f'花 {len(p["flowers"])}株',f'水辺草 {len(p["reeds"])}株' ,'古い測量所','南：東の草原へ']):d.text((805,135+i*41),t,font=f,fill=(36,48,43))
d.text((27,925),'※実データから描画した施工図。iOSの実景ではありません。',font=small,fill=(55,55,49))
d.text((798,838),'北↑',font=f,fill=(36,48,43));d.line((xy(251,-225)[0],843,xy(251,-225)[0],875),fill=(68,75,55),width=5);d.text((xy(251,-225)[0]+8,866),'草原',font=small,fill=(36,48,43))
im.save(r/'docs/northwood_v0540.png')
