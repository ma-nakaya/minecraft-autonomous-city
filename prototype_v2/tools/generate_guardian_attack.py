# -*- coding: utf-8 -*-
"""Original guardian shockwave & impact animations, distinct from its emergence."""
from pathlib import Path
import json
R=Path(__file__).resolve().parents[1];B=R/'behavior_pack';P=R/'resource_pack';N='lanternmap:'
def read(p):return json.loads(p.read_text(encoding='utf8'))
def write(p,j):p.write_text(json.dumps(j,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
b=B/'entities/trial_guardian.json';j=read(b);props=j['minecraft:entity']['description']['properties'];props.update({N+k:{'type':'bool','default':False,'client_sync':True} for k in ['shockwave','impact']});write(b,j)
a=P/'animations/trial_guardian.animation.json';j=read(a);j['animations'].update({
 'animation.lanternmap.trial_guardian.wave':{'loop':'hold_on_last_frame','animation_length':1.18,'bones':{
    'thorax':{'rotation':{'0.0':[0,0,0],'0.45':[-16,0,0],'1.18':[-19,0,0]}},
    'jaw':{'rotation':{'0.0':[0,0,0],'0.45':[12,0,0],'1.18':[27,0,0]}},
    'stone_ring':{'rotation':{'0.0':[0,0,0],'0.4':[0,90,0],'1.18':[0,270,0]}},
    'leg0':{'rotation':{'0.0':[0,0,0],'0.7':[-42,0,0],'1.18':[-48,0,0]}},'leg1':{'rotation':{'0.0':[0,0,0],'0.7':[-42,0,0],'1.18':[-48,0,0]}}}},
 'animation.lanternmap.trial_guardian.impact':{'loop':'hold_on_last_frame','animation_length':.38,'bones':{
    'thorax':{'rotation':{'0.0':[-16,0,0],'0.12':[23,0,0],'0.38':[0,0,0]}},'jaw':{'rotation':{'0.0':[27,0,0],'0.12':[-6,0,0],'0.38':[0,0,0]}},
    'leg0':{'rotation':{'0.0':[-48,0,0],'0.12':[17,0,0],'0.38':[0,0,0]}},'leg1':{'rotation':{'0.0':[-48,0,0],'0.12':[17,0,0],'0.38':[0,0,0]}}}}
, 'animation.lanternmap.trial_guardian.bite_impact':{'loop':'hold_on_last_frame','animation_length':.38,'bones':{
    'thorax':{'rotation':{'0.0':[-5,0,0],'0.10':[17,0,0],'0.38':[0,0,0]}},'jaw':{'rotation':{'0.0':[36,0,0],'0.10':[-8,0,0],'0.38':[0,0,0]}},'crest':{'rotation':{'0.0':[12,0,0],'0.10':[-15,0,0],'0.38':[0,0,0]}}}}
});write(a,j)
c=P/'entity/trial_guardian.entity.json';j=read(c);d=j['minecraft:client_entity']['description'];d['animations'].update(wave='animation.lanternmap.trial_guardian.wave',impact='animation.lanternmap.trial_guardian.impact',bite_impact='animation.lanternmap.trial_guardian.bite_impact');em="query.property('lanternmap:emerging')";wave="query.property('lanternmap:shockwave')";impact="query.property('lanternmap:impact')";idle=f'!{em} && !{wave} && !{impact}'
d['scripts']['animate']=[{'idle':idle},{'move':idle+' && query.modified_move_speed > 0.02'},{'alert':idle+" && query.property('lanternmap:alert')"},{'wave':f'!{em} && {wave} && !{impact}'},{'impact':f'!{em} && {impact} && {wave}'},{'bite_impact':f'!{em} && {impact} && !{wave}'},{'emerge':em}];write(c,j)
source=read(P/'particles/opening_glint.particle.json');effect=source['particle_effect'];effect['description']['identifier']=N+'guardian_danger';v=effect['components'];v['minecraft:emitter_rate_instant']['num_particles']=1;v['minecraft:emitter_shape_sphere']['radius']=.03;v['minecraft:particle_initial_speed']=0;v['minecraft:particle_lifetime_expression']['max_lifetime']=1.65;v['minecraft:particle_motion_dynamic']['linear_acceleration']=[0,0,0];v['minecraft:particle_appearance_billboard']['size']=[.52,.52];v['minecraft:particle_appearance_tinting']['color']=[1,.27,.05,'math.clamp((1-variable.particle_age/variable.particle_lifetime)*1.6,0,1)'];write(P/'particles/guardian_danger.particle.json',source)
