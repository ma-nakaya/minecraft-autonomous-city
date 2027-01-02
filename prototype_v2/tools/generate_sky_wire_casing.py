from pathlib import Path
import json,hashlib
R=Path(__file__).resolve().parents[1];S=R/'behavior_pack/scripts'
rows=json.loads((R/'docs/sky_wire_casing_measured_v1380.json').read_text(encoding='utf8'));assert len(rows)==6
B={}
for row in rows:
 x,y,z=row['p']
 for dx,dy,dz,t,power in row['blocks']:
  q=(x+dx,y+dy,z+dz);assert q not in B or B[q]==t;B[q]=t
spec=[]
for x in rows:
 a,y,z=x['p']
 if x['id']=='valley_wind_plan':
  for q in [(a-1,y,z),(a,y,z-1),(a,y,z+1)]:spec.append((q,'lanternmap:stone'))
 else:
  for q in [(a,y+1,z),(a,y,z+(1 if z==-21 else -1))]:spec.append((q,'lanternmap:metal'))
assert len(spec)==len(set(q for q,t in spec))==14
protected=set()
for f in ['basin_annex_plan.js','valley_wind_plan.js','erasure_scene_plan.js','valley_grove_plan.js']:
 s=(S/f).read_text(encoding='utf8');j=json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
 protected.update(tuple(a[:3]) for a in j.get('edits',[])+j.get('guards',[]) if isinstance(a,list))
assert all(q not in protected and B[q]=='minecraft:air' for q,t in spec)
guards={}
for row in rows:
 x,y,z=row['p'];q=(x,y,z);guards[q]=B[q]
 if row['id']=='valley_wind_plan':
  for q in [(x,y-1,z),(x+1,y,z),(x,y+1,z)]:guards[q]=B[q]
 else:
  guards[(x,y-1,z)]=B[x,y-1,z]
  q=(44,y,z);guards[q]=B[q]
for q,t in spec:
 if q[1]==51:guards[(q[0],q[1]-1,q[2])]=B[q[0],q[1]-1,q[2]]
plan={'id':'sky-wire-casing-v1','edits':[[*q,B[q],t] for q,t in sorted(spec)],'guards':[[*q,t] for q,t in sorted(guards.items())]}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(S/'sky_wire_casing_plan.js').write_text('export const SKY_WIRE_CASING='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('sky wire casing',len(plan['edits']),len(plan['guards']),plan['digest'])
