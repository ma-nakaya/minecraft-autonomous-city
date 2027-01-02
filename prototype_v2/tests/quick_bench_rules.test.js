import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {BENCH_RECIPES,quickRecipes,benchPlan,validBenchPlan,readBenchPending,applyBenchPlan} from '../behavior_pack/scripts/quick_bench_rules.js';
const N='lanternmap:',v=(t,n)=>({type:N+t,amount:n});
test('facility recipes exactly match native crafting data, not a cheaper alternate',()=>{
 for(const [id,file] of Object.entries({beam:'field_beam',branch:'field_staff',whistle:'binding_whistle',guard:'guard_staff'})){
 const raw=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/'+file+'.json',import.meta.url),'utf8')),r=raw['minecraft:recipe_shaped']??raw['minecraft:recipe_shapeless'],b=BENCH_RECIPES[id];
 const inputs=r.ingredients?r.ingredients.map(v=>v.item):r.pattern.join('').split('').filter(x=>x!==' ').map(x=>r.key[x].item);
 assert.equal(inputs.length,b.cost);assert.ok(inputs.every(x=>x===b.input));assert.equal(r.result.item,b.output);assert.equal(r.result.count,1);
 }
 for(const name of ['field_bench','home_artisan_bench']){const block=JSON.parse(readFileSync(new URL('../behavior_pack/blocks/'+name+'.json',import.meta.url),'utf8'))['minecraft:block'].components;assert.ok(block['minecraft:crafting_table'].crafting_tags.includes('lanternmap_field'));assert.ok(block['minecraft:crafting_table'].crafting_tags.includes('crafting_table'));assert.ok(Object.hasOwn(block,'lanternmap:field_interact'));}
 assert.deepEqual(quickRecipes(N+'beam'),['whistle','guard']);assert.deepEqual(quickRecipes('minecraft:stick'),[]);
});
test('exact material consumption, output slot reuse when full, and no free or partial result',()=>{
 let slots=[v('beam',1),v('beam',2),null],p=benchPlan(slots,'guard',1);
 assert.ok(validBenchPlan(p));assert.equal(applyBenchPlan(p,i=>slots[i],e=>{slots[e.slot]=e.item;return true}),'done');assert.deepEqual(slots,[null,null,v('guard_staff',1)]);
 const full=[v('beam',3),v('material_wood',4)];assert.ok(benchPlan(full,'guard',0));assert.equal(benchPlan([v('beam',4),v('material_wood',4)],'guard',0),null);
 assert.equal(benchPlan([v('beam',1),null],'whistle',0),null);
 const corrupt={...p,edits:[{slot:0,before:null,after:v('guard_staff',1)}]};assert.equal(validBenchPlan(corrupt),false);
});
test('a persisted interrupted transaction completes only exact remaining edits; replay does not duplicate',()=>{
 let slots=[v('beam',1),v('beam',2),null],p={...benchPlan(slots,'guard',1),who:'a'};
 let writes=0;let fail=true;const read=i=>slots[i],write=e=>{if(fail&&writes===1)return false;writes++;slots[e.slot]=e.item;return true};
 assert.equal(applyBenchPlan(p,read,write),'pending');assert.equal(writes,1);assert.equal(readBenchPending(JSON.stringify(p),'b'),undefined);
 const restored=readBenchPending(JSON.stringify(p),'a');fail=false;assert.equal(applyBenchPlan(restored,read,write),'done');assert.equal(writes,3);assert.equal(applyBenchPlan(restored,read,write),'done');assert.equal(writes,3);assert.deepEqual(slots,[null,null,v('guard_staff',1)]);
 slots[1]=v('beam',19);assert.equal(applyBenchPlan(restored,read,write),'conflict');assert.equal(writes,3);
});
