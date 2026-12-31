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
draw.text((35,20),"LANTERNMAP / RESIDENT ART REVISION",font=title,fill=(232,222,194))
draw.text((35,65),"Orthographic mesh + texture preview  |  source geometry, not an in-game capture",font=font,fill=(155,182,185))
def render(idx,cx,cy,angle,scale):
    geo=json.loads((RP/"models/entity"/f"resident_{idx}.geo.json").read_text())["minecraft:geometry"][0]
    tex=Image.open(RP/"textures/entity"/f"resident_{idx}.png").convert("RGB")
    theta=math.radians(angle)
    def transform(p):
        x,y,z=p;u=x*math.cos(theta)+z*math.sin(theta);d=x*math.sin(theta)-z*math.cos(theta)
        return (cx+u*scale,cy-y*scale+d*scale*.18,d+y*.18)
    faces=[]
    for bone in geo["bones"]:
        if bone["name"].startswith(("work_tool_","cargo_")):continue
        for c in bone["cubes"]:
            x,y,z=c["origin"];dx,dy,dz=c["size"];X,Y,Z=x+dx,y+dy,z+dz
            fs={
            "north":([(x,Y,z),(X,Y,z),(X,y,z),(x,y,z)],(0,0,-1),1),
            "south":([(X,Y,Z),(x,Y,Z),(x,y,Z),(X,y,Z)],(0,0,1),.72),
            "east":([(X,Y,z),(X,Y,Z),(X,y,Z),(X,y,z)],(1,0,0),.82),
            "west":([(x,Y,Z),(x,Y,z),(x,y,z),(x,y,Z)],(-1,0,0),.78),
            "up":([(x,Y,Z),(X,Y,Z),(X,Y,z),(x,Y,z)],(0,1,0),1.1)}
            for name,(corners,n,light) in fs.items():
                if n[0]*math.sin(theta)-n[2]*math.cos(theta)+n[1]*.18<=.0001:continue
                ps=[transform(k) for k in corners];depth=sum(k[2] for k in ps)/4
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
names=["NAGI / Cartographer","MITSU / Artificer","ORU / Routekeeper","YUNO / Herbalist"]
for i,n in enumerate(names):
    c=193+i*384
    draw.rounded_rectangle((15+i*384,115,370+i*384,915),radius=15,fill=(46,56,64),outline=(72,86,88),width=2)
    draw.text((28+i*384,136),n,font=font,fill=(218,204,166))
    draw.ellipse((c-91,485,c+91,515),fill=(28,33,40))
    render(i,c,500,30,10.1)
    draw.text((c-54,535),"FRONT",font=font,fill=(154,180,181))
    render(i,c,875,0,9.6)
sheet.save(BASE/"resident-art-preview.png")
print(BASE/"resident-art-preview.png")
