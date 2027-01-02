import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {BENCH_RECIPES,quickRecipes,recipeIngredients,recipeOutputCount,benchPlan,validBenchPlan,readBenchPending,applyBenchPlan} from '../behavior_pack/scripts/quick_bench_rules.js';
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

test('multi-material coat matches the actual native recipe exactly',()=>{
 const r=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/field_roadguard_coat.json',import.meta.url),'utf8'))['minecraft:recipe_shaped'];
 const expected={};for(const x of r.pattern.join(''))if(x!==' '){const t=r.key[x].item;expected[t]=(expected[t]??0)+1}
 assert.deepEqual(recipeIngredients(BENCH_RECIPES.coat),expected);
 assert.deepEqual(quickRecipes(N+'material_resin'),['coat','bow']);assert.equal(r.result.item,BENCH_RECIPES.coat.output);
 assert.equal(benchPlan([v('material_resin',3),v('material_wood',3),v('beam',1),null],'coat',0),null);
 let slots=[v('material_resin',2),v('material_resin',2),v('material_wood',5),v('beam',3),null],p=benchPlan(slots,'coat',1);
 assert.ok(validBenchPlan(p));assert.equal(applyBenchPlan(p,i=>slots[i],e=>{slots[e.slot]=e.item;return true}),'done');
 assert.deepEqual(slots,[v('material_resin',1),null,v('material_wood',1),v('beam',2),v('roadguard_coat',1)]);
});
test('multi-material journal rejects cross-material substitution, wrong quantity and replay duplication',()=>{
 let slots=[v('material_resin',3),v('material_wood',4),v('beam',1)],p={...benchPlan(slots,'coat',0),who:'a'};
 assert.ok(validBenchPlan(p));const forged=structuredClone(p);forged.edits[0].after=v('material_wood',1);assert.equal(validBenchPlan(forged),false);
 const under=structuredClone(p);under.edits[0].before=v('material_resin',2);assert.equal(validBenchPlan(under),false);
 let writes=0;const apply=e=>{writes++;if(writes===2)return false;slots[e.slot]=e.item;return true};
 assert.equal(applyBenchPlan(p,i=>slots[i],apply),'pending');const recovered=readBenchPending(JSON.stringify(p),'a');assert.ok(recovered);
 assert.equal(applyBenchPlan(recovered,i=>slots[i],e=>{slots[e.slot]=e.item;return true}),'done');assert.equal(applyBenchPlan(recovered,i=>slots[i],()=>{throw Error('duplicate')}),'done');
 assert.equal(slots.filter(v=>v?.type===N+'roadguard_coat').length,1);assert.equal(slots.filter(v=>v?.type===N+'material_resin').length,0);
});

test('native field bow and arrow recipes match material and output quantities',()=>{
 for(const [id,file] of Object.entries({bow:'field_bow',arrows:'field_arrow'})){
 const r=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/'+file+'.json',import.meta.url),'utf8'))['minecraft:recipe_shaped'];
 const expected={};for(const x of r.pattern.join(''))if(x!==' '){const t=r.key[x].item;expected[t]=(expected[t]??0)+1}
 assert.deepEqual(recipeIngredients(BENCH_RECIPES[id]),expected);assert.equal(r.result.item,BENCH_RECIPES[id].output);assert.equal(r.result.count,recipeOutputCount(BENCH_RECIPES[id]));
 }
 assert.deepEqual(quickRecipes(N+'material_crystal'),['arrows']);
});
test('arrows use exact ingredients and stack only when native capacity permits',()=>{
 const arrow=n=>({type:'minecraft:arrow',amount:n});
 let slots=[v('material_crystal',1),v('material_wood',2),arrow(60)],p=benchPlan(slots,'arrows',0);
 assert.ok(validBenchPlan(p));assert.deepEqual(p.edits.at(-1),{slot:2,before:arrow(60),after:arrow(64)});
 const forged=structuredClone(p);forged.edits.at(-1).after.amount=63;assert.equal(validBenchPlan(forged),false);
 assert.equal(applyBenchPlan(p,i=>slots[i],e=>{slots[e.slot]=e.item;return true}),'done');assert.deepEqual(slots,[null,v('material_wood',1),arrow(64)]);
 assert.equal(applyBenchPlan(p,i=>slots[i],()=>{throw Error('duplicate')}),'done');
 let full=[v('material_crystal',2),v('material_wood',2),arrow(61)];assert.equal(benchPlan(full,'arrows',0),null);
 let reuse=[v('material_crystal',1),v('material_wood',2),arrow(61)],r=benchPlan(reuse,'arrows',0);
 assert.ok(validBenchPlan(r));assert.deepEqual(r.edits.at(-1),{slot:0,before:v('material_crystal',1),after:arrow(4)});
 const wrong=structuredClone(r);wrong.edits.at(-1).after.amount=5;assert.equal(validBenchPlan(wrong),false);
 assert.equal(benchPlan([v('material_crystal',1),null],'arrows',0),null);
});
