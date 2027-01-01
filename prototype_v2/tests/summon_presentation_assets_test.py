from pathlib import Path
import json
p=Path(__file__).resolve().parents[1]/'resource_pack'
def read(f):return json.loads((p/f).read_text(encoding='utf8'))
a=read('animations/summon_arrival.animation.json')['animations']['animation.lanternmap.summon.arrival']
assert a['loop'] is False and a['animation_length']==.7 and a['bones']['root']['scale']['0.7']==[1,1,1] and a['bones']['root']['position']['0.7']==[0,0,0]
for n in ('mete','kokuashi','rekkyu','veilback','cinderling'):
 assert any(b['name']=='root' and 'parent' not in b for b in read('models/entity/'+n+'.geo.json')['minecraft:geometry'][0]['bones'])
for n in ('summon_arrive','summon_recall'):
 e=read('particles/'+n+'.particle.json')['particle_effect']
 assert e['description']['identifier']=='lanternmap:'+n and (p/(e['description']['basic_render_parameters']['texture']+'.png')).is_file()
 assert 0<e['components']['minecraft:emitter_rate_instant']['num_particles']<=24
 assert 0<e['components']['minecraft:particle_lifetime_expression']['max_lifetime']<=1
print('PASS: shared summon root animation, bounded bursts and texture bindings')
