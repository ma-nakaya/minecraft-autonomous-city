import test from 'node:test';import assert from 'node:assert/strict';
import {SPRING_PUMP_PLAN as P} from '../behavior_pack/scripts/spring_pump_plan.js';
import {pumpRead,pumpPhysical,pumpAction,pumpNext,pumpReceipt,PUMP_TIMEOUT} from '../behavior_pack/scripts/spring_pump_rules.js';
import {createHash} from 'node:crypto';
const init={holder:false,leverType:'minecraft:lever',leverOn:false,plateType:'minecraft:stone_pressure_plate',plate:0,wires:[0,0],piston:'minecraft:piston',facing:2,relay:'minecraft:stone_bricks',source:'minecraft:water',before:'minecraft:oak_planks',after:'minecraft:air',outlet:'minecraft:air',sealed:true};
test('pump plan is exact, no existing structures replaced, source last and movement cell guarded',()=>{
 const {digest,...p}=P;assert.equal(createHash('sha256').update(JSON.stringify(p)).digest('hex'),digest);
 assert.equal(P.edits.length,62);assert.equal(P.guards.length,48);
 const ids=[...P.edits,...P.guards].map(q=>q.slice(0,3).join(','));assert.equal(new Set(ids).size,ids.length);
 assert.ok(P.edits.every(q=>q[3]==='minecraft:air'));assert.deepEqual(P.edits.at(-1).slice(0,3),P.source);assert.equal(P.edits.at(-1)[4],'minecraft:water');
 assert.ok(P.guards.some(q=>q.slice(0,3).join(',')===P.after.join(',')&&q[3]==='minecraft:air'));
 assert.ok(P.sealed.every(q=>q.slice(0,3).join(',')!==P.relay.join(',')));
});
test('press, reservation, verified native movement, step off and real flow are all required',()=>{
 let r=pumpRead(undefined);assert.equal(pumpPhysical(init),'initial');assert.equal(pumpAction(r,init,10),'wait');
 assert.equal(pumpAction(r,{...init,plate:15,wires:[0,0]},10),'wait');
 const pressed={...init,holder:true,leverOn:true,plate:0,wires:[15,14]};assert.equal(pumpAction(r,pressed,10),'reserve');r=pumpNext(r,'reserve',10);
 assert.equal(pumpAction(r,pressed,20),'energize');assert.equal(pumpAction(r,{...pressed,relay:'minecraft:redstone_block'},20),'wait');
 const moved={...pressed,relay:'minecraft:redstone_block',before:'minecraft:piston_arm_collision',after:'minecraft:oak_planks'};
 assert.equal(pumpAction(r,moved,20),'pushed');r=pumpNext(r,'pushed',20);
 assert.equal(pumpAction(r,moved,30),'wait');const off={...moved,holder:false,plate:0,wires:[15,14]};assert.equal(pumpAction(r,off,30),'deenergize');
 assert.equal(pumpAction(r,{...off,relay:'minecraft:stone_bricks',before:'minecraft:air'},50),'wait');
 const wet={...off,relay:'minecraft:stone_bricks',before:'minecraft:flowing_water',outlet:'minecraft:flowing_water'};
 assert.equal(pumpAction(r,wet,55),'finish');r=pumpNext(r,'finish',55);
 assert.equal(pumpAction(r,wet,60),'complete');assert.equal(pumpAction(r,{...wet,plate:15,wires:[15,14]},60),'complete');
 assert.equal(pumpAction(r,{...wet,sealed:false},60),'uncertain');
});
test('powered timeout permits release and retry, wrong/unloaded physical data cannot pay, receipt scope separate',()=>{
 let r=pumpNext(pumpRead(undefined),'reserve',10),p={...init,holder:true,leverOn:true,plate:0,wires:[15,14]};
 assert.equal(pumpAction(r,{...p,relay:'minecraft:redstone_block'},PUMP_TIMEOUT+11),'deenergize');
 assert.equal(pumpAction(r,p,PUMP_TIMEOUT+11),'block');r=pumpNext(r,'block',PUMP_TIMEOUT+11);
 assert.equal(pumpAction(r,p,PUMP_TIMEOUT+20),'wait');assert.equal(pumpAction(r,init,PUMP_TIMEOUT+20),'reset');assert.equal(pumpAction(r,null,PUMP_TIMEOUT+20),'uncertain');
 assert.equal(pumpRead('bad'),null);assert.equal(pumpReceipt(JSON.stringify({v:1,who:'a',phase:'done'}),'b'),null);
});

