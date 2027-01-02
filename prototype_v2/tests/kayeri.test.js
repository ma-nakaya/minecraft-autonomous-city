import test from 'node:test';import assert from 'node:assert/strict';
import {kayeriKey,kayeriRead,kayeriAdvance,kayeriShot,gateRead,gateAction} from '../behavior_pack/scripts/kayeri_rules.js';
import {GROUND_KAYERI as P} from '../behavior_pack/scripts/ground_kayeri_plan.js';
test('Kayeri personal story requires each firsthand event, no advance on other players or forged stage',()=>{
 const a=kayeriRead(undefined,'Alice'),b=kayeriRead(undefined,'Bob');assert.notEqual(kayeriKey('Alice'),kayeriKey('Bob'));
 assert.equal(kayeriRead(JSON.stringify(a),'Bob'),null);assert.equal(kayeriAdvance(a,'rita',true),null);assert.equal(kayeriAdvance(a,'diary',false),null);
 let s=a;for(const op of ['diary','rita','ledger','ao']){s=kayeriAdvance(s,op,true);assert.equal(s.phase,op)}
 assert.equal(kayeriAdvance(s,'depot',true),null);assert.equal(kayeriAdvance(s,'shot',false),null);s=kayeriAdvance(s,'shot',true);assert.equal(kayeriAdvance(s,'depot',true).phase,'depot');assert.equal(b.phase,'new');
});
test('Archery latch only accepts observed actual signal and shot; gate recovery rejects unknown blocks',()=>{
 const c=Array(6).fill('lanternmap:metal'),o=Array(6).fill('minecraft:air'),bad=[...c];bad[3]='minecraft:dirt';
 assert.equal(kayeriShot(6,true,true),false);assert.equal(kayeriShot(15,false,true),false);assert.equal(kayeriShot(9,true,false),false);assert.equal(kayeriShot(9,true,true),true);
 assert.equal(gateAction(gateRead(undefined),c,false),null);assert.equal(gateAction(gateRead(undefined),c,true),'reserve');
 assert.equal(gateAction({phase:'pending'},[...o.slice(1),c[0]],false),'open');assert.equal(gateAction({phase:'pending'},o,false),'confirm');assert.equal(gateAction({phase:'pending'},bad,true),null);assert.equal(gateAction({phase:'open'},o,false),'done');
});
test('Kayeri physical plan includes genuine targets, woods, water and furnishings with two seams',()=>{
 assert.equal(P.columns,10752);assert.ok(P.trees.length>50&&P.wet.length>150&&P.landmarks.length===6);assert.equal(P.gate.length,6);
 const type=(q)=>P.volumes.find(v=>q[0]>=v[0]&&q[0]<=v[3]&&q[1]>=v[1]&&q[1]<=v[4]&&q[2]>=v[2]&&q[2]<=v[5])?.[6];
 for(const x of [P.diary,P.tradeNote,P.depotRecord])assert.equal(type(x),'lanternmap:survey_tag');for(const x of P.gate)assert.equal(type(x),'lanternmap:metal');assert.equal(type(P.target),'minecraft:target');assert.equal(type(P.wire),'minecraft:redstone_wire');
});

import {KAYERI_LIFE_PLAN as L} from '../behavior_pack/scripts/kayeri_life_plan.js';
test('Kayeri has seven independently identified physical habitats and bounded life slots',()=>{assert.equal(L.slots.length,7);assert.equal(new Set(L.slots.map(s=>s.id)).size,7);assert.equal(L.slots.filter(s=>s.kind==='fish').length,4);for(const s of L.slots){assert.ok(L.areas[s.habitat].cells.some(v=>v.join(',')===s.spawn.join(',')));assert.equal(L.areas[s.habitat].kind,s.kind)}});
