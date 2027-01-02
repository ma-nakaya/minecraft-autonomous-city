"""Add original furnishings in four existing residential/work rooms.
Only exact old air over verified floor; never replay setup in an in-use world.
Independent journal from warehouse; generated plan and original furniture assets.
"""
from pathlib import Path
import json, hashlib, math
from PIL import Image,ImageDraw
ROOT=Path(__file__).resolve().parents[1]
BP=ROOT/'behavior_pack'; RP=ROOT/'resource_pack'
AIR='minecraft:air'; NS='lanternmap:'
def emit(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def commands(name):
    for line in (BP/'functions'/f'{name}.mcfunction').read_text(encoding='utf-8').splitlines():
        if line.startswith('function '):yield from commands(line.split()[1])
        elif line and not line.startswith('#'):yield line.split()
raw=(BP/'scripts/layout.js').read_text(encoding='utf-8')
layout=json.loads(raw[raw.index('{'):raw.rindex('}')+1])
# Distinct work/living objects, confined to single vacant grid cells.
# Every floor-level object remains a conservative obstacle for NPC navigation.
rooms=[
 ('inn','宿屋・ナギの住まい',(-20,-5,-15,-4),(-12,-4),[
   (-15,-14,'cupboard'),(-14,-14,'bookshelf'),(-7,-11,'bookshelf'),
   (-8,-12,'map_desk'),(-16,-6,'dining_table'),(-17,-6,'stool'),(-16,-5,'stool'),(-8,-5,'wash_basin')]),
 ('workshop','ミツの工房・住まい',(5,20,-15,-4),(12,-4),[
   (10,-14,'cupboard'),(15,-12,'blueprint_desk'),(17,-12,'artisan_bench'),(18,-12,'tool_rack'),
   (18,-11,'parts_cabinet'),(18,-8,'forge_hearth'),(7,-6,'wash_basin'),(9,-6,'dining_table'),(8,-6,'stool')]),
 ('dispatch','オルの街道事務所・住まい',(5,20,7,19),(12,7),[
   (7,9,'bookshelf'),(7,12,'wash_basin'),(8,10,'dining_table'),(7,10,'stool'),(8,9,'stool'),
   (18,13,'cargo_shelf'),(18,14,'cargo_shelf'),(16,13,'map_desk'),(10,17,'cupboard'),(16,8,'blueprint_desk')]),
 ('east','ユノの薬草房・住まい',(67,89,-15,-4),(78,-4),[
   (75,-12,'bookshelf'),(74,-13,'herb_planter'),(83,-10,'herbal_bench'),(85,-10,'herb_rack'),
   (86,-12,'herb_rack'),(73,-6,'dining_table'),(72,-6,'stool'),(73,-5,'stool'),(87,-6,'wash_basin'),(72,-13,'cupboard')]),
]
# Reconstruct setup_complete including detail commands, only these bounded rooms.
base={}; bounds=[r[2] for r in rooms]
for c in commands('setup_complete'):
    if c[0]=='fill':a=list(map(int,c[1:4]));b=list(map(int,c[4:7]));typ=c[7]
    elif c[0]=='setblock':a=list(map(int,c[1:4]));b=a;typ=c[4]
    else:raise ValueError(f'Unknown command {c[0]}')
    for x0,x1,z0,z1 in bounds:
        for x in range(max(min(a[0],b[0]),x0),min(max(a[0],b[0]),x1)+1):
            for y in range(max(min(a[1],b[1]),70),min(max(a[1],b[1]),73)+1):
                for z in range(max(min(a[2],b[2]),z0),min(max(a[2],b[2]),z1)+1):
                    base[x,y,z]=typ
def point(x,y,z):return dict(x=x,y=y,z=z)
def inside(p):
    x,y,z=p
    return any(x0<=x<=x1 and z0<=z<=z1 for x0,x1,z0,z1 in bounds) and 70<=y<=73
protected=set()
def guardWalk(x,z):
    for y in (70,71,72):
        if inside((x,y,z)) and (x,y,z) in base:protected.add((x,y,z))
# Protect existing route plus its body-width clearance, bed cells and access on
# the neighbouring tiles. Any plan collision is a generator failure.
points=layout['waypoints']
for a,b in layout['edges']:
    p,q=points[a],points[b]
    n=max(1,math.ceil(math.hypot(q['x']-p['x'],q['z']-p['z'])*4))
    for i in range(n+1):
        x=math.floor(p['x']+(q['x']-p['x'])*i/n);z=math.floor(p['z']+(q['z']-p['z'])*i/n)
        guardWalk(x,z)
for r in layout['residents']:
    for k in ('home','work','spawn','meeting'):
        p=r[k];x=math.floor(p['x']);z=math.floor(p['z']);guardWalk(x,z)
    for k in ('bedBlock','bedFootBlock'):
        p=r[k];x=p['x'];z=p['z']
        for dx in (-1,0,1):
            for dz in (-1,0,1):guardWalk(x+dx,z+dz)
# Guard warehouse/cache positions and their approach, even though not in these bounds.
for x,z in [(-20,-18),(4,-14),(-18,8),(42,25),(67,-16),(87,19),(18,-17)]:
    for dx in (-1,0,1):
        for dz in (-1,0,1):guardWalk(x+dx,z+dz)
desired={}; edits=[]; groups=[]
for rid,label,(x0,x1,z0,z1),gate,objects in rooms:
    own=[]
    for x,z,name in objects:
        p=(x,71,z)
        assert p not in protected,(rid,p,'protected')
        assert base.get(p)==AIR and base.get((x,72,z))==AIR,(rid,p,'not vacant',base.get(p))
        assert base.get((x,70,z)) not in (None,AIR),(rid,p,'no floor')
        typ=NS+'home_'+name
        desired[p]=typ; own.append({'p':point(*p),'name':name})
        edits.append({'p':point(*p),'old':AIR,'new':typ})
        protected.update(((x,70,z),(x,72,z)))
    groups.append({'id':rid,'label':label,'bounds':{'min':point(x0,70,z0),'max':point(x1,73,z1)},'objects':own})
# BFS proof: original gate -> all home/work anchors -> each piece's interaction tile.
def passable(x,z):
    return base.get((x,70,z)) not in (None,AIR) and desired.get((x,71,z),base.get((x,71,z)))==AIR and base.get((x,72,z))==AIR
for rid,label,(x0,x1,z0,z1),gate,objects in rooms:
    assert passable(*gate),(rid,gate)
    seen={gate};queue=[gate];parent={}
    for x,z in queue:
        for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)):
            p=(x+dx,z+dz)
            if p not in seen and x0<=p[0]<=x1 and z0<=p[1]<=z1 and passable(*p):
                seen.add(p);parent[p]=(x,z);queue.append(p)
    def route(p):
        assert p in seen,(rid,p,'unreachable')
        while p!=gate:
            guardWalk(*p);p=parent[p]
        guardWalk(*gate)
    for r in layout['residents']:
        for k in ('home','work','spawn'):
            p=r[k];q=(math.floor(p['x']),math.floor(p['z']))
            if x0<=q[0]<=x1 and z0<=q[1]<=z1:route(q)
    for x,z,name in objects:
        adjacent=[(x+dx,z+dz) for dx,dz in ((1,0),(-1,0),(0,1),(0,-1)) if (x+dx,z+dz) in seen]
        assert adjacent,(rid,name,x,z,'no access')
        route(adjacent[0])
    print(rid,len(objects),'furniture,',len(seen),'walkable floor tiles')
