import test from 'node:test';import assert from 'node:assert/strict';
import {entranceLease,entranceActive,entranceRemaining,BOSS_ENTRANCE_TICKS} from '../behavior_pack/scripts/boss_entrance_rules.js';
import {readFileSync} from 'node:fs';
test('verified boss appearance belongs to one actual entity and generation, expires on server ticks',()=>{
 const w=entranceLease('warden','warden-id',1,100),r=entranceLease('regent','regent-id',2,100);
 assert.equal(w.until,140);assert.equal(r.until,144);assert.equal(entranceRemaining(w,139),1);assert.equal(entranceRemaining(w,140),0);
 assert.equal(entranceActive(w,'warden-id',1,139),true);assert.equal(entranceActive(w,'warden-id',1,140),false);assert.equal(entranceActive(w,'new-id',1,110),false);assert.equal(entranceActive(w,'warden-id',2,110),false);assert.equal(entranceLease('unknown','a',1,100),null);
});
test('two original non-repeating entrance animations bind to synchronized emerging property and end neutral',()=>{
 for(const [name,kind] of [['hollow_warden','warden'],['final_regent','regent']]){
 const bp=JSON.parse(readFileSync(new URL('../behavior_pack/entities/'+name+'.json',import.meta.url),'utf8'))['minecraft:entity'].description;
 const rp=JSON.parse(readFileSync(new URL('../resource_pack/entity/'+name+'.entity.json',import.meta.url),'utf8'))['minecraft:client_entity'].description;
 const a=JSON.parse(readFileSync(new URL('../resource_pack/animations/'+name+'.entrance.animation.json',import.meta.url),'utf8')).animations[rp.animations.entrance];
 assert.deepEqual(bp.properties['lanternmap:emerging'],{type:'bool',default:false,client_sync:true});
 assert.equal(a.animation_length*20,BOSS_ENTRANCE_TICKS[kind]);assert.equal(a.loop,false);assert.equal(a.override_previous_animation,true);
 assert.ok(rp.scripts.animate.some(v=>v.entrance==="query.property('lanternmap:emerging')"));
 assert.ok(rp.scripts.animate.filter(v=>!v.entrance).every(v=>Object.values(v).every(x=>x.includes("!query.property('lanternmap:emerging')"))));
 const positions=a.bones.root.position,keys=Object.keys(positions);assert.notDeepEqual(positions[keys[0]],positions[keys.at(-1)]);assert.deepEqual(positions[keys.at(-1)],[0,0,0]);
 }
});
