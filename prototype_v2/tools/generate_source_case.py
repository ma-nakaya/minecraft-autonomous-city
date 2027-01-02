from pathlib import Path
import json
R=Path(__file__).resolve().parents[1]
def save(p,o):p.write_text(json.dumps(o,indent=2)+'\n',encoding='utf8')
g=json.loads((R/'resource_pack/models/blocks/wire_case.geo.json').read_text(encoding='utf8'))
q=g['minecraft:geometry'][0];q['description']['identifier']='geometry.lanternmap.source_case';q['bones'][0]['cubes'][0]['origin']=[-8.25,-16.25,-8.25];q['bones'][0]['cubes'][0]['size']=[16.5,17.25,16.5]
save(R/'resource_pack/models/blocks/source_case.geo.json',g)
b=json.loads((R/'behavior_pack/blocks/wire_case.json').read_text(encoding='utf8'));v=b['minecraft:block'];v['description']['identifier']='lanternmap:source_case';v['components']['minecraft:geometry']='geometry.lanternmap.source_case'
save(R/'behavior_pack/blocks/source_case.json',b)
