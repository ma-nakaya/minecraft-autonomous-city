from pathlib import Path
import json,hashlib
N='lanternmap:';AIR='minecraft:air'
root=Path(__file__).resolve().parents[1]/'behavior_pack'/'scripts'
p=json.JSONDecoder().raw_decode((root/'ground_springwood_plan.js').read_text(encoding='utf8').split('=',1)[1])[0]
def types(x,y,z):
 ts=[v[6] for v in p['volumes'] if v[0]<=x<=v[3] and v[1]<=y<=v[4] and v[2]<=z<=v[5]]
 assert len(ts)<=1
 return ts[0] if ts else AIR
targets=[([x,y,121],N+'beam',[524 if x==525 else 528,-56,121]) for x in [525,527] for y in range(-56,-53)]
targets += [([x,-53,z],N+'roof',[x,-56,119 if z==120 else 122]) for x in range(525,528) for z in [120,121]]
targets += [([526,-56,121],N+'home_stool',[526,-56,120])]
stacks=[(530,120,3),(532,120,3),(530,121,3),(532,121,2),(530,122,2)]
sources=[([x,y,z],[531,-56,z]) for x,z,n in stacks for y in reversed(range(-56,-56+n))]
assert len(sources)==len(targets)==13
units=[];edits=[];guards={}
for (s,pick),(t,typ,work) in zip(sources,targets):
 assert types(*s)==types(*t)==AIR
 units.append({'source':s,'target':t,'pickup':pick,'work':work,'type':typ})
 edits.append([*s,AIR,typ])
 for q in [s,t,pick,work]:
  x,y,z=q;floor=types(x,-57,z);assert floor in {N+'ground',N+'moss',N+'path'},(q,floor);guards[(x,-57,z)]=floor
 for q in [t,pick,work]:
  assert types(*q)==AIR;guards[tuple(q)]=AIR
  if q in [pick,work]:
   assert types(q[0],q[1]+1,q[2])==AIR;guards[(q[0],q[1]+1,q[2])]=AIR
for x in range(524,533):
 for z in range(117,123):
  floor=types(x,-57,z);assert floor in {N+'ground',N+'moss',N+'path'},(x,z,floor);guards[(x,-57,z)]=floor
  for y in [-56,-55,-54,-53]:
   assert types(x,y,z)==AIR,(x,y,z);guards[(x,y,z)]=AIR
for s,_ in sources:guards.pop(tuple(s),None)
project={'id':'orchard-rest-stand','region':'springwood','worker':'haru','units':units}
project['digest']=hashlib.sha256(json.dumps(project,sort_keys=True,separators=(',',':')).encode()).hexdigest()
plan={'id':'orchard_work_stock','v':1,'edits':edits,'guards':[[*v,t] for v,t in sorted(guards.items())]}
plan['digest']=hashlib.sha256(json.dumps(plan,sort_keys=True,separators=(',',':')).encode()).hexdigest()
(root/'orchard_work_plan.js').write_text('export const ORCHARD_WORK='+json.dumps(project,separators=(',',':'))+';\nexport const ORCHARD_WORK_SITE='+json.dumps(plan,separators=(',',':'))+';\n',encoding='utf8')
print('candidate',len(units),'units',len(plan['guards']),'guards',project['digest'])
