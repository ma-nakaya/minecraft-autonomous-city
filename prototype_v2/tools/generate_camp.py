# -*- coding: utf-8 -*-
from pathlib import Path
import json,math,hashlib
root=Path(__file__).resolve().parents[1];N='lanternmap:';A='minecraft:air'
def js(path):return json.JSONDecoder().raw_decode(path.read_text(encoding='utf8').split('=',1)[1])[0]
p=js(root/'behavior_pack/scripts/ground_northwood_plan.js');life=js(root/'behavior_pack/scripts/northwood_life_plan.js')
h={(x,z):y+1 for x,z,y in p['height']};bio={(x,z) for a in life['areas'].values() for x,y,z in a['cells']};paths={tuple(v) for line in p['paths'] for v in line};plants=set(map(tuple,p['flowers']+p['reeds']));lake=set(map(tuple,p['lake']));trees=set(map(tuple,p['trees']))
blocks={}
for x,y,z,X,Y,Z,t in p['volumes']:
 if X<228 or x>267 or Z<-310 or z>-245:continue
 for a in range(max(228,x),min(267,X)+1):
  for c in range(max(-310,z),min(-245,Z)+1):
   for b in range(max(y,-61),min(Y,-40)+1):blocks[a,b,c]=t
ed={};guards={}
def type(q):return blocks.get(tuple(q),A)
def final(q):return ed.get(tuple(q),[None,None,None,None,type(q)])[4]
def add(q,t,allowed=(A,),state=None):
 q=tuple(q);x,y,z=q;old=type(q);assert (x,z) not in plants and (x,z) not in lake and (x,z) not in bio,(q,'ecology overlap');assert old in allowed or old==t,(q,old,t)
 if old==t and state is None:guards[q]=old;return
 row=[*q,old,t];row+=[] if state is None else [state];assert q not in ed or ed[q]==row,(q,ed.get(q),row);ed[q]=row
def guard(q):guards[tuple(q)]=type(q)
def near(q,ps):return min(math.hypot(q[0]-x,q[1]-z) for x,z in ps)
# Three irregular clusters: moss stone lower outcrops with foliage above.
screen=[]
for x,z,height in [(244,-299,2),(245,-300,1),(245,-299,2),(244,-284,2),(245,-285,1),(245,-284,2),(257,-265,1),(258,-264,2),(259,-264,2),(258,-263,1)]:
 y=h[x,z];assert 3.5<=near((x,z),paths)<=8 and near((x,z),trees)>3
 add((x,y,z),N+'moss' if (x+z)%2 else N+'stone')
 if height==2:add((x,y+1,z),N+'foliage')
 screen.append([x,y,z,height])
 # Preserve road and walking corridor; not an enclosed wall.
 for yy in (y-1,y+height):guard((x,yy,z))
# A faint curving side path leading up to the optional camp, never touches main route floor.
approach=[(248,-279),(247,-279),(246,-280),(245,-280),(244,-280),(243,-280),(242,-279),(241,-279),(240,-278),(239,-278),(238,-278)]
for x,z in approach:
 y=h[x,z];assert abs(y+53)<=1
 if (x,z) not in paths:add((x,y-1,z),N+'path',allowed=(N+'ground',N+'moss',N+'path'))
 for yy in (y,y+1):assert type((x,yy,z))==A;guard((x,yy,z))
# The surveyed flat 7x7 plateau. Canvas shelter with raised ridge.
for x in range(234,239):
 for z in range(-280,-276):
  if (x,-54,z) not in ed:add((x,-54,z),N+'beam',allowed=(N+'moss',N+'ground'))
for x,z in ((234,-280),(238,-280),(234,-277),(237,-277)):
 for y in range(-53,-50):add((x,y,z),N+'beam')
for x in range(234,239):
 for z in range(-280,-276):
  add((x,-50,z),N+'camp_canvas')
  if x==236:add((x,-49,z),N+'camp_canvas')
# Distinct storage and visible real shelter, no placeholder box-only shop.
add((234,-53,-279),N+'empty_crate');add((237,-53,-280),N+'home_cargo_shelf')
clue=[236,-53,-280];cache=[235,-53,-280]
add(clue,N+'survey_tag');add(cache,N+'cache')
# A campfire by the side, with stone floor and cobble ring, no vegetation within fire cell.
fire=[233,-53,-280];add((233,-54,-280),N+'stone',allowed=(N+'ground',N+'moss'))
for x,z in ((232,-280),(233,-279),(233,-281)):
 if (x,z) not in approach:add((x,-54,z),N+'stone',allowed=(N+'ground',N+'moss'))
add(fire,'minecraft:campfire',state={'extinguished':False,'minecraft:cardinal_direction':'south'})
for y in (-53,-52):add((238,y,-281),N+'beam')
add((238,-51,-281),N+'lamp')
# Guard approach/undisturbed footprints, including one side bypass.
for x in range(233,239):
 for z in range(-282,-275):
  if h[x,z]==-53:
   for y in (-54,-53,-52):guard((x,y,z))
# Guard patrol area uses original height cells; do not use fire, plant, tree, old habitat or road buffer.
patrol={}
for x in range(231,243):
 for z in range(-285,-273):
  q=x,z;y=h[q]
  if near(q,paths)<7 or q in bio or q in plants or q in lake or q==(fire[0],fire[2]) or near(q,trees)<1.5:continue
  if final((x,y-1,z)) not in (N+'ground',N+'moss',N+'stone',N+'path',N+'beam'):continue
  if final((x,y,z))==final((x,y+1,z))==A:patrol[q]=y
slotspawns=[(235,-277),(238,-279)]
slots=[]
for i,(x,z) in enumerate(slotspawns):
 assert (x,z) in patrol,(x,z)
 slots.append({'id':'camp_0_'+str(i),'habitat':'camp_0','kind':'camp_guard','spawn':[x,patrol[x,z],z]})
 for yy in (patrol[x,z]-1,patrol[x,z],patrol[x,z]+1):guard((x,yy,z))
guards={q:t for q,t in guards.items() if q not in ed}
data={'id':'northwood_camp_01','v':1,'screens':screen,'approach':[[x,h[x,z],z] for x,z in approach],'clue':clue,'cache':cache,'fire':fire,'slots':slots,'area':{'kind':'camp_guard','anchor':[235,-53,-279],'cells':[[x,y,z] for (x,z),y in sorted(patrol.items())]},'edits':[ed[q] for q in sorted(ed)],'guards':[[*q,t] for q,t in sorted(guards.items())]}
raw=json.dumps(data,separators=(',',':'));data['digest']=hashlib.sha256(raw.encode()).hexdigest()
(root/'behavior_pack/scripts/camp_plan.js').write_text('export const CAMP_PLAN='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
print('CAMP',len(ed),'edits',len(guards),'guards',len(patrol),'patrol cells',data['digest'])
