import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GROUND_NORTHWOOD as P} from '../behavior_pack/scripts/ground_northwood_plan.js';
import {NODES,REGEN,plantRecord,planHarvest,reserveHarvest,claimPhase,finishHarvest,plantTransition} from '../behavior_pack/scripts/northwood_plants_rules.js';
test('all authored forest plants are identifiable real blocks, no coordinates invented',()=>{
 assert.equal(NODES.length,P.flowers.length+P.reeds.length);assert.equal(NODES.length,110);assert.equal(new Set(NODES.map(n=>n.id)).size,110);
 for(const n of NODES)assert.ok(P.volumes.some(([x,y,z,X,Y,Z,t])=>t===n.block&&n.x>=x&&n.x<=X&&n.y>=y&&n.y<=Y&&n.z>=z&&n.z<=Z));
});
test('plant consumes one exact item, reservation protects against second player and ambiguous inventory',()=>{
 const n=NODES[0],s=plantRecord(undefined,n),p=planHarvest([null,{type:n.item,amount:2}],'a',n.item);
 assert.equal(p.slot,1);assert.equal(p.after.amount,3);const r=reserveHarvest(s,p,100);assert.equal(r.due,100+REGEN);assert.equal(reserveHarvest(r,p,100),null);
 assert.equal(claimPhase(r.claim,p.before),'before');assert.equal(claimPhase(r.claim,p.after),'after');assert.equal(claimPhase(r.claim,null),'ambiguous');
 const c=finishHarvest(r);assert.equal(c.phase,'cooldown');assert.equal(plantTransition(c,'minecraft:air',n.block,101,true),'wait');assert.equal(plantTransition(c,'minecraft:air',n.block,c.due,false),'wait');assert.equal(plantTransition(c,'minecraft:air',n.block,c.due,true),'regrow');
 assert.equal(plantRecord('{bad',n),null);assert.equal(plantTransition(null,n.block,n.block,c.due,true),'blocked');
 assert.equal(plantTransition(s,'minecraft:stone',n.block,100,true),'blocked');assert.equal(plantTransition(s,'minecraft:air',n.block,100,true),'lost');
});
test('native alternate lantern recipe uses forest materials and resin, always visible',()=>{
 const recipe=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/north_scent_lantern.json',import.meta.url)))['minecraft:recipe_shapeless'];
 assert.deepEqual(recipe.unlock,{context:'AlwaysUnlocked'});assert.deepEqual(recipe.ingredients.map(x=>x.item),['lanternmap:north_petals','lanternmap:north_petals','lanternmap:north_fiber','lanternmap:north_fiber','lanternmap:material_resin']);
 assert.equal(recipe.result.item,'lanternmap:scent_lantern');assert.ok(recipe.tags.includes('crafting_table'));
});
