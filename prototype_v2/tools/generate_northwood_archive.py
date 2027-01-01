# -*- coding: utf-8 -*-
"""Exact additive archive chamber inside the existing northwood survey ruin."""
from pathlib import Path
import json,hashlib
r=Path(__file__).resolve().parents[1];src=r/'behavior_pack/scripts'
s=(src/'ground_northwood_plan.js').read_text(encoding='utf8');p=json.loads(s.split('=',1)[1].split(';',1)[0])
N='lanternmap:';cells={}
for x,y,z,X,Y,Z,t in p['volumes']:
 if X<267 or x>277 or Z<-326 or z>-317 or Y<-55 or y>-50:continue
 for a in range(max(x,267),min(X,277)+1):
  for b in range(max(y,-55),min(Y,-50)+1):
   for c in range(max(z,-326),min(Z,-317)+1):cells[a,b,c]=t
changes={}
def put(x,y,z,t):
 k=(x,y,z);assert 267<=x<=277 and -55<=y<=-50 and -326<=z<=-317;k0=cells.get(k,'minecraft:air')
 assert k0 in ('minecraft:air',N+'stone') or k0==t,(k,k0,t)
 if k0!=t:
  assert k not in changes or changes[k][1]==t,(k,changes[k],t);changes[k]=[k0,t]
# Archive occupying eastern alcove; preserve the original central survey tag.
gate=[[274,-54,-323],[274,-53,-323]]
for z in range(-326,-319):
 for y in range(-54,-51):
  if [274,y,z] in gate:put(274,y,z,N+'metal')
  else:put(274,y,z,N+'stone')
  put(277,y,z,N+'stone')
for x in range(274,278):
 for y in range(-54,-51):
  put(x,y,-326,N+'stone');put(x,y,-320,N+'stone')
 for z in range(-326,-319):put(x,-51,z,N+'stone')
plate=[269,-55,-319];lens=[273,-54,-324];archive=[276,-54,-324];clue=[268,-54,-320]
source=[270,-54,-319];put(*plate,N+'north_plate_off');put(*source,'minecraft:stone_bricks');put(*lens,N+'north_lens_dark');put(*archive,N+'survey_tag');put(*clue,N+'survey_tag')
wire=[[271,-54,-319],[272,-54,-319],[273,-54,-319],[273,-54,-320],[273,-54,-321],[273,-54,-322],[273,-54,-323]]
for q in wire:
 put(*q,'minecraft:redstone_wire');put(q[0],q[1]-1,q[2],'minecraft:stone_bricks')
# Guard all the body-space cells inside the archive and approach, even if unchanged.
guards={}
for x in range(275,277):
 for z in range(-325,-320):
  for y in [-54,-53]:
   k=(x,y,z)
   if k==tuple(archive):continue
   assert cells.get(k,'minecraft:air')=='minecraft:air',k;guards[k]='minecraft:air'
for x,z in [(273,-323),(272,-324),(269,-319),(270,-319),(271,-320),(272,-322),(275,-323)]:
 for y in [-54,-53]:
  k=x,y,z;assert cells.get(k,'minecraft:air')=='minecraft:air',k;guards[k]='minecraft:air'
guards={k:t for k,t in guards.items() if k not in changes}
data={'id':'northwood_archive','v':1,'plate':plate,'source':source,'lens':lens,'archive':archive,'clue':clue,'gate':gate,'wire':wire,'edits':[[*k,*v] for k,v in sorted(changes.items())],'guards':[[*k,t] for k,t in sorted(guards.items())]}
raw=json.dumps(data,separators=(',',':'));digest=hashlib.sha256(raw.encode()).hexdigest()
(src/'northwood_archive_plan.js').write_text('export const ARCHIVE_PLAN='+raw+';\nexport const ARCHIVE_SHA='+json.dumps(digest)+';\n',encoding='utf8')
print('ARCHIVE',len(changes),'edits',len(guards),'guards',digest)
