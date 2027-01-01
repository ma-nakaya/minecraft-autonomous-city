"""Original underground training chamber, exact stone excavation (surveyed BDS v0.21)."""
from pathlib import Path
import json,hashlib
ROOT=Path(__file__).resolve().parents[1]
N='lanternmap:'
edits={}
def put(x,y,z,new):edits[(x,y,z)]={'p':{'x':x,'y':y,'z':z},'old':N+'stone','new':new}
for x in range(-23,-18):
 for z in list(range(13,18))+[19,20]:
  for y in range(66,69):put(x,y,z,'minecraft:air')
for y in range(66,69):put(-18,y,15,'minecraft:air')
# Existing stone remains as a partition between chamber and sealed archive.
for y in (66,67):put(-21,y,18,N+'sluice_door')
for x,y,z in [(-23,68,13),(-19,68,16),(-23,68,20)]:put(x,y,z,N+'lamp')
put(-19,66,17,N+'sluice_valve')
put(-20,68,17,N+'sluice_indicator_off')
put(-23,66,20,N+'drain_cabinet')
guards=[{'p':{'x':x,'y':65,'z':z},'old':N+'stone'} for x in range(-23,-17) for z in range(13,21)]
# Surveyed roof: outer hillside ground at x=-23; interior stone elsewhere.
guards += [{'p':{'x':x,'y':69,'z':z},'old':N+('ground' if x==-23 else 'stone')} for x in range(-23,-17) for z in range(13,21)]
guards += [{'p':{'x':-17,'y':y,'z':15},'old':'minecraft:air'} for y in range(66,69)]
plan={'edits':list(edits.values()),'guards':guards,'arena':[-23,-19,13,17],'spawn':{'x':-22.5,'y':66,'z':16.5},'entry':{'x':-18.5,'y':66,'z':15.5},'door':[{'x':-21,'y':y,'z':18} for y in (66,67)],'valve':{'x':-19,'y':66,'z':17},'indicator':{'x':-20,'y':68,'z':17},'cabinet':{'x':-23,'y':66,'z':20}}
raw=json.dumps(plan,separators=(',',':'),ensure_ascii=False)
sha=hashlib.sha256(raw.encode()).hexdigest()
(ROOT/'behavior_pack/scripts/tutorial_plan.js').write_text('export const TUTORIAL_PLAN='+raw+';\nexport const TUTORIAL_SHA="'+sha+'";\n',encoding='utf8')
print('Tutorial plan',len(edits),len(guards),sha)
