import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {BASIC_RECIPE_GUIDE} from '../behavior_pack/scripts/recipe_reference.js';
const path=n=>new URL('../behavior_pack/recipes/'+n+'.json',import.meta.url);const get=n=>Object.values(JSON.parse(fs.readFileSync(path(n),'utf8')))[1];
test('starter recipes always visible by documented context; exact quantities, IDs and table tags unchanged',()=>{for(const n of ['field_beam','binding_whistle','guard_staff','field_staff','field_lantern'])assert.deepEqual(get(n).unlock,{context:'AlwaysUnlocked'});const b=get('field_beam');assert.equal(b.result.item,'lanternmap:beam');assert.equal(b.result.count,1);assert.equal(b.ingredients.length,4);assert.ok(b.ingredients.every(x=>x.item==='lanternmap:material_wood'));assert.ok(b.tags.includes('crafting_table'));const w=get('binding_whistle');assert.deepEqual(w.pattern,['B','B']);assert.equal(w.key.B.item,'lanternmap:beam');assert.equal(w.result.count,1);assert.match(BASIC_RECIPE_GUIDE,/落ち枝4本/)});

import {journeyGoal,goalText} from '../behavior_pack/scripts/journey_rules.js';
test('east gate native recipe stays visible and all three names match the actual lang material contract',()=>{
 const r=get('east_scent_lantern'),names=Object.fromEntries(fs.readFileSync(new URL('../resource_pack/texts/ja_JP.lang',import.meta.url),'utf8').split(/\r?\n/).filter(x=>x.includes('=')).map(x=>[x.slice(0,x.indexOf('=')),x.slice(x.indexOf('=')+1)]));
 assert.deepEqual(r.unlock,{context:'AlwaysUnlocked'});assert.deepEqual(r.ingredients.map(x=>x.item),['lanternmap:material_veilflower','lanternmap:material_amberroot']);assert.deepEqual(r.result,{item:'lanternmap:scent_lantern',count:1});assert.ok(r.tags.includes('crafting_table')&&r.tags.includes('lanternmap_field'));
 const g=journeyGoal({story:{observed:[],heard:[],reported:false},ground:true,ocean:{found:['signal']},east:{markers:['supply']}});assert.equal(g.id,'earth_gate');
 for(const id of [...r.ingredients.map(x=>x.item),r.result.item]){const n=names['item.'+id+'.name'];assert.ok(n);assert.ok(g.detail.includes(n));assert.ok(BASIC_RECIPE_GUIDE.includes(n))}
 assert.doesNotMatch(goalText(g),/X=/);assert.doesNotMatch(goalText(g,1),/X=/);assert.match(goalText(g,2),/X=136 Z=-172/);
});
