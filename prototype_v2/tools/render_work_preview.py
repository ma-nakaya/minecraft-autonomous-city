"""Offline orthographic render of Bedrock cube meshes/UVs. Not Minecraft client output."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
import json, math
BASE=Path(__file__).resolve().parents[1]
RP=BASE/"resource_pack"
W,H=1540,940
sheet=Image.new("RGB",(W,H),(31,39,48))
draw=ImageDraw.Draw(sheet)
try:
    font=ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf",23)
    title=ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf",34)
except:font=title=ImageFont.load_default()
draw.text((35,20),"LANTERNMAP / RESIDENT PROFESSIONS",font=title,fill=(232,222,194))
draw.text((35,65),"Work motion snapshots of source geometry/UVs  |  not an in-game capture",font=font,fill=(155,182,185))
def render(idx,cx,cy,angle,scale,time,state,cargo=0):
    animations=json.loads((RP/"animations/lanternmap.animation.json").read_text())["animations"]
    pose=animations["animation.lanternmap.resident."+("work"+str(idx) if state=="work" else state)]["bones"]
    def scalar(v):
        if isinstance(v,(int,float)):return v
        expr=v.replace("query.anim_time","t").replace("math.sin","sind").replace("math.cos","cosd")
        return eval(expr,{"__builtins__":{}},{"t":time,"sind":lambda a:math.sin(math.radians(a)),"cosd":lambda a:math.cos(math.radians(a))})
    def rotate(p,r):
        x,y,z=p
        a,b,c=[math.radians(scalar(v)) for v in r]
        y,z=y*math.cos(a)-z*math.sin(a),y*math.sin(a)+z*math.cos(a)
        x,z=x*math.cos(b)+z*math.sin(b),-x*math.sin(b)+z*math.cos(b)
        x,y=x*math.cos(c)-y*math.sin(c),x*math.sin(c)+y*math.cos(c)
        return x,y,z
    geo=json.loads((RP/"models/entity"/f"resident_{idx}.geo.json").read_text())["minecraft:geometry"][0]
    tex=Image.open(RP/"textures/entity"/f"resident_{idx}.png").convert("RGB")
    by={b["name"]:b for b in geo["bones"]}
    def bone_pose(name,p,normal=False):
        b=by[name];opt=pose.get(name,{});pivot=[0,0,0] if normal else b["pivot"]
        q=rotate([v-k for v,k in zip(p,pivot)],opt.get("rotation",[0,0,0]))
        trans=[0,0,0] if normal else opt.get("position",[0,0,0])
        result=[v+k+scalar(t) for v,k,t in zip(q,pivot,trans)]
        return bone_pose(b["parent"],result,normal) if "parent" in b else result
    theta=math.radians(angle)
    def transform(p):
        x,y,z=p;u=x*math.cos(theta)+z*math.sin(theta);d=x*math.sin(theta)-z*math.cos(theta)
        return (cx+u*scale,cy-y*scale+d*scale*.18,d+y*.18)
    faces=[]
    for bone in geo["bones"]:
        if state!="work" and bone["name"].startswith("work_tool"):continue
        if bone["name"]=="cargo_wood" and cargo!=1:continue
        if bone["name"]=="cargo_parts" and cargo!=2:continue
        for c in bone["cubes"]:
            x,y,z=c["origin"];dx,dy,dz=c["size"];X,Y,Z=x+dx,y+dy,z+dz
            fs={
            "north":([(x,Y,z),(X,Y,z),(X,y,z),(x,y,z)],(0,0,-1),1),
            "south":([(X,Y,Z),(x,Y,Z),(x,y,Z),(X,y,Z)],(0,0,1),.72),
            "east":([(X,Y,z),(X,Y,Z),(X,y,Z),(X,y,z)],(1,0,0),.82),
            "west":([(x,Y,Z),(x,Y,z),(x,y,z),(x,y,Z)],(-1,0,0),.78),
            "up":([(x,Y,Z),(X,Y,Z),(X,Y,z),(x,Y,z)],(0,1,0),1.1),
            "down":([(x,y,z),(X,y,z),(X,y,Z),(x,y,Z)],(0,-1,0),.72)}
            for name,(corners,n,light) in fs.items():
                n=bone_pose(bone["name"],n,True)
                if n[0]*math.sin(theta)-n[2]*math.cos(theta)+n[1]*.18<=.0001:continue
                ps=[transform(bone_pose(bone["name"],k)) for k in corners];depth=sum(k[2] for k in ps)/4
                uv=c["uv"][name];ox,oy=uv["uv"];w,h=uv["uv_size"]
                faces.append((depth,ps,tex.crop((ox,oy,ox+w,oy+h)),light))
    for _,ps,img,light in sorted(faces,key=lambda f:f[0]):
        # affine quadrilateral mapping via per-texel raster; intentionally nearest-neighbor.
        a,b,c,d=ps
        def point(u,v):
            return (a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v)
        for y in range(img.height):
            for x in range(img.width):
                rgb=img.getpixel((x,y));col=tuple(min(255,int(k*light)) for k in rgb)
                u=x/img.width;v=y/img.height;u1=(x+1)/img.width;v1=(y+1)/img.height
                draw.polygon([point(u,v),point(u1,v),point(u1,v1),point(u,v1)],fill=col)
names=["NAGI / Innkeeper","MITSU / Artificer","ORU / Courier","YUNO / Lampkeeper"]
for i,n in enumerate(names):
    c=193+i*384
    draw.rounded_rectangle((15+i*384,115,370+i*384,915),radius=15,fill=(46,56,64),outline=(72,86,88),width=2)
    draw.text((28+i*384,136),n,font=font,fill=(218,204,166))
    draw.ellipse((c-91,485,c+91,515),fill=(28,33,40))
    render(i,c,500,20,9.1,.42,"work")
    draw.text((c-54,535),"TALK",font=font,fill=(154,180,181))
    render(i,c,875,0,9.1,.54,"talk")
sheet.save(BASE/"resident-work-preview.png")
sheet=Image.new("RGB",(W,H),(31,39,48));draw=ImageDraw.Draw(sheet)
draw.text((35,20),"LANTERNMAP / CIVIC CARGO",font=title,fill=(232,222,194))
draw.text((35,65),"Source model / UV / pose preview; not an in-game capture",font=font,fill=(155,182,185))
for i,(idx,cargo,label) in enumerate([(0,1,"NAGI / timber"),(0,2,"NAGI / processed parts"),(2,2,"ORU / processed parts"),(1,0,"MITSU / construction")]):
    c=193+i*384
    draw.rounded_rectangle((15+i*384,115,370+i*384,915),radius=15,fill=(46,56,64),outline=(72,86,88),width=2)
    draw.text((28+i*384,136),label,font=font,fill=(218,204,166))
    render(idx,c,500,20,9.1,.42,"carrywalk" if cargo else "work",cargo)
    draw.text((c-80,535),"HELD / WORK",font=font,fill=(154,180,181))
    render(idx,c,875,-15,9.1,.54,"carry" if cargo else "work",cargo)
sheet.save(BASE/"resident-cargo-preview.png")
print(BASE/"resident-work-preview.png")
