import test from 'node:test';import assert from 'node:assert/strict';
import {GROUND_SPRINGWOOD as S} from '../behavior_pack/scripts/ground_springwood_plan.js';
import {NODES,REED_NODES,SPRING_NODES,plantRecord,reserveHarvest,planHarvest,finishHarvest,plantTransition,REGEN} from '../behavior_pack/scripts/northwood_plants_rules.js';
import {groundDiscoveryMarks} from '../behavior_pack/scripts/ground_map_landmarks.js';
test('actual mapped spring flora is distinct and finite with old plant IDs unchanged',()=>{
 assert.equal(NODES.length,110);assert.equal(REED_NODES.length,169);assert.equal(SPRING_NODES.length,177);
 const all=[...NODES,...REED_NODES,...SPRING_NODES];assert.equal(new Set(all.map(n=>n.id)).size,all.length);
 for(const n of SPRING_NODES){assert.equal(n.region,'springwood_06');assert.ok(S.volumes.some(([x,y,z,X,Y,Z,t])=>t===n.block&&n.x>=x&&n.x<=X&&n.y>=y&&n.y<=Y&&n.z>=z&&n.z<=Z));}
 const n=SPRING_NODES[0],next=reserveHarvest(plantRecord(undefined,n),planHarvest([null],'a',n.item),10);
 assert.equal(next.due,10+REGEN);assert.equal(plantTransition(finishHarvest(next),'minecraft:air',n.block,next.due-1,true),'wait');
 assert.equal(plantTransition(finishHarvest(next),'minecraft:air',n.block,next.due,true),'regrow');
});
test('ground discoveries are owner-specific, require installed tile and explored cell, never reveal other player or untouched marker',()=>{
 const cells=[S.marker,S.sideMarker].map(([x,,z])=>Math.floor(x/16)+','+Math.floor(z/16));
 const key='lanternmap:ground_tile.springwood_record.v1.a',side='lanternmap:ground_tile.spring_overlook_record.v1.b',read=k=>k===key?'a':k===side?'b':undefined;
 assert.deepEqual(groundDiscoveryMarks('A',cells,()=>true,read),[{cell:cells[0],name:'泉の森・水くみ小屋'}]);
 assert.deepEqual(groundDiscoveryMarks('B',cells,()=>true,read),[{cell:cells[1],name:'泉の森・岩屋'}]);
 assert.deepEqual(groundDiscoveryMarks('A',cells,()=>false,read),[]);
 assert.deepEqual(groundDiscoveryMarks('A',[cells[1]],()=>true,read),[]);
 assert.deepEqual(groundDiscoveryMarks('C',cells,()=>true,read),[]);
});