# All guards are unchanged cells, with exact old type for runtime.
guards=[{'p':point(*p),'old':base[p]} for p in sorted(protected) if p not in desired]
plan={'rooms':groups,'edits':edits,'guards':guards}
plan['id']=hashlib.sha256(json.dumps(plan,sort_keys=True).encode()).hexdigest()[:16]
(BP/'scripts/home_interior_plan.js').write_text('// Generated by tools/generate_home_interior.py. Never rerun setup on a used world.\nexport const HOME_INTERIOR_PLAN='+json.dumps(plan,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
# Original models with existing original lantern-map material textures.
# No vanilla furniture or functional blocks are used.
palette={
    "beam":(104,73,54),"wood_light":(154,111,69),"metal":(74,98,103),"brass":(192,146,72),
    "stone":(100,104,111),"charcoal":(37,39,45),"paper":(223,211,175),"linen":(87,112,133),
    "book_red":(146,67,70),"book_green":(68,116,91),"book_blue":(64,93,141),"leather":(124,84,56),
    "foliage":(77,120,67),"herb":(125,158,85),"water":(65,139,163),"warm":(173,88,45),
}
img=Image.new("RGBA",(32,32));d=ImageDraw.Draw(img)
uvs={}
for i,(material,col) in enumerate(palette.items()):
    x=(i%4)*8;y=(i//4)*8;uvs[material]=[x,y]
    for px in range(8):
        for py in range(8):
            shade=((px*11+py*7+i*3)%7)-3
            if py==0 or (material in ("beam","wood_light","paper","book_blue","book_red","book_green") and py==5):shade-=11
            d.point((x+px,y+py),fill=tuple(max(0,min(255,v+shade)) for v in col)+(255,))
    if material=="paper":
        for row in (2,4,6):d.line((x+1,y+row,x+6,y+row),fill=(128,115,94,255))
    if material=="water":d.arc((x,y+1,x+7,y+5),0,180,fill=(143,204,207,255))
    if material.startswith("book"):d.line((x+2,y+1,x+2,y+6),fill=(207,170,100,255))
out=RP/"textures/blocks/home_furniture.png";out.parent.mkdir(parents=True,exist_ok=True);img.save(out)
atlas_path=RP/"textures/terrain_texture.json"
atlas=json.loads(atlas_path.read_text(encoding="utf-8"))
atlas["texture_data"]["lanternmap_home_furniture"]={"textures":"textures/blocks/home_furniture"}
emit(atlas_path,atlas)
def cube(o,s,mat=None):
    return {'origin':o,'size':s,'_mat':mat}
def model(name,tex,cubes,collision):
    ident='geometry.lanternmap.home_'+name
    for c in cubes:
        mat=c.pop('_mat') or tex
        c['uv']={face:{'uv':uvs[mat],'uv_size':[8,8]} for face in ('north','south','east','west','up','down')}
    emit(RP/'models/blocks'/f'home_{name}.geo.json',{'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':ident,'texture_width':32,'texture_height':32,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':cubes}]}]})
    emit(BP/'blocks'/f'home_{name}.json',{'format_version':'1.21.90','minecraft:block':{'description':{'identifier':NS+'home_'+name},'components':{'minecraft:geometry':ident,'lanternmap:home_inspect':{},'minecraft:material_instances':{'*':{'texture':'lanternmap_home_furniture','render_method':'opaque','face_dimming':True}},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.4},'minecraft:destructible_by_explosion':{'explosion_resistance':8},'minecraft:collision_box':collision,'minecraft:selection_box':collision}}})
def box(w,h,d):return {'origin':[-w/2,0,-d/2],'size':[w,h,d]}
def legs(h,w=12,d=12):return [cube([x,0,z],[2,h,2]) for x in (-w/2,w/2-2) for z in (-d/2,d/2-2)]
def table(h=10):return legs(h-2,13,13)+[cube([-7,h-2,-7],[14,2,14])]
def cupboard():return [cube([-7,1,-5],[14,13,10]),cube([-8,14,-6],[16,2,12]),cube([-7,0,-5],[14,1,10]),cube([-1,8,-6],[2,2,1],'brass'),cube([-7,7,-5],[14,1,10])]
def bookcase():return [cube([-7,0,-5],[14,2,10]),cube([-7,2,3],[14,13,2]),cube([-7,2,-5],[2,13,10]),cube([5,2,-5],[2,13,10]),cube([-7,7,-5],[14,2,10]),cube([-7,14,-5],[14,2,10]),*[cube([x,2,-3],[w,5,6],('book_red','book_green','book_blue')[(x+4)%3]) for x,w in [(-4,2),(-1,3),(3,1)]],*[cube([x,9,-3],[w,5,6],('book_blue','book_red','book_green')[(x+4)%3]) for x,w in [(-4,3),(1,2),(4,1)]]]
model('cupboard','beam',cupboard(),box(16,16,12))
model('bookshelf','beam',bookcase(),box(14,16,10))
model('dining_table','beam',table(10),box(14,10,14))
model('stool','beam',legs(5,9,9)+[cube([-5,5,-5],[10,2,10])],box(10,7,10))
model('map_desk','beam',table(10)+[cube([-6,10,-5],[9,.6,7],'paper'),cube([4,10,2],[2,1,3],'brass'),cube([-5,10.6,-4],[7,.4,5],'paper')],box(14,11,14))
model('blueprint_desk','beam',table(10)+[cube([-6,10,-5],[12,1,9]),cube([-5,11,-4],[10,.5,7],'paper'),cube([-5,11,3],[10,2,1])],box(14,13,14))
model('artisan_bench','metal',table(11)+[cube([-6,11,-6],[5,2,5]),cube([-5,13,-5],[3,1,3],'brass'),cube([2,11,2],[4,2,3]),cube([2,13,3],[4,1,1])],box(14,14,14))
model('tool_rack','beam',[cube([-7,0,4],[14,2,2]),cube([-7,2,4],[2,13,2]),cube([5,2,4],[2,13,2]),cube([-7,13,4],[14,2,2]),*[cube([x,5,2],[1,5,2],'metal') for x in (-4,0,4)],cube([-5,10,1],[4,2,3],'metal'),cube([2,10,1],[4,2,3],'brass')],{'origin':[-7,0,1],'size':[14,15,5]})
model('parts_cabinet','metal',cupboard()+[cube([-5,12,-6],[2,1,1]),cube([3,12,-6],[2,1,1])],box(16,16,12))
model('forge_hearth','stone',[cube([-7,0,-7],[14,3,14]),cube([-7,3,4],[14,10,3]),cube([-7,3,-7],[3,10,14]),cube([4,3,-7],[3,10,14]),cube([-7,13,-7],[14,2,14]),cube([-3,3,-3],[6,1,6],'warm')],box(14,15,14))
model('wash_basin','metal',[cube([-4,0,-4],[8,7,8]),cube([-7,7,-7],[14,2,14],'water'),cube([-7,9,-7],[14,3,2]),cube([-7,9,5],[14,3,2]),cube([-7,9,-5],[2,3,10]),cube([5,9,-5],[2,3,10]),cube([0,12,5],[2,3,2],'brass'),cube([0,14,1],[2,1,6],'brass')],box(14,15,14))
model('cargo_shelf','beam',bookcase()+[cube([-4,2,-4],[6,4,7]),cube([-.5,9,-4],[5,4,7])],box(14,16,10))
model('herb_planter','foliage',[cube([-6,0,-6],[12,6,12],'stone'),cube([-7,5,-7],[14,2,14]),cube([-2,7,-2],[4,7,4],'herb'),cube([-6,10,-3],[5,3,6]),cube([1,12,0],[5,3,5])],box(14,15,14))
model('herbal_bench','beam',table(10)+[cube([-5,10,-4],[6,2,6],'stone'),cube([-2,12,-1],[2,3,2],'metal'),cube([3,10,2],[3,4,3],'herb')],box(14,15,14))
herbal_json=BP/'blocks/home_herbal_bench.json'
herbal=json.loads(herbal_json.read_text(encoding='utf8'));hc=herbal['minecraft:block']['components'];hc.pop('lanternmap:home_inspect',None);hc['minecraft:crafting_table']={'crafting_tags':['lanternmap_alchemy'],'table_name':'tile.lanternmap:home_herbal_bench.name'};hc['minecraft:destructible_by_mining']=False;emit(herbal_json,herbal)

artisan_json=BP/'blocks/home_artisan_bench.json'
artisan=json.loads(artisan_json.read_text(encoding='utf8'));ac=artisan['minecraft:block']['components'];ac.pop('lanternmap:home_inspect',None);ac['lanternmap:field_interact']={};ac['minecraft:crafting_table']={'crafting_tags':['lanternmap_field','crafting_table'],'table_name':'tile.lanternmap:home_artisan_bench.name'};ac['minecraft:destructible_by_mining']=False;emit(artisan_json,artisan)
model('herb_rack','foliage',bookcase()+[cube([-5,9,-5],[4,4,3],'herb'),cube([1,9,-5],[4,4,3],'herb')],box(14,16,10))
names={
"cupboard":"収納棚","bookshelf":"書棚","dining_table":"食卓","stool":"腰掛け","map_desk":"地図机",
"blueprint_desk":"製図机","artisan_bench":"工作台","tool_rack":"工具掛け","parts_cabinet":"部品棚",
"forge_hearth":"加工炉","wash_basin":"手洗い台","cargo_shelf":"荷物棚","herb_planter":"薬草の鉢",
"herbal_bench":"薬草作業台","herb_rack":"薬草棚",
}
for lang in ("ja_JP","en_US"):
    path=RP/"texts"/(lang+".lang")
    text=path.read_text(encoding="utf8")
    lines=[x for x in text.splitlines() if not x.startswith("tile.lanternmap:home_")]
    lines.extend(f"tile.lanternmap:home_{k}.name="+(v if lang=="ja_JP" else k.replace("_"," ").title()) for k,v in names.items())
    path.write_text("\n".join(lines)+"\n",encoding="utf8")
print(f'Home plan {plan["id"]}: {len(edits)} edits, {len(guards)} guards')
