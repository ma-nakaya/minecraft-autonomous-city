import test from 'node:test';import assert from 'node:assert/strict';
import {SPRING_LIFE_PLAN as P,SPRING_LIFE_SHA as S} from '../behavior_pack/scripts/spring_life_plan.js';
import {GROUND_SPRINGWOOD as G} from '../behavior_pack/scripts/ground_springwood_plan.js';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {slotRecord,prepareSpawn,spawnDecision} from '../behavior_pack/scripts/east_rules.js';
test('surveyed Springwood habitats remain bounded, connected, separate and have native support',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),S);
 const m=new Map();for(const [x,y,z,X,Y,Z,t] of G.volumes)for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++)m.set([a,b,c].join(','),t);
 const T=(x,y,z)=>m.get([x,y,z].join(','))??'minecraft:air',seen=new Set();let n=0;
 for(const a of Object.values(P.areas)){
  assert.ok(a.cells.length>=20);
  const own=new Map(a.cells.map(([x,y,z])=>[[x,z].join(','),y]));
  for(const [x,y,z] of a.cells){const k=[x,z].join(',');assert.ok(!seen.has(k));seen.add(k);assert.equal(T(x,y+1,z),'minecraft:air');
   if(a.kind==='fish')assert.equal(T(x,y,z),'minecraft:water');else{assert.equal(T(x,y,z),'minecraft:air');assert.ok(['lanternmap:ground','lanternmap:moss','lanternmap:path','lanternmap:stone'].includes(T(x,y-1,z)))}
   assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>Math.abs((own.get([x+dx,z+dz].join(','))??Infinity)-y)<=1));n++}
 }
 assert.equal(n,1007);assert.equal(P.slots.length,12);assert.equal(P.slots.filter(s=>s.kind==='fish').length,8);assert.equal(P.slots.filter(s=>s.kind==='hare').length,4);
 for(const s of P.slots)assert.ok(P.areas[s.habitat].cells.some(q=>q.join(',')===s.spawn.join(',')));
});
test('scenic species do not become captive combatants and generation is never recreated when unobserved',()=>{
 for(const name of ['spring_dart','moss_hare']){
  const e=JSON.parse(readFileSync(new URL('../behavior_pack/entities/'+name+'.json',import.meta.url)))['minecraft:entity'];
  assert.equal(e.description.is_spawnable,false);assert.equal(e.components['minecraft:damage_sensor'].triggers[0].deals_damage,false);
  assert.equal(e.components['minecraft:persistent']!==undefined,true);
  assert.equal(e.components['minecraft:physics'].has_gravity,name==='moss_hare');
 }
 const initial=slotRecord(undefined);assert.equal(spawnDecision(initial,0,0,true),'spawn');
 const p=prepareSpawn(initial);assert.equal(spawnDecision(p,0,0,true),'unobserved');assert.equal(spawnDecision(p,1,0,true),'confirm');
 assert.equal(spawnDecision({...p,phase:'alive'},0,0,true),'unobserved');
});
import {springViewCandidate,springViewClear} from '../behavior_pack/scripts/spring_life_rules.js';
test('actual view geometry refuses behind, off-ray, distant and blocked targets; water visibility only for fish',()=>{
 const h={x:0,y:0,z:0},v={x:1,y:0,z:0};
 assert.equal(springViewCandidate(h,v,{x:5,y:.1,z:0})>0,true);
 assert.equal(springViewCandidate(h,v,{x:-1,y:0,z:0}),null);
 assert.equal(springViewCandidate(h,v,{x:5,y:1,z:0}),null);
 assert.equal(springViewCandidate(h,v,{x:9,y:0,z:0}),null);
 assert.equal(springViewClear(h,{x:5,y:0,z:0},()=> 'minecraft:water',true),true);
 assert.equal(springViewClear(h,{x:5,y:0,z:0},()=> 'minecraft:water',false),false);
 assert.equal(springViewClear(h,{x:5,y:0,z:0},p=>p.x>2&&p.x<3?'minecraft:stone':'minecraft:water',true),false);
 assert.equal(springViewClear(h,{x:5,y:0,z:0},()=>null,true),false);
});
