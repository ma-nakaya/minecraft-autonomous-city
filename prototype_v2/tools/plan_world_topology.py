# -*- coding: utf-8 -*-
"""Original three-layer world concept. Offline plan only; no world writes."""
from pathlib import Path
import json,math,hashlib,os
from PIL import Image,ImageDraw,ImageFont
r=Path(__file__).resolve().parents[1];src=r/'behavior_pack/scripts';out=r/'dist/world_design_expanded';out.mkdir(parents=True,exist_ok=True)
def plan(n):
 s=(src/(n+'_plan.js')).read_text(encoding='utf8')
 return json.loads(s.split(n.upper()+'_PLAN=',1)[1].split(';\n',1)[0])
old={}
for name in ['ocean','east','sluice']:
 p=plan(name)
 for x,z,y in p['height']:
  assert (x,z) not in old
  old[x,z]=(y,name)
bounds=(-704,-896,1216,704);step=8
nodes=[
 # id, x,z, terrain role
 ('old_port',7,-145,'既存港'),('old_village',114,-176,'既存の灯里'),('old_waterworks',182,-176,'既存水路'),
 ('west_harbor',-112,-48,'新・西の港'),('grain_cross',260,-66,'風麦の宿'),('woods_village',324,-300,'樹間集落'),
 ('wetland_town',350,132,'湿地集落'),('east_pass',510,-145,'高原入口'),('old_road_ruin',116,70,'旧街道遺跡'),
 ('north_lake',128,-340,'北の湖'),('salt_reed',-35,160,'潮葦の入り江'),('lookout',492,-350,'高原の展望塔'),
 ('hidden_cave',420,270,'南の洞窟'),('south_hamlet',185,242,'南の農村'),('far_shrine',536,110,'古い観測所'),
 ('north_forest',-100,-560,'霧樹の森'),('north_town',215,-635,'北風の市'),('north_cross',510,-650,'湖畔の宿'),
 ('snow_pass',830,-610,'雪解けの峠'),('snow_town',930,-425,'白峰の村'),('far_east',960,-130,'岩塩の都'),
 ('east_oasis',850,115,'砂丘の泉'),('east_shore',1010,360,'東の海港'),
 ('south_market',510,490,'南の市場'),('south_forest',140,500,'花樹の森'),('south_bay',-195,355,'深潮岬'),
 ('west_watch',-370,-300,'外海の見張り台'),('west_fort',-330,55,'外界の船着場')]
paths=[['old_port','old_village','old_waterworks','grain_cross','east_pass','far_shrine','wetland_town','south_hamlet','old_road_ruin','west_harbor','old_port'],['grain_cross','old_road_ruin'],['old_waterworks','woods_village','north_lake','old_port'],['woods_village','lookout','east_pass'],['south_hamlet','salt_reed','west_harbor'],['wetland_town','hidden_cave','far_shrine'],
 ['west_watch','north_forest','north_town','north_cross','snow_pass','snow_town','far_east','east_oasis','east_shore','south_market','south_forest','south_bay','west_fort','west_watch'],
 ['north_forest','north_lake','north_town'],['lookout','north_cross','snow_town'],['east_pass','far_east'],['far_shrine','east_oasis'],['hidden_cave','south_market'],['south_hamlet','south_forest'],['salt_reed','south_bay'],['west_harbor','west_fort']]
# high plateau in far east; broad coastal/river basin and low-relief central grassland.
def gauss(x,z,cx,cz,sx,sz):return math.exp(-((x-cx)/sx)**2-((z-cz)/sz)**2)
def noise(x,z):return math.sin(x*.017+z*.009)*2.4+math.sin(z*.024-x*.007)*1.7+math.cos(x*.031+z*.019)*1.25
def bank(x,z):
 coast=-420+90*math.sin((z+65)*.006)+35*math.cos(z*.012)
 north=-760+55*math.sin(x*.007)
 east=1090+45*math.cos(z*.008)
 south=600+48*math.sin(x*.008)
 return min(x-coast,z-north,east-x,south-z)
def hbase(x,z):
 # broad perimeter ocean edge with sinuous coastline, unlike a rectangular arena
 dist=bank(x,z)
 if dist<0:return max(-59,round(-26+dist*.20+noise(x,z)*.45))
 a=-23+min(8,dist/14)+noise(x,z)+24*gauss(x,z,505,-280,145,175)+38*gauss(x,z,920,-540,180,160)+14*gauss(x,z,860,120,210,160)+12*gauss(x,z,530,120,130,220)-11*gauss(x,z,245,150,190,110)-7*gauss(x,z,90,-350,130,90)
 # protect low existing ground valley from a wall of abrupt elevation
 v=gauss(x,z,150,-176,125,80);a=a*(1-v)+(-49)*v
 return round(a)
