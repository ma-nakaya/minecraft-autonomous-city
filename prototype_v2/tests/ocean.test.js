import test from 'node:test';import assert from 'node:assert/strict';
import {OCEAN_PLAN as P,OCEAN_SHA} from '../behavior_pack/scripts/ocean_plan.js';
import {seaWet,currentZone,huntArea,beastArea,spawnRecord,spawnAllowed,nextSpawn,markDeath,tagOf,chooseTarget,attackAllowed,attackChoice,attackFrame,strikeVolume,pursuitArea,sightSamples,channelOptions,verifyOptions,RISK,HOME,damageForDifficulty} from '../behavior_pack/scripts/ocean_rules.js';
test('air-only region and exact channel original cells disjoint, all outer edges except channel contained',()=>{
 assert.equal(P.columns,18008);assert.ok(P.volumes.every(v=>v[1]>=-60&&v[4]<=-6&&v[5]<-95));assert.ok(P.edits.every(v=>v[1]>=50&&v[2]===-81&&v[3]==='minecraft:air'));
 assert.equal(new Set(P.edits.map(v=>v.slice(0,3).join(','))).size,P.edits.length);
 for(const [x,z,y] of P.height)if((x===-32||x===47)&&z>=-207&&z<=-144|| (z===-207||z===-144)&&x>=-32&&x<=47)assert.ok(y>=-24);
 assert.ok(P.volumes.slice(P.waterStart).every(v=>v[6]==='minecraft:water'));
});
test('only actual water prevents fall; currents only inside sea, not land or other zones',()=>{assert.ok(seaWet({x:0,y:-40,z:-193},'minecraft:water'));assert.ok(!seaWet({x:0,y:-40,z:-193},'minecraft:air'));assert.ok(!seaWet({x:0,y:-40,z:-220},'minecraft:water'));assert.ok(!seaWet({x:5,y:45,z:-95},'minecraft:water'));assert.equal(currentZone({x:3,y:-28,z:-200}).kind,'warning');assert.equal(currentZone({x:3,y:-28,z:-205}).kind,'loop');assert.equal(currentZone({x:0,y:35,z:-90}),null)});
test('spawn reservation and exact tagged death, missing unloaded never duplicates, bad ledger fails closed',()=>{let s=spawnRecord(undefined);assert.ok(spawnAllowed(s,0,true,true,0));s=nextSpawn(s);assert.ok(!spawnAllowed(s,10000,true,true,0));assert.equal(markDeath(s,tagOf(s),10),null);s={...s,phase:'alive'};assert.ok(!spawnAllowed(s,10000,true,true,0));assert.equal(markDeath(s,'wrong',10),null);const c=markDeath(s,tagOf(s),10);assert.equal(c.phase,'cooldown');assert.ok(!spawnAllowed(c,20,true,true,0));assert.equal(nextSpawn(c).gen,2);assert.equal(spawnRecord('bad'),null)});
test('perception selects sensed target and drops ineligible players; windup attack only in range, visible and in water danger',()=>{const a=HOME,p={x:a.x+2,y:a.y+1,z:a.z},b={id:'b',pos:p,eligible:true,sensed:true};assert.equal(chooseTarget(a,[{id:'a',pos:p,eligible:false,sensed:true},b],null).id,'b');assert.ok(attackAllowed(p,a,true,true));assert.ok(!attackAllowed(p,a,false,true));assert.ok(!attackAllowed(p,a,true,false));assert.equal(RISK.damage,18);assert.ok(!huntArea({x:0,y:-24,z:-150}));assert.ok(beastArea(HOME))});
test('exact old channel checked before writing, in-flight only old/new, prior written only expected after',()=>{let e=P.edits[0],n=P.volumes.length;assert.deepEqual(channelOptions(e,0,0,false,n),[e[3]]);assert.ok(channelOptions(e,0,n,true,n).includes(e[4]));assert.ok(!channelOptions(e,0,n+1,true,n).includes(e[3]));const v=P.volumes[P.waterStart];assert.deepEqual(verifyOptions(v,P.waterStart,0,false,P.waterStart),['minecraft:air'])});

test('difficulty-aware raw bite preserves near-lethal target and disables in peaceful',()=>{assert.equal(damageForDifficulty('Easy'),34);assert.equal(damageForDifficulty('Normal'),18);assert.equal(damageForDifficulty('Hard'),12);assert.equal(damageForDifficulty('Peaceful'),0)});

test('visible far target acquires quickly; water danger only; faster pursuit and short tells',()=>{
 const a=HOME,p={...a,z:a.z+40},v={id:'a',pos:p,eligible:true,sensed:true};assert.equal(chooseTarget(a,[v],null),v);assert.equal(chooseTarget(a,[{...v,sensed:false}],null),null);
 assert.ok(RISK.pursuit>.65&&RISK.outer>RISK.pursuit);assert.ok(RISK.wind<=12&&RISK.tailWind<=15);
});
test('mouth and tail attack locked local frames, broad but distinct and vertical limited',()=>{
 const a={x:0,y:0,z:0},pt=(x,y,z)=>({x,y,z});
 for(const [yaw,x,z] of [[0,0,5],[90,-5,0],[180,0,-5],[-90,5,0]]){
 assert.ok(strikeVolume(pt(x,1.45,z),a,yaw,'bite'));assert.ok(!strikeVolume(pt(-x,1.45,-z),a,yaw,'bite'));
 assert.ok(strikeVolume(pt(-x,1.45,-z),a,yaw,'tail'));assert.ok(!strikeVolume(pt(x,1.45,z),a,yaw,'tail'));
 }
 assert.ok(strikeVolume(pt(2.8,1.45,6.6),a,0,'bite'));assert.ok(!strikeVolume(pt(3.5,1.45,6.6),a,0,'bite'));
 assert.ok(strikeVolume(pt(4.3,1.45,-8.9),a,0,'tail'));assert.ok(!strikeVolume(pt(4.3,4.5,-8.9),a,0,'tail'));
 const p=pt(2,1.45,4),bite=attackChoice(a,p,null),tail=attackChoice(a,p,'bite');assert.equal(bite.kind,'bite');assert.equal(tail.kind,'tail');
 assert.ok(strikeVolume(p,a,bite.yaw,'bite'));assert.ok(strikeVolume(p,a,tail.yaw,'tail'));assert.ok(!strikeVolume(p,a,bite.yaw,'tail'));
 assert.equal(attackChoice(a,pt(0,1.45,10),null),null);assert.equal(attackChoice(a,pt(0,1.45,6.5),null),null);assert.ok(strikeVolume(pt(0,1.45,6.5),a,0,'bite'));
});

test('pursuit covers observed sea including shallows, but not shore outside the water envelope',()=>{
 assert.ok(pursuitArea({x:40,y:-26,z:-150}));assert.ok(!huntArea({x:40,y:-26,z:-150}));assert.ok(!pursuitArea({x:8,y:-22,z:-148}));assert.ok(RISK.acquire>=90);
 const pts=sightSamples({x:0,y:0,z:0},0);assert.equal(pts[1].z,3.3);assert.equal(pts[3].z,-6.7);
});
