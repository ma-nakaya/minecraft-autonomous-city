import test from 'node:test';
import assert from 'node:assert/strict';
import {ARCHIVE_PLAN as P,ARCHIVE_SHA as SHA} from '../behavior_pack/scripts/northwood_archive_plan.js';
import {AIR,METAL,DARK,LIT,initialInstall,installRecord,expectedEdit,gateRecord,gatePhysical,gateRequest,platePressed,chartRecord} from '../behavior_pack/scripts/northwood_archive_rules.js';
test('archive coordinates are unique; existing route marker is not touched',()=>{
 const cells=[...P.edits,...P.guards].map(a=>a.slice(0,3).join(','));
 assert.equal(new Set(cells).size,cells.length);assert(!cells.includes('272,-54,-321'));
 assert.equal(P.wire.length,7);assert(P.edits.some(q=>q.slice(0,3).join()===P.source.join()&&q[4]==='minecraft:stone_bricks'));
 for(let i=1;i<P.wire.length;i++)assert.equal(P.wire[i].reduce((sum,x,k)=>sum+Math.abs(x-P.wire[i-1][k]),0),1);
});
test('archive install ledger refuses corrupt digest and uncertain future edits',()=>{
 assert.equal(installRecord(undefined),null);assert.equal(installRecord('{}'),undefined);
 const s=initialInstall();assert.equal(s.digest,SHA);assert.deepEqual(expectedEdit(s,0),P.edits[0].slice(3));assert.deepEqual(expectedEdit(s,1),[P.edits[1][3]]);
 assert.equal(installRecord(JSON.stringify({...s,phase:'complete'})),undefined);
});
test('real circuit and lantern and occupancy are all required to unlock',()=>{
 const s=gateRecord(undefined),g=[METAL,METAL],held='lanternmap:scent_lantern';
 assert.equal(gateRequest(s,g,DARK,true,held,0),null);assert.equal(gateRequest(s,g,DARK,true,held,null),null);assert.equal(gateRequest(s,g,DARK,false,held,7),null);assert.equal(gateRequest(s,g,DARK,true,'minecraft:stick',7),null);
 assert.deepEqual(gateRequest(s,g,DARK,true,held,7),{v:1,phase:'opening'});
 assert.equal(gateRequest(s,[AIR,METAL],DARK,true,held,7),null);
 assert(gatePhysical({v:1,phase:'opening'},[AIR,METAL],DARK));
 assert(!gatePhysical({v:1,phase:'open'},[AIR,METAL],LIT));
 assert(gatePhysical({v:1,phase:'open'},[AIR,AIR],LIT));
});
test('plate foot contact and per-player chart ownership are exact',()=>{
 const [x,y,z]=P.plate;assert(platePressed({x,y,z},[{x:x+.5,y:y+1,z:z+.5}]));assert(!platePressed({x,y,z},[{x:x+.5,y:y+2,z:z+.5}]));
 const r={v:1,who:'a',phase:'pending',slot:3};assert.deepEqual(chartRecord(JSON.stringify(r),'a'),r);assert.equal(chartRecord(JSON.stringify(r),'b'),null);assert.equal(chartRecord(JSON.stringify({...r,slot:100}),'a'),null);
});
import {currentArchivePower,archiveHintCode,archiveHintText} from '../behavior_pack/scripts/northwood_archive_rules.js';
test('direct power wins and absent direct evidence expires, including future event',()=>{
 assert.equal(currentArchivePower(0,{level:9,tick:100},101),0);
 assert.equal(currentArchivePower(8,{level:0,tick:2},101),8);
 assert.equal(currentArchivePower(null,{level:9,tick:100},112),9);
 assert.equal(currentArchivePower(null,{level:9,tick:100},113),null);
 assert.equal(currentArchivePower(null,{level:9,tick:100},99),null);
});
test('archive guidance distinguishes tool, plate and current native signal',()=>{
 const s={phase:'locked',pressed:false,platePower:0,power:0,held:'minecraft:stick',hasLamp:false};
 assert.equal(archiveHintCode(s),'craft');assert(archiveHintText.craft.includes('スズ草の花2'));
 assert.equal(archiveHintCode({...s,hasLamp:true}),'equip');
 assert.equal(archiveHintCode({...s,hasLamp:null}),'unknownInventory');
 const p={...s,held:'lanternmap:scent_lantern',hasLamp:true};
 assert.equal(archiveHintCode(p),'plate');assert.equal(archiveHintCode({...p,pressed:true,platePower:15}),'signal');
 assert.equal(archiveHintCode({...p,pressed:true,platePower:15,power:9}),'ready');
 assert.equal(archiveHintCode({...p,phase:'open'}),'open');
});
