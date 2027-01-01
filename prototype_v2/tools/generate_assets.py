"""Generate original Lanternmap art. Python >=3.9, standard library only.
Writes BP/RP content. No external textures, imports, or files.
"""
import json, struct, zlib, random, hashlib
from pathlib import Path
BASE=Path(__file__).resolve().parents[1]
BP=BASE/"behavior_pack"
RP=BASE/"resource_pack"
def emit(path,obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
def rgba(c): return (*c,255) if len(c)==3 else tuple(c)
def shade(c,n): return tuple(max(0,min(255,i+n)) for i in c[:3])+((c[3],) if len(c)>3 else (255,))
class Art:
    def __init__(self,w,h,c=(0,0,0,0)):
        self.w,self.h=w,h
        self.p=[list(rgba(c)) for _ in range(w*h)]
    def px(self,x,y,c):
        if 0<=x<self.w and 0<=y<self.h:self.p[y*self.w+x]=list(rgba(c))
    def rect(self,x,y,w,h,c):
        for yy in range(y,y+h):
            for xx in range(x,x+w):self.px(xx,yy,c)
    def line(self,x1,y1,x2,y2,c):
        n=max(abs(x2-x1),abs(y2-y1),1)
        for i in range(n+1):self.px(round(x1+(x2-x1)*i/n),round(y1+(y2-y1)*i/n),c)
    def noise(self,x,y,w,h,c,rng,mag=8):
        for yy in range(y,y+h):
            for xx in range(x,x+w):self.px(xx,yy,shade(c,rng.randint(-mag,mag)))
    def save(self,path):
        def chunk(k,b):return struct.pack(">I",len(b))+k+b+struct.pack(">I",zlib.crc32(k+b)&0xffffffff)
        data=b"".join(b"\0"+bytes(v for p in self.p[y*self.w:(y+1)*self.w] for v in p) for y in range(self.h))
        png=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",self.w,self.h,8,6,0,0,0))+chunk(b"IDAT",zlib.compress(data,9))+chunk(b"IEND",b"")
        path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(png)
def panel(a,x,y,size,col,rng,trim=None):
    a.noise(x,y,size,size,col,rng,7)
    a.line(x,y,x+size-1,y,shade(col,15))
    a.line(x,y,x,y+size-1,shade(col,9))
    a.line(x,y+size-1,x+size-1,y+size-1,shade(col,-24))
    if trim:
        a.rect(x+1,y+size-3,size-2,2,trim)
        a.rect(x+size-3,y+2,2,size-6,shade(trim,-18))
BLOCKS={
 "ground":((74,87,70),"pebbles"),
 "stone":((97,110,108),"ashlar"),
 "plaster":((184,169,134),"plaster"),
 "beam":((83,55,46),"grain"),
 "roof":((105,58,73),"tiles"),
 "path":((124,113,84),"ashlar"),
 "lamp":((192,124,59),"lamp"),
 "glass":((70,128,135),"glass"),
 "bed":((92,91,128),"linen"),
 "bed_foot":((92,91,128),"linen_foot"),
 "metal":((66,91,99),"metal"),
 "moss":((58,101,85),"moss"),
 "foliage":((58,96,77),"foliage"),
}
def tile(name,c,kind):
    a=Art(32,32);r=random.Random("lanternmap:"+name)
    a.noise(0,0,32,32,c,r,8)
    if kind in ("ashlar","tiles"):
        step=8 if kind=="tiles" else 12
        for y in range(0,32,step):
            a.rect(0,y,32,1,shade(c,-35));a.rect(0,y+1,32,1,shade(c,14))
            for x in range((y//step%2)*8,32,16):
                a.rect(x,y,1,step,shade(c,-24))
        if kind=="tiles":
            for y in range(2,32,step): a.rect(0,y,32,2,shade(c,6))
    elif kind=="grain":
        for x in range(2,32,5):
            a.line(x,0,x-2,31,shade(c,r.randint(-20,16)))
        a.rect(1,0,2,32,shade(c,-19));a.rect(29,0,2,32,shade(c,17))
    elif kind=="plaster":
        for _ in range(16):
            x,y=r.randrange(32),r.randrange(32)
            a.rect(x,y,2,1,shade(c,-12))
        a.rect(0,0,32,1,shade(c,8))
    elif kind in ("pebbles","moss","foliage"):
        for _ in range(45):
            x,y=r.randrange(32),r.randrange(32)
            a.rect(x,y,r.randrange(1,4),r.randrange(1,3),shade(c,r.randint(-21,23)))
        if kind=="foliage":
            for x in range(3,30,7):
                a.line(x,30,x+3,2,shade(c,-20))
                a.line(x+1,15,x+6,11,shade(c,30))
    elif kind=="metal":
        a.rect(0,0,32,2,shade(c,20));a.rect(0,30,32,2,shade(c,-25))
        for x in (3,27):
            for y in (4,26):a.rect(x,y,2,2,(175,137,89))
    elif kind=="lamp":
        a.rect(0,0,32,32,(48,51,53));a.rect(5,3,22,26,(144,82,41));a.rect(8,5,16,22,(230,159,57))
        a.rect(11,8,10,16,(255,219,120));a.line(4,28,27,28,(94,65,46));a.rect(14,4,3,24,(111,76,53))
    elif kind=="glass":
        a.rect(0,0,32,32,(57,105,112));a.rect(2,2,28,28,(90,142,143,155))
        for i in (4,15):a.line(i,25,i+12,3,(172,212,206,180))
        a.rect(15,0,2,32,(69,94,94))
    elif kind in ("linen","linen_foot"):
        a.rect(0,0,32,6,(214,192,151) if kind=="linen" else (61,62,94));a.rect(0,26,32,6,(61,62,94))
        for x in (4,26):a.rect(x,6,2,20,(183,151,93))
        for i in range(10):a.line(11,9+i,20,9+i,shade(c,(i%4)*5))
    return a
def face_uv(x,y,w,h):
    return {d:{"uv":[x,y],"uv_size":[w,h]} for d in ("north","east","south","west","up","down")}
def cube(origin,size,tile=(0,0),uvsize=(16,16),pivot=None,rotation=None):
    c={"origin":origin,"size":size,"uv":face_uv(*tile,*uvsize)}
    if pivot is not None:c["pivot"]=pivot
    if rotation is not None:c["rotation"]=rotation
    return c
def bone(name,pivot,cubes,parent=None):
    d={"name":name,"pivot":pivot,"cubes":cubes}
    if parent:d["parent"]=parent
    return d
def geometry(identifier,bones,tw=128,th=128,ww=3,hh=3,off=[0,1,0]):
    return {"format_version":"1.12.0","minecraft:geometry":[{"description":{"identifier":"geometry.lanternmap."+identifier,"texture_width":tw,"texture_height":th,"visible_bounds_width":ww,"visible_bounds_height":hh,"visible_bounds_offset":off},"bones":bones}]}
def create_blocks():
    td={}
    for n,(c,k) in BLOCKS.items():
        tile(n,c,k).save(RP/"textures/blocks"/(n+".png"));td["lanternmap_"+n]={"textures":"textures/blocks/"+n}
        geo=n if n in ("bed","bed_foot") else "block"
        comp={"minecraft:geometry":"geometry.lanternmap."+geo,"minecraft:material_instances":{"*":{"texture":"lanternmap_"+n,"render_method":"alpha_test" if n=="glass" else "opaque","face_dimming":True}},"minecraft:destructible_by_mining":{"seconds_to_destroy":1.4},"minecraft:destructible_by_explosion":{"explosion_resistance":4}}
        if n=="lamp":comp["minecraft:light_emission"]=13
        if n=="glass":comp["minecraft:light_dampening"]=0
        if n in ("bed","bed_foot"):
            comp["minecraft:collision_box"]={"origin":[-8,0,-8],"size":[16,7,16]}
            comp["minecraft:selection_box"]={"origin":[-8,0,-8],"size":[16,7,16]}
        emit(BP/"blocks"/(n+".json"),{"format_version":"1.21.0","minecraft:block":{"description":{"identifier":"lanternmap:"+n},"components":comp}})
    emit(RP/"textures/terrain_texture.json",{"resource_pack_name":"lanternmap","texture_name":"atlas.terrain","padding":8,"num_mip_levels":4,"texture_data":td})
    emit(RP/"blocks.json",{"format_version":[1,1,0],**{"lanternmap:"+n:{"sound":"wood" if n in ("beam","bed","bed_foot") else "stone"} for n in BLOCKS}})
    emit(RP/"models/blocks/block.geo.json",geometry("block",[bone("root",[0,0,0],[cube([-8,0,-8],[16,16,16],(0,0),(32,32))])],32,32,2,2,[0,.5,0]))
    # Two adjacent bed cells share a continuous frame and 7-pixel mattress top.
    # Head is aligned to the map's negative-Z end, with a raised pillow only there.
    for bed_name in ("bed","bed_foot"):
        beds=[cube([-8,2,-8],[16,2,16],(0,26),(32,6)),
              cube([-8,4,-8],[16,3,16],(0,6),(32,20))]
        end=-7 if bed_name=="bed" else 4
        for x in (-7,4):beds.append(cube([x,0,end],[3,2,3],(0,26),(8,6)))
        if bed_name=="bed":
            beds.append(cube([-7,7,-7],[14,2,5],(0,0),(32,6)))
        emit(RP/"models/blocks"/(bed_name+".geo.json"),geometry(bed_name,[bone("root",[0,0,0],beds)],32,32,2,2,[0,.5,0]))
# Surface texture atlas: each bone uses a unique pixel art panel. Face panel includes two eyes,
# brows and stitched kerchief; fabric patterns, bands and patinated brass are drawn by hand.
PALETTES=[
 ((77,111,131),(168,92,67),(200,159,117),(47,36,44),(225,180,94)), # Nagi: blue shawl, copper braid
 ((56,111,104),(198,140,62),(178,130,91),(51,48,44),(237,203,140)), # Mitsu: sea green, brass
 ((92,82,112),(54,71,89),(155,104,80),(62,53,47),(193,158,105)), # Oru: violet leather
 ((115,120,80),(189,98,89),(206,160,123),(43,43,51),(226,204,148)), # Yuno: olive, coral
 ((141,75,53),(79,126,97),(189,143,105),(73,41,28),(223,194,123)), # Merchant: russet apron, jade collar
 ((102,57,86),(208,167,116),(214,163,127),(66,37,43),(226,211,161)), # Runa: plum dress, linen apron
 ((64,110,77),(153,104,57),(166,119,86),(41,37,30),(188,164,92)), # Toma: green work coat, ochre belt
]
# Original four-character atlas: each garment surface is directional and opaque.
# 32px face art, 32px tailored waistcoat, 16px material panels; no mirrored eyes on other faces.
def resident_texture(i):
    coat,accent,skin,hair,metal=PALETTES[i];r=random.Random(i+1371)
    a=Art(128,128,shade(coat,-30))
    for x,y,col in [(0,0,coat),(16,0,accent),(32,0,skin),(48,0,hair),(64,0,metal),(80,0,shade(coat,-22)),(96,0,(53,51,64)),(112,0,(76,48,47)),(0,16,shade(coat,8)),(16,16,shade(accent,12)),(32,16,skin),(48,16,hair),(64,16,metal),(80,16,shade(coat,-20))]:
        a.noise(x,y,16,16,col,r,4)
        for row in (2,10,15):a.line(x,y+row,x+15,y+row,shade(col,-7))
    # subtle leather, hair and metal detail
    for x in (49,53,57,61):
        a.line(x,0,x-1,15,shade(hair,20));a.line(x,16,x+1,31,shade(hair,12))
    for x in (2,13):
        a.rect(x,16,1,16,shade(coat,-20))
        a.rect(x,5,1,10,shade(coat,17))
    a.rect(97,11,14,2,(136,101,65));a.rect(113,12,14,2,(154,112,71))
    for x in (67,71,75):
        a.rect(x,3,2,8,shade(metal,18))
    # front face: softer shading, brows, black eyelash, colored iris, pupil and reflection.
    fx,fy=0,40
    for y in range(32):
        for x in range(32):
            light=12-round(abs(x-15.5)*1.25)-(5 if y>22 else 0)
            a.px(fx+x,fy+y,shade(skin,light+r.randint(-2,2)))
    irises=[(64,132,144),(142,101,50),(81,96,64),(121,91,124),(123,161,95),(110,87,145),(88,132,74)]
    for cx in (9,22):
        brow_y=10+(1 if i==2 else 0)
        a.line(cx-4,fy+brow_y+1,cx+3,fy+brow_y-(1 if cx==9 else -1),shade(hair,-8))
        a.line(cx-4,fy+14,cx+3,fy+14,shade(hair,-20))
        a.rect(cx-3,fy+15,7,3,(222,211,193))
        a.rect(cx-1,fy+15,3,4,irises[i])
        a.rect(cx,fy+15,2,3,shade(hair,-30))
        a.px(cx,fy+15,(252,242,214))
        a.line(cx-3,fy+19,cx+3,fy+19,shade(skin,-16))
    a.line(15,fy+16,14,fy+23,shade(skin,20));a.line(15,fy+23,18,fy+23,shade(skin,-17))
    for x in (4,25):a.rect(x,fy+22,4,2,shade(skin,-8))
    lip=shade(skin,-34)
    a.line(12,fy+27,19,fy+27,lip)
    if i in (0,3):
        a.px(11,fy+26,lip);a.px(20,fy+26,lip)
    elif i==1:
        a.rect(13,fy+26,6,1,shade(skin,24))
        a.px(20,fy+25,lip)
    else:
        a.px(11,fy+28,lip);a.px(20,fy+28,lip)
    a.line(14,fy+28,17,fy+28,shade(skin,15))
    # unique hairline silhouettes across the textured forehead.
    for x in range(32):
        depth=[4+((31-x)//7),5+(x%10<3)*3,3,4+abs(x-15)//5,5+abs(x-10)//7,5+abs(x-16)//8,3+(x%8<2)*2][i]
        for y in range(depth):a.px(x,fy+y,shade(hair,8+(x%5)*3))
    # front of coat: shaped panels, embroidered collar, diagonal closure, brass.
    x0,y0=40,40
    a.noise(x0,y0,32,32,coat,r,4)
    for y in range(32):
        seam=7+y//6
        a.px(x0+seam,y0+y,shade(coat,-23));a.px(x0+31-seam,y0+y,shade(coat,-23))
    for y in range(15):
        a.line(x0+max(0,y-2),y0+y,x0+min(12,y+2),y0+y,accent)
        a.line(x0+31-max(0,y-2),y0+y,x0+31-min(12,y+2),y0+y,accent)
    a.line(x0+18,y0+10,x0+15,y0+31,shade(coat,-26))
    for y in (14,21,28):a.rect(x0+16,y0+y,2,2,metal)
    if i==1:
        a.rect(x0+5,y0+19,22,12,shade(accent,-13));a.rect(x0+8,y0+20,16,7,shade(accent,5))
    if i==0:
        for n in range(4):a.line(x0+2,y0+24+n,x0+7,y0+19+n,metal)
    if i==2:
        a.line(x0+3,y0+1,x0+26,y0+31,shade(hair,20));a.line(x0+4,y0+1,x0+27,y0+31,metal)
    if i==3:
        for z in (4,25):a.line(x0+z,y0+18,x0+z+2,y0+31,metal)
    # independent head side atlas: ear/temple with swept hair
    for y in range(32):
        for x in range(32):
            col=hair if y<8 or x>20 else skin
            a.px(80+x,40+y,shade(col,r.randint(-3,3)))
    a.rect(94,56,6,9,shade(skin,-14));a.rect(95,57,3,6,shade(skin,8))
    # Handcrafted, neutral tool palette, separate from the clothing UVs.
    # x=0..112 / y=80: hardwood, steel, bronze, copper, soup, paper, oil, glowing glass.
    tool_cols=[(116,76,46),(104,129,139),(184,145,70),(145,84,53),(175,124,62),(214,194,148),(51,99,96),(247,195,90)]
    for k,col in enumerate(tool_cols):
        x=k*16; y=80
        a.noise(x,y,16,16,col,r,4)
        a.line(x,y,x+15,y,shade(col,19));a.line(x,y+15,x+15,y+15,shade(col,-20))
        if k==0:
            for xx in (3,8,13):a.line(x+xx,y,x+xx-2,y+15,shade(col,-16))
        elif k in (1,2,3):
            for xx in (2,12):a.rect(x+xx,y+5,2,2,shade(col,-29))
        elif k==4:
            for xx,yy in ((3,5),(11,8),(6,12)):a.rect(x+xx,y+yy,2,2,(102,124,61))
        elif k==5:
            for yy in (4,7,10):a.line(x+3,y+yy,x+12,y+yy,shade(col,-30))
        elif k==7:a.rect(x+5,y+3,6,10,(255,229,149))
    a.save(RP/"textures/entity"/("resident_"+str(i)+".png"))

def resident_geometry():
    def part(o,s,uv,front=None):
        c=cube(o,s,uv)
        if front:c["uv"]["north"]={"uv":list(front),"uv_size":[32,32]}
        return c
    def face():
        head=part([-3.15,23.4,-2.45],[6.3,5.7,5.1],(32,16),(0,40))
        for side in ("east","west"):head["uv"][side]={"uv":[80,40],"uv_size":[32,32]}
        head["uv"]["south"]={"uv":[48,0],"uv_size":[16,16]}
        return head
    def person(i):
        width=[4.25,4.05,4.8,3.95][i]
        torso=part([-width,15,-2.35],[2*width,6.4,4.7],(0,0),(40,40))
        bones=[
            bone("root",[0,1,0],[]),
            bone("hips",[0,13,0],[part([-3.5,10.8,-2.25],[7,4.1,4.5],(80,0)),part([-3.8,12.8,-2.45],[7.6,1.2,4.9],(112,0)),part([-.8,12.8,-2.85],[1.6,1.2,.5],(64,0))],"root"),
            bone("torso",[0,13,0],[torso,part([-3.4,14,-2.1],[6.8,1.3,4.2],(0,0)),part([-2.5,21.1,-1.8],[5,1.3,3.6],(16,0)),part([-1.3,21.8,-1.15],[2.6,2,2.3],(32,16))],"hips"),
            bone("head",[0,22,0],[face(),part([-2.65,22.6,-2.3],[5.3,1.1,4.7],(32,16)),part([-.48,25.2,-2.95],[.96,1.25,.55],(32,16)),part([-2.9,28.5,-2.45],[5.8,1.3,5.2],(48,0)),part([-2.35,29.6,-2],[4.7,.9,4.5],(48,0)),part([-3.25,25.7,1.8],[6.5,3.7,1.45],(48,16)),part([-3.65,25.1,-.45],[.8,1.7,1.6],(32,16)),part([2.85,25.1,-.45],[.8,1.7,1.6],(32,16))],"torso"),
            bone("leftarm",[width,20.2,0],[part([width-.25,17,-1.75],[2.9,3.7,3.5],(0,16)),part([width+.05,13,-1.4],[2.25,4.2,2.8],(0,16)),part([width+.1,12.45,-1.3],[2.1,.9,2.6],(16,16)),part([width+.2,10.6,-1.1],[1.8,2.05,2.2],(32,16))],"torso"),
            bone("rightarm",[-width,20.2,0],[part([-width-2.65,17,-1.75],[2.9,3.7,3.5],(0,16)),part([-width-2.3,13,-1.4],[2.25,4.2,2.8],(0,16)),part([-width-2.2,12.45,-1.3],[2.1,.9,2.6],(16,16)),part([-width-2,10.6,-1.1],[1.8,2.05,2.2],(32,16))],"torso"),
            bone("leftleg",[2,12,0],[part([.5,7,-1.75],[3.1,5.2,3.5],(80,16)),part([.7,3,-1.4],[2.7,4.2,2.8],(80,16)),part([.5,0,-2.7],[3.1,3.8,4.7],(96,0))],"hips"),
            bone("rightleg",[-2,12,0],[part([-3.6,7,-1.75],[3.1,5.2,3.5],(80,16)),part([-3.4,3,-1.4],[2.7,4.2,2.8],(80,16)),part([-3.6,0,-2.7],[3.1,3.8,4.7],(96,0))],"hips"),
            bone("satchel",[-3,15,2.4],[part([-3.9,11.3,2.3],[3,4,1.6],(112,0)),part([-4,14.5,2.5],[3.2,1,1.5],(64,16))],"torso")
        ]
        by={b["name"]:b["cubes"] for b in bones}
        if i==0: # travelling cartographer: brass scarf clasp, long layered braid, flared split coat
            by["head"] += [part([-3.05,27.3,-2.55],[1.55,2.5,.7],(48,0)),part([-3.15,23.5,2.7],[1.6,5.3,1.5],(48,16)),part([-2.8,21.5,2.8],[1.3,2.3,1.3],(16,0))]
            by["torso"] += [part([-4.65,19.6,-2.5],[9.3,1.7,5.3],(16,0)),part([-2.8,18,-2.9],[1.2,2.6,.6],(16,0)),part([-2.8,19.3,-3.15],[1.1,1.2,.4],(64,0))]
            by["hips"] += [part([-3.8,9.8,1.1],[3.6,3.6,1.4],(0,0)),part([.2,9.8,1.1],[3.6,3.6,1.4],(0,0))]
        elif i==1: # artificer: asymmetrical waved hair, goggles parked on crown, apron & tool belt
            by["head"] += [part([-3,28.1,-2.65],[1.8,2.6,1.1],(48,0)),part([.5,28.4,-2.6],[2.6,2.9,1.2],(48,0)),part([-3.2,29.2,-2.8],[6.4,1,.7],(64,0)),part([-2.6,29,-3.1],[1.8,1.7,.85],(96,0)),part([.8,29,-3.1],[1.8,1.7,.85],(96,0))]
            by["torso"] += [part([-2.9,14,-2.7],[5.8,5.3,.55],(16,0),(40,40)),part([2.2,12.7,-2.8],[1.3,2.4,.7],(64,16))]
            by["leftarm"] += [part([width-.1,14.3,-1.65],[2.6,1.5,3.3],(112,0))]
        elif i==2: # elder routekeeper: heavy coat, high collar, thick beard, low crown and pack
            by["head"] += [part([-2.7,22.8,-2.8],[5.4,1.75,.9],(48,16)),part([-1.5,22.05,-2.9],[3,1,.8],(48,0)),part([-3.5,28.9,-2.7],[7,1.2,5.7],(80,0)),part([-4.2,28.8,-3.1],[8.4,.45,6.7],(112,0))]
            by["torso"] += [part([-4.8,20,-2.6],[9.6,1.5,5.3],(80,0)),part([-3.8,14.5,2],[7.6,6.6,3.7],(112,0)),part([-3.9,20.2,2],[7.8,1.3,3.8],(64,16))]
        else: # herbalist: petal hood, longer mantle, brooch, tied herbs
            by["head"] += [part([-3.8,25.2,-1.5],[1.1,4.5,4.3],(16,0)),part([2.7,25.2,-1.5],[1.1,4.5,4.3],(16,0)),part([-3.1,28.3,1.4],[6.2,2.5,2.1],(16,0)),part([-2.3,30,-.7],[4.6,1.2,3],(16,16))]
            by["torso"] += [part([-4.45,20,-2.45],[8.9,1.7,5.1],(16,0)),part([-3.9,12.5,2.05],[7.8,7.8,1],(0,16)),part([-.65,18.2,-2.9],[1.3,1.6,.55],(64,0))]
            by["satchel"] += [part([-3.5,15,2.8],[1.7,2.4,1.1],(16,16))]
            by["hips"] += [part([-3.9,7.7,1.7],[3.7,4.1,1.1],(0,16)),part([.2,7.7,1.7],[3.7,4.1,1.1],(0,16))]
        # Props are children of the hand/arm bones and have no collision or gameplay item.
        # They are shown only when the render controller says the NPC is actually working.
        R=-width-1.1; L=width+1.1
        def prop_at(x,y,z,parts):
            return [part([x+o[0],y+o[1],z+o[2]],sz,(material*16,80))
                    for o,sz,material in parts]
        # Hands in neutral local coordinates; state animation raises them in front of the torso.
        if i==0: # Innkeeper: soup kettle and long ladle
            left=[([-2.1,-1.9,-2.3],[4.2,2.5,3.8],3),([-2.4,.45,-2.6],[4.8,.45,4.4],2),([-1.8,.9,-1.9],[3.6,.25,3.2],4),([-2.6,-1.1,-.9],[.6,1.5,1.2],1),([2,-1.1,-.9],[.6,1.5,1.2],1)]
            right=[([-.24,-.5,-.24],[.48,6,.48],0),([-.8,5,-.9],[1.6,.75,1.8],1),([-.55,5.75,-.65],[1.1,.18,1.3],3)]
        elif i==1: # Workshop apprentice: forge hammer + metal fitting
            right=[([-.36,-.7,-.38],[.72,5.9,.76],0),([-1.65,4.35,-1.1],[3.3,1.8,2.2],1),([-1.75,4.25,-1.18],[.55,2,2.36],2),([1.2,4.25,-1.18],[.55,2,2.36],2)]
            left=[([-1.2,-.7,-1.3],[2.4,.6,2.6],1),([-1.3,-.1,-1.4],[.55,1,2.8],2),([.75,-.1,-1.4],[.55,1,2.8],2),([-.7,.1,-.7],[1.4,.5,1.4],1)]
        elif i==2: # Courier: small parcel with reinforced edges, address card and rope tie
            left=[([-4.3,-2.2,-2.75],[5.8,3.8,4.6],0),([-4.45,-2.3,-2.9],[6.1,.35,4.9],2),([-4.45,1.25,-2.9],[6.1,.35,4.9],2),([-2.05,1.6,-2.5],[.4,.18,4.3],3),([-1.5,.15,-2.92],[2.3,1.15,.12],5)]
            right=[([-.35,-.25,-.7],[.7,.5,1.4],0)] # no separate carried item; grip near parcel
        else: # Shelter resident: oil flask and glazed lantern
            left=[([-1.5,-2.7,-1.5],[3,2.7,3],7),([-1.68,-3,-1.68],[3.36,.45,3.36],2),([-1.68,-.15,-1.68],[3.36,.45,3.36],2),([-.9,.25,-.9],[1.8,.55,1.8],1),([-.3,.8,-.3],[.6,1.05,.6],2)]
            for xx in (-1.6,1.25):
                for zz in (-1.6,1.25):left.append(([xx,-2.65,zz],[.35,2.6,.35],2))
            right=[([-1.05,-2.25,-1.05],[2.1,2.6,2.1],6),([-.8,.1,-.8],[1.6,.6,1.6],3),([-.45,.7,-.45],[.9,1.3,.9],6),([-.55,1.8,-.55],[1.1,.45,1.1],2)]
        bones.extend([bone("work_tool_left",[L,11.6,0],prop_at(L,11.6,-.5,left),"leftarm"),
                      bone("work_tool_right",[R,11.6,0],prop_at(R,11.6,-.5,right),"rightarm")])
        # A real cargo lot is shown only when the shared ledger identifies this carrier.
        # Planks/parts are held across both hands, using existing original hardwood and bronze textures.
        wood=[part([-5.8,15.5,-8.3],[11.6,1.4,3.1],(0,80)),part([-5.2,17,-7.8],[10.4,1.35,3.05],(0,80)),part([-5.6,18.4,-8.1],[11.2,1.2,2.85],(0,80))]
        for x in (-3.8,3.2):wood.append(part([x,15.3,-8.5],[.7,4.5,3.8],(32,80)))
        parts=[part([-5.6,15.2,-8.1],[11.2,4.2,4.1],(16,80)),part([-5.9,15.1,-8.35],[11.8,.45,4.6],(32,80)),part([-5.9,19.05,-8.35],[11.8,.45,4.6],(32,80))]
        for x in (-4,3.3):parts.append(part([x,15.3,-8.4],[.7,4.1,4.35],(0,80)))
        grain=[part([-4.8,15.4,-8.5],[9.6,4.6,4.2],(16,80)),part([-4.5,20,-8],[9,1.1,3.1],(16,80)),part([-5,15.2,-8.8],[10,.45,4.8],(32,80)),part([-5,18,-8.8],[10,.5,4.8],(32,80))]
        bones.extend([bone("cargo_grain",[0,17,-6],grain,"torso"),bone("cargo_wood",[0,17,-6],wood,"torso"),bone("cargo_parts",[0,17,-6],parts,"torso")])
        # Scale silhouette without changing the shared parent graph. Preserve root
        # pivot for sleep alignment; keep tallest character inside the bed span.
        sx,sy=[(1.0,1.0),(.95,.94),(1.035,.99),(.91,.96)][i]
        for b in bones:
            if b["name"]=="root":continue
            b["pivot"][0]=round(b["pivot"][0]*sx,3);b["pivot"][1]=round(b["pivot"][1]*sy,3)
            for c in b["cubes"]:
                for key in ("origin","size"):
                    c[key][0]=round(c[key][0]*sx,3);c[key][1]=round(c[key][1]*sy,3)
        return bones
    # Full Nagi fallback if a client does not yet receive the synchronized variant.
    base=person(0)
    emit(RP/"models/entity/resident.geo.json",geometry("resident",base,128,128,4,3,[0,1.0,0]))
    for i in range(4):
        standing=person(i)
        emit(RP/"models/entity"/("resident_"+str(i)+".geo.json"),geometry("resident_"+str(i),standing,128,128,4,3,[0,1.0,0]))
        # Bake sleep pose in the mattress coordinate frame; no animated root translation.
        from copy import deepcopy
        visible=[(b["name"],c) for b in standing if not b["name"].startswith(("work_tool_","cargo_")) and b["name"]!="satchel" for c in b["cubes"]]
        scale=.90
        back=max(c["origin"][2]+c["size"][2] for name,c in visible if name!="head")
        headback=max(c["origin"][2]+c["size"][2] for name,c in visible if name=="head")
        ymid=max(c["origin"][1]+c["size"][1] for _,c in visible)/2
        faces={"north":"up","south":"down","up":"south","down":"north","east":"east","west":"west"}
        cubes=[]
        for name,original in visible:
            c=deepcopy(original)
            x,y,z=c["origin"];w,h,d=c["size"]
            c["origin"]=[round(x*scale,4),round(((headback if name=="head" else back)-z-d)*scale+.04+(1.5 if name=="head" else 0),4),round((y-ymid)*scale,4)]
            c["size"]=[round(w*scale,4),round(d*scale,4),round(h*scale,4)]
            c["uv"]={faces[k]:v for k,v in c["uv"].items()}
            cubes.append(c)
        emit(RP/"models/entity"/("resident_sleep_"+str(i)+".geo.json"),geometry("resident_sleep_"+str(i),[bone("root",[0,0,0],cubes)],128,128,4,2,[0,.5,0]))
def monster_texture():
    a=Art(128,128);r=random.Random("kokuashi")
    for x,y,col in [(0,0,(46,67,79)),(16,0,(83,125,129)),(32,0,(171,146,99)),(48,0,(62,43,62)),(64,0,(110,76,110)),(80,0,(166,174,146)),(96,0,(41,45,58)),(112,0,(122,180,160))]:
        panel(a,x,y,16,col,r)
        for j in (4,11):a.line(x+1,y+j,x+14,y+j,shade(col,19))
    # shell growth rings and luminous membrane
    for j in (1,5,9,13):
        a.line(16+j,1,16+7,8,shade((83,125,129),25))
        a.line(16+7,8,16+j,14,shade((83,125,129),-20))
    for x in range(66,79,3):
        a.line(x,1,x-1,14,(177,177,136))
        a.px(x,8,(217,248,184))
    a.save(RP/"textures/entity/kokuashi.png")
def monster_geometry():
    bones=[bone("root",[0,10,0],[]),bone("chassis",[0,22,0],[cube([-4,18,-5],[8,7,10],(0,0)),cube([-5,25,-6],[10,3,12],(16,0)),cube([-4,15,-5],[8,3,10],(48,0))],"root"),
      bone("membrane",[0,23,-5],[cube([-4,11,-6],[8,12,1],(64,0)),cube([-3,6,-6],[6,5,1],(112,0)),cube([-1,4,-6],[2,2,1],(80,0))],"chassis")]
    # Four asymmetrical overlapping shell petals opening around longitudinal axis
    for s in (-1,1):
        side="l" if s>0 else "r"
        for j,z in enumerate((-5,1)):
            px=s*3
            bones.append(bone("shell_"+side+str(j),[px,27,z],[cube([0 if s>0 else -7,26,z-4],[7,3,7],(16,0),pivot=[px,27,z],rotation=[0,0,s*-12]),cube([4 if s>0 else -7,27,z-3],[3,1,5],(32,0))],"chassis"))
        for j,z in enumerate((-5,0,5)):
            x=s*4; knee=s*(10+(j==1)*2)
            nm="leg_"+side+str(j)
            bones.append(bone(nm,[x,20,z],[cube([x if s>0 else knee,19,z-1],[abs(knee-x),2,2],(0,0)),cube([knee-1,17,z-1],[2,3,2],(32,0))],"chassis"))
            bones.append(bone(nm+"_shin",[knee,18,z],[cube([knee-1,2,z-1],[2,16,2],(96,0),pivot=[knee,18,z],rotation=[0,0,-s*12]),cube([knee-2,0,z-1],[4,3,2],(80,0))],nm))
    emit(RP/"models/entity/kokuashi.geo.json",geometry("kokuashi",bones,128,128,5,4,[0,1.3,0]))
def entities():
    res={"format_version":"1.21.0","minecraft:entity":{"description":{"identifier":"lanternmap:resident","is_spawnable":False,"is_summonable":True,"properties":{"lanternmap:variant":{"type":"int","range":[0,3],"default":0,"client_sync":True},"lanternmap:lying":{"type":"bool","default":False,"client_sync":True}}},"components":{"minecraft:type_family":{"family":["lanternmap_resident"]},"minecraft:health":{"value":30,"max":30},"minecraft:collision_box":{"width":.65,"height":1.9},"minecraft:physics":{"has_gravity":True,"has_collision":True},"minecraft:movement":{"value":.2},"minecraft:movement.basic":{},"minecraft:jump.static":{},"minecraft:navigation.walk":{"can_path_over_water":False,"can_pass_doors":True,"can_open_doors":True,"avoid_water":True,"avoid_damage_blocks":True},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:nameable":{"always_show":True},"minecraft:persistent":{}}}}
    mon={"format_version":"1.21.0","minecraft:entity":{"description":{"identifier":"lanternmap:kokuashi","is_spawnable":False,"is_summonable":True,"properties":{"lanternmap:alert":{"type":"bool","default":False,"client_sync":True}}},"components":{"minecraft:type_family":{"family":["lanternmap_kokuashi"]},"minecraft:health":{"value":36,"max":36},"minecraft:collision_box":{"width":1.45,"height":1.7},"minecraft:physics":{"has_gravity":True,"has_collision":True},"minecraft:movement":{"value":.11},"minecraft:movement.basic":{},"minecraft:jump.static":{},"minecraft:navigation.walk":{"avoid_water":True,"avoid_damage_blocks":True},"minecraft:behavior.random_stroll":{"priority":3,"speed_multiplier":.6,"xz_dist":6,"y_dist":2},"minecraft:behavior.random_look_around":{"priority":4},"minecraft:persistent":{}}}}
    for key in ("minecraft:behavior.random_stroll","minecraft:behavior.random_look_around"): mon["minecraft:entity"]["components"].pop(key,None)
    resident=res["minecraft:entity"]
    for prop in ("lanternmap:working","lanternmap:talking","lanternmap:civic_work"):
        resident["description"]["properties"][prop]={"type":"bool","default":False,"client_sync":True}
    resident["description"]["properties"]["lanternmap:carrying"]={"type":"int","range":[0,3],"default":0,"client_sync":True}
    resident["components"]["minecraft:interact"]={"interactions":[{"cooldown":0.0,"use_item":False,"swing":False,"interact_text":"action.interact.lanternmap.talk","on_interact":{"filters":{"test":"is_family","subject":"other","value":"player"},"event":"lanternmap:talk","target":"self"}}]}
    resident["events"]={"lanternmap:talk":{}}
    emit(BP/"entities/resident.json",res);emit(BP/"entities/kokuashi.json",mon)
    def client(id,textures,animations,controller):
        return {"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"lanternmap:"+id,"materials":{"default":"entity" if id=="resident" else "entity_alphatest"},"textures":textures,"geometry":{"default":"geometry.lanternmap."+id,**({**{"form"+str(i):"geometry.lanternmap.resident_"+str(i) for i in range(4)},**{"sleep"+str(i):"geometry.lanternmap.resident_sleep_"+str(i) for i in range(4)}} if id=="resident" else {})},"animations":animations,"scripts":{"animate":["behavior"]},"render_controllers":[controller]}}}
    emit(RP/"entity/resident.entity.json",client("resident",{"skin"+str(i):"textures/entity/resident_"+str(i) for i in range(4)},{"walk":"animation.lanternmap.resident.walk","idle":"animation.lanternmap.resident.idle","lie":"animation.lanternmap.resident.lie","talk":"animation.lanternmap.resident.talk","carry":"animation.lanternmap.resident.carry","carrywalk":"animation.lanternmap.resident.carrywalk",**{"work"+str(i):"animation.lanternmap.resident.work"+str(i) for i in range(4)},"behavior":"controller.animation.lanternmap.resident"},"controller.render.lanternmap.resident"))
    emit(RP/"entity/kokuashi.entity.json",client("kokuashi",{"default":"textures/entity/kokuashi"},{"walk":"animation.lanternmap.kokuashi.walk","idle":"animation.lanternmap.kokuashi.idle","alert":"animation.lanternmap.kokuashi.alert","behavior":"controller.animation.lanternmap.kokuashi"},"controller.render.lanternmap.kokuashi"))
    emit(RP/"render_controllers/lanternmap.render_controllers.json",{"format_version":"1.8.0","render_controllers":{"controller.render.lanternmap.resident":{"arrays":{"textures":{"Array.skins":["Texture.skin0","Texture.skin1","Texture.skin2","Texture.skin3"]},"geometries":{"Array.forms":["Geometry.form0","Geometry.form1","Geometry.form2","Geometry.form3","Geometry.sleep0","Geometry.sleep1","Geometry.sleep2","Geometry.sleep3"]}},"geometry":"Array.forms[query.property('lanternmap:variant') + (query.property('lanternmap:lying') ? 4 : 0)]","part_visibility":[{"work_tool*":"query.property('lanternmap:working') && !query.property('lanternmap:lying') && !query.property('lanternmap:talking') && query.modified_move_speed <= 0.03 && query.property('lanternmap:carrying') == 0 && (!query.property('lanternmap:civic_work') || query.property('lanternmap:variant') == 1)"},{"cargo_wood":"query.property('lanternmap:carrying') == 1 && !query.property('lanternmap:lying')"},{"cargo_parts":"query.property('lanternmap:carrying') == 2 && !query.property('lanternmap:lying')"},{"cargo_grain":"query.property('lanternmap:carrying') == 3 && !query.property('lanternmap:lying')"}],"materials":[{"*":"Material.default"}],"textures":["Array.skins[query.property('lanternmap:variant')]"]},"controller.render.lanternmap.kokuashi":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]}}})
    anims={
      "animation.lanternmap.resident.idle":{"loop":True,"bones":{"torso":{"rotation":[0,0,"math.sin(query.anim_time * 82) * 0.8"],"position":[0,"math.sin(query.anim_time * 82) * 0.18",0]},"head":{"rotation":["math.sin(query.anim_time * 53) * 1.8","math.sin(query.anim_time * 43) * 3",0]},"leftarm":{"rotation":[0,0,-2]},"rightarm":{"rotation":[0,0,2]}}},
      "animation.lanternmap.resident.walk":{"loop":True,"bones":{"rightleg":{"rotation":["math.cos(query.anim_time * 380) * 22",0,0]},"leftleg":{"rotation":["math.cos(query.anim_time * 380 + 180) * 22",0,0]},"rightarm":{"rotation":["math.cos(query.anim_time * 380 + 180) * 16",0,0]},"leftarm":{"rotation":["math.cos(query.anim_time * 380) * 22",0,0]},"torso":{"rotation":[2,0,0]}}},
      "animation.lanternmap.resident.carry":{"loop":True,"bones":{"leftarm":{"rotation":[66,0,-9]},"rightarm":{"rotation":[66,0,9]},"torso":{"rotation":[3,0,0],"position":[0,"math.sin(query.anim_time * 100) * 0.08",0]},"head":{"rotation":[5,0,0]}}},
      "animation.lanternmap.resident.carrywalk":{"loop":True,"bones":{"leftarm":{"rotation":[66,0,-9]},"rightarm":{"rotation":[66,0,9]},"leftleg":{"rotation":["math.cos(query.anim_time * 380 + 180) * 19",0,0]},"rightleg":{"rotation":["math.cos(query.anim_time * 380) * 19",0,0]},"torso":{"rotation":[4,0,0],"position":[0,"math.sin(query.anim_time * 760) * 0.12",0]},"head":{"rotation":[5,0,0]}}},
      "animation.lanternmap.resident.lie":{"loop":True,"bones":{"root":{"rotation":[0,0,0],"position":[0,0,0]}}},
      # Relaxed conversational gestures (no locomotion, no seated pose). Server owns
      # the character's yaw/actual conversation-target selection.
      "animation.lanternmap.resident.talk":{"loop":True,"bones":{"head":{"rotation":["-3 + math.sin(query.anim_time * 113) * 3","math.sin(query.anim_time * 42) * 2",0]},"torso":{"rotation":[1,0,"math.sin(query.anim_time * 60) * 1.1"]},"rightarm":{"rotation":["18 + math.sin(query.anim_time * 125) * 12",0,6]},"leftarm":{"rotation":["8 + math.sin(query.anim_time * 88) * 5",0,-4]}}},
      # Positive X makes hands move towards model front. Every job has a distinct
      # stance and pace; only tools/limbs move while feet remain planted.
      "animation.lanternmap.resident.work0":{"loop":True,"bones":{"head":{"rotation":[12,0,0]},"torso":{"rotation":[4,0,0]},"leftarm":{"rotation":[64,0,-16]},"rightarm":{"rotation":["58 + math.sin(query.anim_time * 140) * 8","math.sin(query.anim_time * 140) * 9",20]},"work_tool_left":{"rotation":[-63,0,15]},"work_tool_right":{"rotation":[-28,0,0]}}},
      "animation.lanternmap.resident.work1":{"loop":True,"bones":{"head":{"rotation":[9,0,0]},"torso":{"rotation":["3 + math.sin(query.anim_time * 220) * 2",0,0]},"leftarm":{"rotation":[63,0,-18]},"rightarm":{"rotation":["65 + math.sin(query.anim_time * 220) * 26",0,13]},"work_tool_left":{"rotation":[-63,0,18]},"work_tool_right":{"rotation":[-10,0,0]}}},
      "animation.lanternmap.resident.work2":{"loop":True,"bones":{"head":{"rotation":["8 + math.sin(query.anim_time * 65) * 5","math.sin(query.anim_time * 45) * 7",0]},"torso":{"rotation":[3,0,0]},"leftarm":{"rotation":[58,0,-18]},"rightarm":{"rotation":[58,0,18]},"work_tool_left":{"rotation":[-58,0,18]},"work_tool_right":{"rotation":[-58,0,-18]}}},
      "animation.lanternmap.resident.work3":{"loop":True,"bones":{"head":{"rotation":[11,0,"math.sin(query.anim_time * 52) * 3"]},"torso":{"rotation":[4,0,0]},"leftarm":{"rotation":[63,0,-13]},"rightarm":{"rotation":["62 + math.sin(query.anim_time * 90) * 8",0,18]},"work_tool_left":{"rotation":[-62,0,13]},"work_tool_right":{"rotation":["-55 + math.sin(query.anim_time * 90) * 23",0,-18]}}},
      "animation.lanternmap.kokuashi.idle":{"loop":True,"bones":{"membrane":{"rotation":["math.sin(query.anim_time * 180) * 9",0,"math.sin(query.anim_time * 170) * 7"]},**{"shell_"+s+str(j):{"rotation":[0,0,f"math.sin(query.anim_time * 120 + {j*30}) * {10 if s=='l' else -10}"]} for s in ("l","r") for j in range(2)}}},
      "animation.lanternmap.kokuashi.alert":{"loop":True,"bones":{"chassis":{"position":[0,"math.sin(query.anim_time * 250) * 1.2",0]},"membrane":{"rotation":["math.sin(query.anim_time * 440) * 20",0,"math.sin(query.anim_time * 350) * 12"],"scale":[1.1,1.25,1]} ,**{"shell_"+s+str(j):{"rotation":[0,0,f"{36 if s=='l' else -36} + math.sin(query.anim_time * 280 + {j*30}) * 12"]} for s in ("l","r") for j in range(2)}}},
      "animation.lanternmap.kokuashi.walk":{"loop":True,"bones":{**{"leg_"+s+str(j):{"rotation":[f"math.cos(query.anim_time * 320 + {j*120+(180 if s=='r' else 0)}) * 20",0,0]} for s in ("l","r") for j in range(3)},**{"leg_"+s+str(j)+"_shin":{"rotation":[f"math.sin(query.anim_time * 320 + {j*120+(180 if s=='r' else 0)}) * 17",0,0]} for s in ("l","r") for j in range(3)},"membrane":{"rotation":["math.sin(query.anim_time * 320) * 10",0,0]}}}
    }
    emit(RP/"animations/lanternmap.animation.json",{"format_version":"1.8.0","animations":anims})
    moving="query.modified_move_speed > 0.03"
    lying="query.property('lanternmap:lying')"
    talking="query.property('lanternmap:talking')"
    working="query.property('lanternmap:working')"
    # Every state uses the same ordered target selection. Conditions explicitly exclude
    # higher-priority states; no intermediate idle transition on simultaneous changes.
    cargo="query.property('lanternmap:carrying') > 0"
    no_cargo=" && !("+cargo+")"
    predicates={"lie":lying,"carrywalk":"!"+lying+" && ("+cargo+") && ("+moving+")","carry":"!"+lying+" && ("+cargo+") && !("+moving+")","talk":"!"+lying+no_cargo+" && "+talking,
                "walk":"!"+lying+no_cargo+" && !"+talking+" && ("+moving+")",
                "work":"!"+lying+no_cargo+" && !"+talking+" && !("+moving+") && "+working,
                "idle":"!"+lying+no_cargo+" && !"+talking+" && !("+moving+") && !"+working}
    resident_states={state:{"animations":([{"work"+str(i):"query.property('lanternmap:variant') == "+str(i)} for i in range(4)] if state=="work" else [state]),
                         "transitions":[{target:cond} for target,cond in predicates.items() if target!=state],"blend_transition":.12}
                     for state in predicates}
    emit(RP/"animation_controllers/lanternmap.animation_controllers.json",{"format_version":"1.10.0","animation_controllers":{
      "controller.animation.lanternmap.resident":{"initial_state":"idle","states":resident_states},
      "controller.animation.lanternmap.kokuashi":{"initial_state":"idle","states":{"idle":{"animations":["idle"],"transitions":[{"alert":"query.property('lanternmap:alert')"},{"walk":moving}],"blend_transition":.2},"walk":{"animations":["walk"],"transitions":[{"alert":"query.property('lanternmap:alert')"},{"idle":"!("+moving+")"}],"blend_transition":.2},"alert":{"animations":["alert"],"transitions":[{"idle":"!query.property('lanternmap:alert')"}],"blend_transition":.12}}}
    }})
def language():
    names={"ground":"風紋土","stone":"灯街道石","plaster":"絹灰壁","beam":"赤樹梁","roof":"縞瓦","path":"敷路石","lamp":"共鳴灯","glass":"霞硝子","bed":"宿布の寝台","metal":"青錆鋼","moss":"翠苔石","foliage":"棘葉"}
    names["bed_foot"]="\u5bdd\u53f0\uff08\u8db3\u5074\uff09"
    for lang in ("ja_JP","en_US"):
        lines=["entity.lanternmap:resident.name="+("住民" if lang=="ja_JP" else "Resident"),"entity.lanternmap:kokuashi.name="+("刻脚" if lang=="ja_JP" else "Kokuashi")]
        lines.append("action.interact.lanternmap.talk="+("\u8a71\u3059" if lang=="ja_JP" else "Talk"))
        for k,n in names.items():lines.append("tile.lanternmap:"+k+".name="+(n if lang=="ja_JP" else k.capitalize()))
        path=RP/"texts"/(lang+".lang");path.parent.mkdir(parents=True,exist_ok=True);path.write_text("\n".join(lines)+"\n",encoding="utf-8")
    emit(RP/"texts/languages.json",["ja_JP","en_US"])
def main():
    create_blocks()
    for i in range(4):resident_texture(i)
    resident_geometry();monster_texture();monster_geometry();entities();language()
    print("Generated",len(BLOCKS),"original blocks, four resident palettes, resident and Kokuashi models/animations.")
if __name__=="__main__":main()
