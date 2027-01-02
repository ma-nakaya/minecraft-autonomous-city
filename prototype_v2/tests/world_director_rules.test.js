import test from 'node:test';
import assert from 'node:assert/strict';
import {validProject,approveProposal,freshWork,physicalState,reserveWork,pendingEdit,confirmWork} from '../behavior_pack/scripts/world_director_rules.js';
const p={id:'orchard-stand',digest:'d1',region:'springwood',worker:'haru',units:[{source:[1,0,0],target:[4,0,0],pickup:[0,0,0],work:[3,0,0],type:'lanternmap:beam'},{source:[1,1,0],target:[4,1,0],pickup:[0,0,0],work:[3,0,0],type:'lanternmap:roof'}]},q={kind:'construction',project:p.id,factId:'f1'},f={id:'f1',region:p.region,project:p.id,demand:true,siteClear:true,stockVerified:true,localWorker:p.worker,tick:50};
const env=()=>{const m=new Map(p.units.flatMap(u=>[[u.source.join(','),u.type],[u.target.join(','),'minecraft:air']]));return {get:q=>m.get(q.join(',')),set:(q,v)=>m.set(q.join(','),v)}};
test('bounded fresh local fact and no arbitrary model edits',()=>{assert(validProject(p));assert(approveProposal(q,f,p,50));assert(!approveProposal({...q,edits:[]},f,p,50));assert(!approveProposal(q,{...f,siteClear:false},p,50));assert(!approveProposal(q,{...f,stockVerified:false},p,50));assert(!approveProposal(q,f,p,251));assert(!approveProposal(q,f,p,49));assert(!validProject({...p,units:[p.units[0],p.units[0]]}));});
test('one physical unit removed and placed, restart can confirm exact pending only once',()=>{const {get,set}=env();let s=freshWork(p,q,f,60);assert.equal(physicalState(s,p,get),'ready');assert.equal(reserveWork(s,p,'oru','pickup',get),null);for(let i=0;i<p.units.length;i++){for(const kind of ['pickup','place']){assert.equal(s.cursor,i);s=reserveWork(s,p,'haru',kind,get);assert.equal(physicalState(s,p,get),'reserved');assert.equal(confirmWork(s,p,get),null);const x=pendingEdit(s,p);set(x.q,x.after);s=JSON.parse(JSON.stringify(s));assert.equal(physicalState(s,p,get),'recoverable');s=confirmWork(s,p,get);assert(s);assert.equal(confirmWork(s,p,get),null);}}assert.equal(physicalState(s,p,get),'complete');assert.equal(s.cursor,2);assert.equal(reserveWork(s,p,'haru','pickup',get),null);});
test('foreign block or unloaded source freezes work without minting material',()=>{const {get,set}=env();let s=freshWork(p,q,f,60);s=reserveWork(s,p,'haru','pickup',get);set(p.units[0].source,'minecraft:stone');assert.equal(physicalState(s,p,get),'conflict');assert.equal(confirmWork(s,p,get),null);set(p.units[0].source,undefined);assert.equal(physicalState(s,p,get),'conflict');set(p.units[0].source,'minecraft:air');set(p.units[1].target,'minecraft:stone');assert.equal(physicalState(s,p,get),'conflict');});

import {ORCHARD_WORK,ORCHARD_WORK_SITE} from '../behavior_pack/scripts/orchard_work_plan.js';
import {ORCHARD_PLAN} from '../behavior_pack/scripts/orchard_plan.js';
test('authored orchard project is finite, supported, disjoint from old fixtures and material conserving',()=>{
 const p=ORCHARD_WORK;assert(validProject(p));assert.equal(p.units.length,13);
 const old=new Set([...ORCHARD_PLAN.edits,...ORCHARD_PLAN.guards].map(q=>q.slice(0,3).join(',')));
 for(const q of [...ORCHARD_WORK_SITE.edits,...ORCHARD_WORK_SITE.guards])assert(!old.has(q.slice(0,3).join(',')));
 for(const u of p.units){assert(ORCHARD_WORK_SITE.edits.some(q=>q.slice(0,3).join(',')===u.source.join(',')&&q[3]==='minecraft:air'&&q[4]===u.type));assert(ORCHARD_WORK_SITE.guards.some(q=>q.slice(0,3).join(',')===u.target.join(',')&&q[3]==='minecraft:air'));}
 const map=new Map(ORCHARD_WORK_SITE.guards.map(q=>[q.slice(0,3).join(','),q[3]]));for(const u of p.units)assert(map.has([u.target[0],-57,u.target[2]].join(',')));
});
