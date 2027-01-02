# -*- coding: utf-8 -*-
"""Compress authored ground masks into row intervals and stable cell IDs."""
from pathlib import Path
import json
r=Path(__file__).resolve().parents[1];src=r/'behavior_pack/scripts'
def load(n):
 s=(src/(n+'_plan.js')).read_text(encoding='utf8')
 return json.loads(s.split('Object.freeze(',1)[1].split(');',1)[0]) if 'Object.freeze(' in s else json.loads(s.split('=',1)[1].split(';',1)[0])
rows=[];all_columns=set()
for n,label in [('ocean','遠潮海と港'),('east','霞野'),('sluice','古い水路跡'),('ground_tile','東の草原'),('ground_village','風穀の里'),('ground_northwood','北の森'),('ground_reed_basin','ヨシの沼'),('ground_eastway','赤土の古街道'),('ground_springwood','泉の森'),('ground_windridge','風切りの丘'),('ground_kayeri','カエリの里'),('ground_hollow','忘れられた研究所'),('ground_guard_outpost','道守りの砦'),('ground_final_engine','最後の装置')]:
 p=load(n);cols={(x,z) for x,z,y in p['height']};assert len(cols)==p['columns'] and not all_columns&cols
 all_columns|=cols;xs=[x for x,z in cols];zs=[z for x,z in cols];bounds=[min(xs),min(zs),max(xs),max(zs)]
 runs={}
 if len(cols)!=(bounds[2]-bounds[0]+1)*(bounds[3]-bounds[1]+1):
  for z in range(bounds[1],bounds[3]+1):
   a=sorted(x for x,Z in cols if Z==z);row=[]
   for x in a:
    if row and row[-1][1]+1==x:row[-1][1]=x
    else:row.append([x,x])
   if row:runs[str(z)]=row
 cells=sorted({f'{x//16},{z//16}' for x,z in cols})
 rows.append({'id':p['id'],'name':label,'bounds':bounds,'columns':len(cols),'cells':cells,'rows':runs if runs else None})
assert len(all_columns)==sum(r["columns"] for r in rows)
(src/'exploration_mask.js').write_text('export const EXPLORATION_REGIONS=Object.freeze('+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+');\n',encoding='utf8')
