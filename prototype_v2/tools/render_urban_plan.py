# -*- coding:utf-8 -*-
"""Render an actual survey atlas with explicitly proposed district outlines."""
from PIL import Image,ImageDraw,ImageFont
import json,math
from pathlib import Path
root=Path(__file__).resolve().parents[1]
survey=json.loads((root/'docs/map_survey_v0410.json').read_text(encoding='utf8'));plan=json.loads((root/'docs/urban_plan_v0420.json').read_text(encoding='utf8'))
W,H=1940,1430;im=Image.new('RGB',(W,H),'#101e2a');d=ImageDraw.Draw(im)
fontfile=r'C:\Windows\Fonts\YuGothM.ttc'
def F(n):return ImageFont.truetype(fontfile,n)
def T(x,y,t,n=24,c='#dfe7e5',anchor=None):d.text((x,y),t,font=F(n),fill=c,anchor=anchor)
colors={'void':'#202e3b','ground':'#596f62','path':'#bdaf84','stone':'#788490','roof':'#9a5c4e','tree':'#315b43','facility':'#80858a','metal':'#647b93','marker':'#dfad61'}
zonecolors={'living':'#f1bca0','work':'#c8b2f6','public':'#9ed9ef','commerce':'#efd17e','logistics':'#84cfc6','explore':'#f2a3bc'}
def typecolor(types,ys,vals):
 arr=[types[v] for v in vals];base=arr[0];above=arr[1:]
 if any('roof' in t for t in above):return colors['roof']
 if any('foliage' in t or 'moss' in t for t in above):return colors['tree']
 if any('plaster' in t or 'glass' in t or 'beam' in t for t in above):return colors['facility']
 if any(any(x in t for x in ['crate','lamp','marker','survey_tag','field_bench','trial_']) for t in above):return colors['marker']
 if 'path' in base:return colors['path']
 if 'ground' in base or 'moss' in base:return colors['ground']
 if 'metal' in base:return colors['metal']
 if 'air' in base:return colors['void']
 return colors['stone']
def dashedbox(box,c,w=3):
 x0,y0,x1,y1=box
 for a,b in [((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))]:
  length=math.dist(a,b);n=max(1,int(length/12))
  for i in range(0,n,2):d.line([(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),(a[0]+(b[0]-a[0])*min(i+1,n)/n,a[1]+(b[1]-a[1])*min(i+1,n)/n)],fill=c,width=w)
def mapdraw(areas,origin,scale,lim,detail=False):
 ox,oy=origin;x0,z0,x1,z1=lim
 def pos(x,z):return ox+(x-x0)*scale,oy+(z-z0)*scale
 d.rectangle([ox,oy,*pos(x1+1,z1+1)],fill=colors['void'])
 for aid in areas:
  a=survey[aid];g=a['area'];step=g['step']
  for row in a['rows']:
   z=row['z']
   for i,cell in enumerate(row['row']):
    x=g['x0']+i*step
    if x<x0 or x>x1 or z<z0 or z>z1:continue
    xx,yy=pos(x,z);d.rectangle([xx,yy,min(xx+step*scale-1,pos(x1+1,z1+1)[0]),min(yy+step*scale-1,pos(x1+1,z1+1)[1])],fill=typecolor(a['types'],g['ys'],cell))
 for route,c,width in [(plan['roads']['primary'],'#f7eee2',3),(plan['roads']['eastVerified'],'#72e5d6',3)]:
  pts=route['points']
  for a,b in zip(pts,pts[1:]):
   if x0<=a[0]<=x1 and x0<=b[0]<=x1 and z0<=a[1]<=z1 and z0<=b[1]<=z1:d.line([pos(*a),pos(*b)],fill=c,width=width)
 for i,zone in enumerate(plan['zones'],1):
  a,b,c,e=zone['bounds']
  if a<x0 or c>x1 or b<z0 or e>z1:continue
  p,q=pos(a,b),pos(c+1,e+1);col=zonecolors[zone['kind']];dashedbox([*p,*q],col,3);x,y=pos(a,b);d.rounded_rectangle([x-2,y-2,x+27,y+27],radius=5,fill=col);T(x+13,y+13,str(i),16,'#14242f','mm')
 if detail:
  for key,lab in [('arrival','入口'),('west_cross','広場'),('east_street','東の通り'),('east_meal','食堂'),('yuno_home','ユノの家'),('drain_entry','水路入口'),('shrine_gate','試練入口')]:
   x,z=plan['anchors'][key];
   if x0<=x<=x1 and z0<=z<=z1:
    px,py=pos(x,z);d.ellipse([px-4,py-4,px+4,py+4],fill='#ffffff');T(px+7,py-6,lab,15,'#ffffff')
 return pos
