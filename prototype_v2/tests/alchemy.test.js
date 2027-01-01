import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {ALCHEMY_PLAN,ALCHEMY_EDITS,ALCHEMY_BENCH,ALCHEMY_ENTRY,ALCHEMY_STEPS,ALCHEMY_RUNESTONE,ALCHEMY_ARCHIVE,ALCHEMY_GATE,ALCHEMY_KEY,ALCHEMY_POTION,ALCHEMY_READ_KEY,freshAlchemy,alchemyReady,alchemyRecord,alchemyJournalText,gateDecision,alchemyCellResult} from '../behavior_pack/scripts/alchemy_plan.js';

const key=c=>[Math.floor(c.x),Math.floor(c.y),Math.floor(c.z)].join(',');const cells=new Map(ALCHEMY_PLAN.map(c=>[key(c),c]));
test('surveyed rock guards and existing herbal bench, two-wide staircase, two separate chambers',()=>{
 assert.equal(cells.size,ALCHEMY_PLAN.length);assert.equal(ALCHEMY_PLAN.length,916);assert.equal(ALCHEMY_EDITS.length,198);assert.equal(cells.get(key(ALCHEMY_BENCH)).before,ALCHEMY_BENCH.type);assert.equal(cells.get(key(ALCHEMY_BENCH)).after,ALCHEMY_BENCH.type);
 for(let i=0;i<ALCHEMY_STEPS.length;i++){const q=ALCHEMY_STEPS[i];assert.equal(q.y,70-i);for(let x of [89.5,90.5]){for(let dy=0;dy<3;dy++)assert.equal(cells.get(key({...q,x,y:q.y+dy})).after,'minecraft:air');assert.notEqual(cells.get(key({...q,x,y:q.y-1})).after,'minecraft:air')}}
 assert.equal(ALCHEMY_ENTRY.y,71);assert.ok(ALCHEMY_GATE.every(c=>cells.get(key(c)).after==='lanternmap:alchemy_door'));assert.equal(cells.get(key(ALCHEMY_RUNESTONE)).after,ALCHEMY_RUNESTONE.type);assert.equal(cells.get(key(ALCHEMY_ARCHIVE)).after,ALCHEMY_ARCHIVE.type);
 assert.equal(cells.get('84,63,-13').after,'lanternmap:stone');
});
test('a real gate can only reserve with an active potion, read and resume only its own pending state',()=>{
 const d='lanternmap:alchemy_door',a='minecraft:air';assert.equal(gateDecision(undefined,[d,d],false),'locked');assert.equal(gateDecision(undefined,[d,d],true),'reserve');assert.equal(gateDecision(undefined,[a,a],true),'conflict');assert.equal(gateDecision('pending',[d,a],false),'resume');assert.equal(gateDecision('open',[a,a],false),'open');assert.equal(gateDecision('open',[d,a],false),'conflict');assert.equal(gateDecision('pending',[a,null],true),'unloaded');
});
test('archive journal only reports real player-specific completion, not just world gate',()=>{
 const s={...freshAlchemy(),phase:'ready',cursor:ALCHEMY_PLAN.length},map=new Map([[ALCHEMY_KEY,JSON.stringify(s)],[ALCHEMY_READ_KEY+'.alice',true]]),w={getDynamicProperty:k=>map.get(k)};assert.ok(alchemyReady(w));assert.match(alchemyJournalText(w,{name:'Alice'}),/調査済み/);assert.match(alchemyJournalText(w,{name:'Bob'}),/未調査/);assert.equal(alchemyRecord(JSON.stringify({...s,cursor:0})),undefined);assert.equal(alchemyCellResult(freshAlchemy(),ALCHEMY_EDITS[0],null),'unloaded');
});
test('potion recipe is native herbal-bench only and native consumption owns the inventory',()=>{
 const b=JSON.parse(readFileSync(new URL('../behavior_pack/blocks/home_herbal_bench.json',import.meta.url)))['minecraft:block'].components;const r=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/dusk_elixir.json',import.meta.url)))['minecraft:recipe_shapeless'];const item=JSON.parse(readFileSync(new URL('../behavior_pack/items/dusk_elixir.json',import.meta.url)))['minecraft:item'];assert.deepEqual(b['minecraft:crafting_table'].crafting_tags,['lanternmap_alchemy']);assert.deepEqual(r.tags,['lanternmap_alchemy']);assert.deepEqual(r.ingredients.map(x=>x.item),['lanternmap:material_resin','lanternmap:material_crystal']);assert.equal(r.result.item,ALCHEMY_POTION);assert.equal(r.result.count,1);assert.deepEqual(r.unlock,[{item:'lanternmap:material_resin'}]);assert.equal(item.components['minecraft:food'].can_always_eat,true);assert.ok(item.components['lanternmap:alchemy_consume']);
});

test('water breathing potion is an original native herbal recipe with no food reward or scripted inventory mutation',()=>{
 const r=JSON.parse(readFileSync(new URL('../behavior_pack/recipes/breathing_elixir.json',import.meta.url)))['minecraft:recipe_shapeless'];
 const c=JSON.parse(readFileSync(new URL('../behavior_pack/items/breathing_elixir.json',import.meta.url)))['minecraft:item'].components;
 assert.deepEqual(r.tags,['lanternmap_alchemy']);assert.deepEqual(r.unlock,{context:'AlwaysUnlocked'});assert.deepEqual(r.ingredients.map(x=>x.item),['lanternmap:material_pipe_shell','lanternmap:material_veilflower']);assert.equal(r.result.item,'lanternmap:breathing_elixir');assert.equal(r.result.count,1);
 assert.equal(c['minecraft:food'].nutrition,0);assert.equal(c['minecraft:food'].can_always_eat,true);assert.equal(c['minecraft:use_animation'],'drink');assert.ok(c['lanternmap:breathing_consume']);
});
