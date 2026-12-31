import math,json
from PIL import Image,ImageDraw
from pathlib import Path
j=json.loads(Path('resource_pack/models/entity/hazamori.geo.json').read_text())
im=Image.new('RGB',(720,520),'#141d25'); d=ImageDraw.Draw(im)
d.text((21,18),'HAZAMORI / OUTER SHELF - geometry preview',fill='#ecd6ae')
for off,warning in [(190,False),(510,True)]:
 faces=[]
 for b in j['minecraft:geometry'][0]['bones']:
  px,py,pz=b['pivot'];rz=math.radians(b.get('rotation',[0,0,0])[2]+((1 if b.get('name')!='shard0' else -1)*21 if warning and b['name'].startswith('shard') else 0))
  for c in b['cubes']:
   x,y,z=c['origin'];w,h,k=c['size']
   vv=[]
   for a,e,f in [(0,0,0),(1,0,0),(1,1,0),(0,1,0),(0,0,1),(1,0,1),(1,1,1),(0,1,1)]:
    X,Y,Z=x+a*w,y+e*h,z+f*k
    X,Y=px+(X-px)*math.cos(rz)-(Y-py)*math.sin(rz),py+(X-px)*math.sin(rz)+(Y-py)*math.cos(rz)
    vv.append((X,Y,Z))
   for ids,shade in [((0,1,2,3),.95),((1,5,6,2),.65),((3,2,6,7),1.25)]:
    fp=[vv[i] for i in ids]
    color=(237,155,84) if b['name']=='seam' else (105,133,136) if b['name'].startswith('shard') else (76,95,108)
    faces.append((sum(p[0]-p[2] for p in fp),[(off+(X+Z*.65)*12,440-Y*14+Z*4) for X,Y,Z in fp],tuple(min(255,int(v*shade)) for v in color)))
 for _,poly,col in sorted(faces,key=lambda f:f[0]):d.polygon(poly,fill=col,outline='#202f37')
 d.text((off-48,467),'WARNING' if warning else 'IDLE',fill='#ecd6ae')
im.save('hazamori-preview.png')