T(48,28,'灯のない地図｜都市計画図 01',45);T(50,90,'現行 v0.41 実測 64,759 サンプル・未読込 0  |  区画は今後の設計案（未施工）',23,'#a6bdc4')
d.rounded_rectangle((35,140,1230,901),radius=20,fill='#152937',outline='#3a5362',width=2)
T(58,153,'01  天空の街と対岸の骨格',30);pos=mapdraw(['sky_w','sky_e'],(57,200),6.5,(-46,-52,120,54));T(70,205,'北 ↑',18,'#ffffff');
for x,z,lab in [(-3,13,'はじまり'),(42,27,'南の連絡路'),(78,0,'対岸の町'),(96,-10,'灯台・地上への航路')]:
 px,py=pos(x,z);d.ellipse([px-4,py-4,px+4,py+4],fill='#fff');T(px+9,py-20,lab,19,'#fff')
d.rounded_rectangle((1246,140,1900,901),radius=20,fill='#152937',outline='#3a5362',width=2);T(1272,155,'街区の役割',31)
for i,z in enumerate(plan['zones'],1):
 y=205+(i-1)*44;d.rounded_rectangle((1274,y,1302,y+28),radius=5,fill=zonecolors[z['kind']]);T(1288,y+14,str(i),17,'#14242f','mm');T(1317,y-1,z['label'],23)
T(1275,626,'実測の地形',23,'#9ec8ce');
for i,(k,lab) in enumerate([('ground','地面'),('path','道'),('roof','屋根'),('facility','建物'),('tree','植物'),('void','地形なし')]):
 x=1275+(i%3)*190;y=665+(i//3)*37;d.rectangle([x,y,x+28,y+24],fill=colors[k]);T(x+38,y-2,lab,20)
d.line([(1275,760),(1340,760)],fill='#f7eee2',width=3);T(1354,747,'既存の主要連絡路',21)
d.line([(1275,802),(1340,802)],fill='#72e5d6',width=3);T(1354,789,'住民：食料箱→家の実測ルート',21)
T(1275,846,'破線＝提案した用途区画（施工前）',19,'#a6bdc4')
for x,aid,lim,title in [(35,'west',(-28,-29,30,30),'02  西：初見の街・広場・商店'),(985,'east_town',(58,-29,105,34),'03  東：薬草房・生活・食堂')]:
 d.rounded_rectangle((x,920,x+910,1374),radius=18,fill='#152937',outline='#3a5362',width=2);T(x+25,936,title,27);mapdraw([aid],(x+25,980),5.8,lim,True)
 side=x+405;T(side,991,'設計の優先順',22,'#9ec8ce')
 tasks=(['広場から荷札へ自然に進む','店・工房は外観で用途を伝える','倉庫・地下水路と試練への分岐'] if aid=='west' else ['食料箱から家へ実際に通れる道','薬草・調合・住民の生活を接続','空き区画は計画後、NPCが施工'])
 for i,t in enumerate(tasks):T(side,1034+i*54,'• '+t,22)
 T(side,1227,'実際の地形・建物は保存したまま',20,'#9ec8ce');T(side,1265,'次に現地で小さく施工し、',20);T(side,1302,'歩行・操作・回復を試験する。',20)
T(45,1392,'出典：隔離BDSのブロック読取・既存座標定義。地下施設・地上本編は別レイヤーとして設計データに記録。',18,'#9eb5bc')
im.save(root/'docs/urban_plan_v0420.png',optimize=True)

