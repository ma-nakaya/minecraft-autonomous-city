import assert from 'node:assert/strict';import test from 'node:test';import {readFileSync} from 'node:fs';
import {NODES,REED_NODES,plantRecord,planHarvest,reserveHarvest,finishHarvest,plantTransition,REGEN} from '../behavior_pack/scripts/northwood_plants_rules.js';
test('169 verified plants extend resource supply without mutating existing 110 nodes',()=>{
 const rows=JSON.parse(readFileSync(new URL('../docs/reed_plant_survey.json',import.meta.url),'utf-8')),actual=new Map(rows.map(v=>[v.t.q.join(','),v]));
 assert.equal(NODES.length,110);assert.equal(REED_NODES.length,169);assert.equal(actual.size,169);
 assert.equal(new Set([...NODES,...REED_NODES].map(n=>n.id)).size,279);
 for(const n of REED_NODES){let q=actual.get([n.x,n.y,n.z].join(','));assert.ok(q.clear&&q.block===n.block);assert.equal(n.region,'reed_basin_04');assert.ok(['lanternmap:north_petals','lanternmap:north_fiber'].includes(n.item));}
 const n=REED_NODES[0],s=plantRecord(undefined,n),p=planHarvest([null],'a',n.item),pending=reserveHarvest(s,p,10),cool=finishHarvest(pending);
 assert.equal(plantTransition(cool,'minecraft:air',n.block,10+REGEN-1,true),'wait');assert.equal(plantTransition(cool,'minecraft:air',n.block,10+REGEN,false),'wait');assert.equal(plantTransition(cool,'minecraft:air',n.block,10+REGEN,true),'regrow');
 assert.equal(planHarvest(Array(36).fill({type:'minecraft:stone',amount:64}),'a',n.item),null);
});