def line_dist(x,z,points):
 vals=[]
 for (ax,az),(bx,bz) in zip(points,points[1:]):
  vx,vz=bx-ax,bz-az;t=max(0,min(1,((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz)))
  vals.append(math.hypot(x-ax-t*vx,z-az-t*vz))
 return min(vals)
# Irregular watershed concept, not a copied game map, avoid old plan footprints.
river=[(830,-600),(720,-555),(630,-500),(505,-365),(470,-322),(400,-290),(405,-235),(380,-180),(340,-130),(354,-72),(290,-10),(230,20),(170,45),(135,100),(82,120),(33,155),(-60,168),(-160,188),(-255,215),(-440,250)]
trib=[(128,-340),(178,-310),(212,-265),(246,-224),(278,-190),(309,-152),(340,-130)]
def biome(x,z,y):
 if bank(x,z)<0:return 'ocean'
 if bank(x,z)<24+7*math.sin(z/23):return 'coast'
 if gauss(x,z,128,-340,40,29)>.54+noise(x,z)*.02:return 'water'
 if line_dist(x,z,river)<6+1.8*math.sin(z*.07) or line_dist(x,z,trib)<3.5:return 'water'
 wet=gauss(x,z,350,132,138,89)+gauss(x,z,-25,170,66,85)+.35*gauss(x,z,170,-340,90,72)
 if wet+noise(x,z)*.028>.40 or line_dist(x,z,river)<20 and z>0:return 'wetland'
 if y>13 and z<-380:return 'snow'
 if x>700 and z>-220 and z<270 and y>-20:return 'dry'
 if y>-4+noise(x,z)*.9:return 'highland'
 if gauss(x,z,315,-295,152,112)+.5*gauss(x,z,430,-165,93,91)+gauss(x,z,-70,-550,215,145)+gauss(x,z,120,500,160,105)+noise(x,z)*.035>.46:return 'forest'
 if gauss(x,z,170,239,156,90)+.25*gauss(x,z,260,-75,80,65)+noise(x,z)*.027>.39:return 'farmland'
 return 'plain'
cells=[];counts={}
for z in range(bounds[1],bounds[3],step):
 for x in range(bounds[0],bounds[2],step):
  # Protected footprint at coarse scale includes every actual plan-height column
  hits=[old[(xx,zz)] for xx in range(x,x+step) for zz in range(z,z+step) if (xx,zz) in old]
  y=round(sum(a[0] for a in hits)/len(hits)) if hits else hbase(x+2,z+2)
  b='preserved' if hits else biome(x+2,z+2,y)
  counts[b]=counts.get(b,0)+1
  cells.append([x,z,y,b])
# Original proposed subterranean sectors only under future land, independent chambers connected to geologic faults.
depth_nodes=[('under_west',-96,-25,'潮の洞窟'),('under_grain',250,-35,'古代の採掘跡'),('under_woods',340,-275,'根の回廊'),('under_river',360,105,'地下水脈'),('under_south',420,270,'深層遺跡'),('under_mountain',515,-230,'鉱脈の都市'),('under_north',180,-590,'地下大森林'),('under_ice',930,-520,'氷晶の洞窟'),('under_salt',900,-60,'岩塩坑道'),('under_east',970,350,'海底の旧道'),('under_southwest',-150,370,'地下湖')]
depth_paths=[['under_west','under_grain','under_woods','under_mountain'],['under_grain','under_river','under_south'],['under_river','under_mountain'],['under_west','under_southwest','under_south','under_east','under_salt','under_ice','under_north','under_woods'],['under_mountain','under_salt']]
sky_nodes=[('existing_sky',35,0,'トワ・旧宿場'),('existing_coast',0,-76,'既存の入江'),('sky_observatory',400,-300,'風の観測群島'),('sky_farm',190,240,'漂う庭園'),('sky_archive',-120,120,'忘れられた書庫'),('sky_ruin',530,100,'古代の風車島'),('sky_north',250,-620,'北風の浮島'),('sky_ice',900,-500,'白い浮島群'),('sky_east',980,80,'雲上城跡'),('sky_south',450,540,'南の空の庭'),('sky_outer',-500,-350,'外海の浮島')]
data={'version':1,'status':'concept_not_construction','bounds':bounds,'cell_step':step,'preserved_actual_plan_columns':len(old),'cells':cells,'surface_nodes':nodes,'surface_routes':paths,'depth_nodes':depth_nodes,'depth_routes':depth_paths,'sky_nodes':sky_nodes,'waterways':[river,trib],'landscape_count':counts}
(out/'topology.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf8')
# side by side actual coordinate-aligned schematic. Map colors from original topography only.
# Japanese font supplied by current host; no font assets are redistributed.
fonts=[os.environ.get('LANTERNMAP_JP_FONT'),r'C:\\Windows\\Fonts\\YuGothM.ttc',r'C:\\Windows\\Fonts\\meiryo.ttc','/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']
fontpath=next((v for v in fonts if v and Path(v).is_file()),None)
if not fontpath:raise SystemExit('Set LANTERNMAP_JP_FONT to an installed Japanese font (TTF/TTC).')
font=ImageFont.truetype(fontpath,18);big=ImageFont.truetype(fontpath,27);small=ImageFont.truetype(fontpath,13)
scale=.40;w=round((bounds[2]-bounds[0])*scale);h=round((bounds[3]-bounds[1])*scale)
im=Image.new('RGB',(w*3+80,h+118),(240,234,215));d=ImageDraw.Draw(im)
palette={'ocean':(57,107,129),'water':(65,122,151),'coast':(220,193,137),'plain':(153,174,100),'forest':(58,112,79),'wetland':(105,146,131),'highland':(157,146,128),'farmland':(190,174,106),'snow':(218,223,216),'dry':(201,166,115),'preserved':(217,121,68)}
def xy(x,z,i):
 return (round(20+i*(w+20)+(x-bounds[0])*scale),round(62+(z-bounds[1])*scale))
def mark(q,i,color=(36,38,47)):
 ident,x,z,label=q;u,v=xy(x,z,i)
 d.ellipse((u-4,v-4,u+4,v+4),fill=color,outline=(245,237,216),width=1);d.text((u+5,v-15),label,font=small,fill=(22,28,35),stroke_width=2,stroke_fill=(243,236,210))
def routes(rows,ns,i,color):
 m={v[0]:v for v in ns}
 for row in rows:
  pts=[]
  for index,(a,b) in enumerate(zip(row,row[1:])):
   ax,az=m[a][1:3];bx,bz=m[b][1:3];n=max(1,math.hypot(bx-ax,bz-az))
   for j in range(31):
    f=j/30; bend=math.sin(f*math.pi)*(9+4*math.cos(index+ax*.01))*math.sin(f*math.pi*1.8)
    pts.append(xy(ax+(bx-ax)*f-(bz-az)/n*bend,az+(bz-az)*f+(bx-ax)/n*bend,i))
  d.line(pts,fill=color,width=3)
for i,name in [(0,'天空・島群'),(1,'地上・本編'),(2,'地下・独立生態')]:
 d.text((20+i*(w+20),27),name,font=big,fill=(43,49,45))
 x0,y0=xy(bounds[0],bounds[1],i);d.rectangle((x0,y0,x0+w,y0+h),fill=(179,208,215) if i==0 else (45,50,65) if i==2 else (175,190,142),outline=(35,40,47))
for x,z,y,b in cells:
 a=palette[b]
 if b not in ('preserved','ocean','water'):
  sh=max(-16,min(20,(y+21)//2));a=tuple(max(0,min(255,v+sh)) for v in a)
 u,v=xy(x,z,1);d.rectangle((u,v,u+max(1,round(step*scale)),v+max(1,round(step*scale))),fill=a)
routes(paths,nodes,1,(250,229,167))
for n in nodes:
 if n[0]=='old_village':
  q=list(n);q[2]-=30;mark(q,1)
 elif n[0]=='old_waterworks':
  q=list(n);q[2]+=19;mark(q,1)
 else:mark(n,1)
for n in sky_nodes:
 _,x,z,_=n;u,v=xy(x,z,0)
 for dx,dz,rad in [(0,0,12),(-12,9,7),(13,-10,5)]:
  pts=[(u+dx+math.cos(k*math.pi/12)*rad*(1+.2*math.sin(k*2+x*.03)),v+dz+math.sin(k*math.pi/12)*rad*(.7+.1*math.cos(k*3+z*.02))) for k in range(24)]
  d.polygon(pts,fill=(153,150,105),outline=(92,109,90))
 mark(n,0)
# Broad irregular connected cavern systems, dark rock remains separated around them.
for z in range(bounds[1],bounds[3],step):
 for x in range(bounds[0],bounds[2],step):
  if (x,z) in old:continue
  q=max(gauss(x,z,a,b,90+(i%3)*22,65+(i%2)*27) for i,(_,a,b,_) in enumerate(depth_nodes))
  m={v[0]:v for v in depth_nodes}
  corridor=min(line_dist(x,z,[(m[k][1],m[k][2]) for k in row]) for row in depth_paths)
  if q+noise(x,z)*.035>.26 or corridor<12+6*math.sin((x+z)*.04):
   u,v=xy(x,z,2);v0=round(24*q);d.rectangle((u,v,u+max(1,round(step*scale)),v+max(1,round(step*scale))),fill=(70+v0,88+v0,91+v0))
routes(depth_paths,depth_nodes,2,(96,153,143))
for n in depth_nodes:
 _,x,z,_=n;u,v=xy(x,z,2);d.ellipse((u-25,v-19,u+25,v+19),fill=(95,112,114),outline=(139,166,154),width=2);mark(n,2)
d.text((20,h+76),'設計候補 1920×1600ブロック（縦横2倍）｜橙＝既存地上の生成計画範囲・保護｜新規地形と洞窟は未施工・現地測量で調整',font=font,fill=(45,49,45))
im.save(out/'three_layer_concept.png')
print('preserved columns',len(old),'cells',len(cells),'regions',counts,'plan',(out/'three_layer_concept.png'))

