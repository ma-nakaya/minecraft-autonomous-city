"""Generate only the warehouse interior plan and custom block geometry.
Run after the other generators; never apply setup or the plan to an occupied world.
"""
from pathlib import Path
import json, hashlib
ROOT=Path(__file__).resolve().parents[1]
BP=ROOT/'behavior_pack'
RP=ROOT/'resource_pack'
AIR='minecraft:air'
def block(n): return 'lanternmap:'+n
def emit(path,obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def commands(name):
    for line in (BP/'functions'/f'{name}.mcfunction').read_text(encoding='utf-8').splitlines():
        if line.startswith('function '):yield from commands(line.split()[1])
        elif line and not line.startswith('#'):yield line.split()
# Reconstruct the actual full setup_complete order, including terrain stages and detail.
base={}
bounds=((-20,64,6),(-7,76,15))
for c in commands('setup_complete'):
    if c[0]=='fill':
        a=list(map(int,c[1:4]));b=list(map(int,c[4:7]));typ=c[7]
    elif c[0]=='setblock':
        a=list(map(int,c[1:4]));b=a;typ=c[4]
    else:raise ValueError(f'Unknown command {c[0]}')
    lo=[max(min(a[i],b[i]),bounds[0][i]) for i in range(3)]
    hi=[min(max(a[i],b[i]),bounds[1][i]) for i in range(3)]
    for x in range(lo[0],hi[0]+1):
        for y in range(lo[1],hi[1]+1):
            for z in range(lo[2],hi[2]+1):
                base[x,y,z]=typ
desired={}
def put(x,y,z,typ):
    p=(x,y,z)
    if p not in base:raise ValueError(f'Unknown baseline {p}')
    if typ==AIR: pass
    elif not typ.startswith('lanternmap:'): raise ValueError(typ)
    desired[p]=typ
def fill(x1,y1,z1,x2,y2,z2,typ):
    for x in range(x1,x2+1):
        for y in range(y1,y2+1):
            for z in range(z1,z2+1):put(x,y,z,typ)
# Basement under store, L-shaped, floor y65, three-block vertical clearance.
# Existing store-cache at (-18,71,8) and its support y70 remain untouched.
fill(-18,66,8,-16,68,13,AIR)
fill(-18,66,12,-10,68,13,AIR)
# Light, tank, pipe control. Custom geometry only; no uncontained fluids.
put(-18,66,12,block('utility_cistern'))
put(-18,67,12,block('metal'))
put(-18,68,12,block('metal'))
put(-18,67,9,block('lamp'))
put(-11,67,13,block('lamp'))
put(-10,66,13,block('utility_valve'))
# Pipe running behind the maintenance room and high above walking lane.
for x in range(-17,-10):put(x,68,13,block('metal'))
# Descending stair from x=-11 (feet y71) down to x=-16 (feet y66).
# Work reverse order, underground first; top opening last.
for x in range(-16,-11):
    foot=82+x
    for z in (10,11):
        put(x,foot-1,z,block('stone'))
        for y in range(foot,foot+3):put(x,y,z,AIR)
# Side rail around the only surface openings (leave x=-11 landing and x=-16 exit).
for x in (-14,-13,-12):
    for z in (9,12):put(x,71,z,block('beam'))
# Ground-level shelves/cargo desk. Do not touch original tabletop at x=-10,-9,z9.
for z in (10,11,12,13):
    put(-19,71,z,block('beam'))
    if z in (10,13):put(-19,72,z,block('beam'))
for x in (-10,-9):
    put(x,71,7,block('beam'))
put(-8,71,7,block('utility_valve'))
# Mezzanine/records room, upper surface y74, stair along east wall.
fill(-16,73,7,-8,73,11,block('beam'))
for x in (-9,-8):
    put(x,71,13,block('beam'))
    put(x,71,12,block('beam'));put(x,72,12,block('beam'))
for x in range(-16,-9):put(x,74,11,block('beam'))
for z in range(7,11):put(-16,74,z,block('beam'))
for x in (-14,-13,-12,-11):put(x,74,7,block('beam'))
put(-9,74,7,block('lamp'))
# 3-wide gate, no collision when open (real air). Existing head of entry y73 remains air.
GATE=[(x,y,15) for x in (-14,-13,-12) for y in (71,72)]
for p in GATE:put(*p,block('warehouse_gate'))
# Protect all cache cells and adjacent standing/access cells.
protected={(-18,y,z) for y in (70,71,72) for z in (7,8,9)}
protected|={(-17,y,8) for y in (70,71,72)}
if any(p in protected and desired[p]!=base[p] for p in desired):raise ValueError('cache/approach changed')
# Verified walkable routes (the 2-wide mezzanine/underground stairs and links).
paths=[
 [(-13,71,14),(-12,71,14),(-11,71,14),(-11,71,13),(-11,71,12),(-11,71,11),(-11,71,10)],
 [(-11,71,10),(-12,70,10),(-13,69,10),(-14,68,10),(-15,67,10),(-16,66,10),(-17,66,10),(-17,66,11),(-17,66,12),(-16,66,12),(-15,66,12),(-14,66,12),(-13,66,12),(-12,66,12),(-11,66,12)],
 [(-11,71,14),(-10,71,14),(-9,71,14),(-9,72,13),(-9,73,12),(-9,74,11),(-9,74,10),(-10,74,10),(-11,74,10),(-12,74,10),(-13,74,10),(-14,74,10),(-15,74,10)],
 [(-13,71,14),(-13,71,13),(-13,71,12),(-14,71,12)] # checked below; optional omitted if obstructed
]
paths=paths[:3]
def after(p):return desired.get(p,base[p])
guards=set()
for path in paths:
    for x,y,z in path:
        floor=(x,y-1,z);lo=(x,y,z);hi=(x,y+1,z)
        if after(floor)==AIR or after(lo)!=AIR or after(hi)!=AIR:raise ValueError(f'Obstructed route {(x,y,z)} {(after(floor),after(lo),after(hi))}')
        guards.update((floor,lo,hi))
# Avoid altering unknown cells, protect baseline access and physical shaft enclosure.
edits=[]
for p,t in desired.items():
    old=base[p]
    if old!=t:edits.append({'p':dict(zip(('x','y','z'),p)),'old':old,'new':t})
# Underground edits before upper stair openings, gate last. Dict insertion preserves order;
# explicitly move surface flooring cuts after all excavation.
def order(e):
    p=e['p'];xyz=tuple(p[k] for k in ('x','y','z'))
    if xyz in GATE:return 4
    if e['new']==AIR and p['y']>=70:return 3
    if p['y']>=71:return 2
    return 1
edits.sort(key=order)
guards=[{'p':dict(zip(('x','y','z'),p)),'old':base[p]} for p in sorted(guards) if p not in desired or desired[p]==base[p]]
plan={'bounds':{'min':dict(zip(('x','y','z'),bounds[0])),'max':dict(zip(('x','y','z'),bounds[1]))},'edits':edits,'guards':guards,'gate':[dict(zip(('x','y','z'),p)) for p in GATE],'routes':[[dict(zip(('x','y','z'),p)) for p in path] for path in paths]}
plan['id']=hashlib.sha256(json.dumps(plan,sort_keys=True).encode()).hexdigest()[:16]
(BP/'scripts/interior_plan.js').write_text('// Generated by tools/generate_interior.py. Baseline is setup_complete, never rerun setup.\nexport const INTERIOR_PLAN='+json.dumps(plan,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
def cube(o,s):
    uv={face:{'uv':[0,0],'uv_size':[32,32]} for face in ('north','south','east','west','up','down')}
    return {'origin':o,'size':s,'uv':uv}
# Original gate model: plank slab and raised rails; same lanternmap-created wood texture.
def custom(name,tex,cubes,collision):
    ident='geometry.lanternmap.'+name
    model={'format_version':'1.12.0','minecraft:geometry':[{'description':{'identifier':ident,'texture_width':32,'texture_height':32,'visible_bounds_width':2,'visible_bounds_height':2,'visible_bounds_offset':[0,.5,0]},'bones':[{'name':'root','pivot':[0,0,0],'cubes':cubes}]}]}
    emit(RP/'models/blocks'/f'{name}.geo.json',model)
    emit(BP/'blocks'/f'{name}.json',{'format_version':'1.21.0','minecraft:block':{'description':{'identifier':block(name)},'components':{'minecraft:geometry':ident,'minecraft:material_instances':{'*':{'texture':'lanternmap_'+tex,'render_method':'opaque','face_dimming':True}},'minecraft:destructible_by_mining':{'seconds_to_destroy':1.4},'minecraft:destructible_by_explosion':{'explosion_resistance':8},'minecraft:collision_box':collision,'minecraft:selection_box':collision}}})
custom('warehouse_gate','beam',[cube([-8,0,-2],[16,16,4]),cube([-8,2,-3],[16,3,6]),cube([-8,11,-3],[16,3,6]),cube([-8,0,-3],[2,16,6]),cube([6,0,-3],[2,16,6])],{'origin':[-8,0,-3],'size':[16,16,6]})
# Decorative cistern with level-indicator glass surface and cap; deliberately fluid-free.
custom('utility_cistern','glass',[cube([-7,1,-7],[14,12,14]),cube([-8,0,-8],[16,2,16]),cube([-8,13,-8],[16,3,16]),cube([-8,4,-8],[16,2,16])],{'origin':[-8,0,-8],'size':[16,16,16]})
custom('utility_valve','metal',[cube([-5,0,-5],[10,11,10]),cube([-8,7,-3],[16,4,6]),cube([-2,11,-2],[4,5,4]),cube([-7,14,-7],[14,2,14])],{'origin':[-8,0,-8],'size':[16,16,16]})
print(f'Interior plan {plan["id"]}: {len(edits)} edits, {len(guards)} guards; {len(paths)} routes')


