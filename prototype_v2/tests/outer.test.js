import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {home,clear,makeOuterTick} from '../behavior_pack/scripts/outer.js';
function map(n){return fs.readFileSync('behavior_pack/functions/'+n+'.mcfunction','utf8').split(/\r?\n/).flatMap(l=>l.startsWith('function ')?map(l.slice(9)):l&&!l.startsWith('#')?[l.split(/\s+/)]:[])}
const cmds=map('setup_complete').map(([op,...a])=>({lo:a.slice(0,3).map(Number),hi:(op==='fill'?a.slice(3,6):a.slice(0,3)).map(Number),id:a[op==='fill'?6:3]})).reverse();
const dim={id:'overworld',getBlock(p){const v=[p.x,p.y,p.z].map(Math.floor);return {typeId:cmds.find(c=>v.every((n,i)=>n>=Math.min(c.lo[i],c.hi[i])&&n<=Math.max(c.lo[i],c.hi[i])))?.id??'minecraft:air'}}};
test('outer route has continuous floor/headroom on setup_complete',()=>{
 for(let z=-4.5;z<=5.5;z+=.25)assert.ok(clear(dim,{...home,z}),z);
 assert.ok(!clear(dim,{x:0,y:71,z:0}));
});
test('one spawn/restart, warned pursuit, only players in same strip harmed; safe retreat',()=>{
 const entities=[];let spawns=0, prop=false,tips=0,hits=0;
 const d={...dim,getEntities:()=>entities,spawnEntity:(id,p)=>{spawns++;const e={location:p,setProperty(){},teleport(q){e.location=q},remove(){entities.splice(entities.indexOf(e),1)}};entities.push(e);return e}};
 const p={id:'A',location:{...home,z:2},getGameMode:()=>'survival',dimension:d,onScreenDisplay:{setActionBar(){tips++}},applyDamage(){hits++;return true;}};
 const w={getDynamicProperty:()=>prop,setDynamicProperty:()=>prop=true,getAllPlayers:()=>[p]};
 let tick=makeOuterTick();
 tick(w,d,0);tick(w,d,20);
 assert.equal(tips,1);assert.equal(entities[0].location.z,home.z);
 for(let i=32;i<=65;i+=4)tick(w,d,i);
 assert.ok(hits>0);
 let h=hits;
 p.location={x:-29.5,y:62,z:2};
 for(let i=66;i<150;i+=4)tick(w,d,i);
 assert.equal(hits,h);assert.ok(entities[0].location.z<1);
 tick=makeOuterTick();tick(w,d,160);
 entities.pop();tick(w,d,180);assert.equal(spawns,1);
});



test('outer corridor hostile closes several blocks quickly, without crossing its physical leash',()=>{
 const entities=[];let placed=false,hits=0;
 const d={...dim,getEntities:()=>entities,spawnEntity:(_id,p)=>{const e={location:{...p},setProperty(){},teleport(q){this.location={...q}}};entities.push(e);return e}};
 const p={id:'speed',location:{...home,z:5.1},getGameMode:()=>'survival',dimension:d,onScreenDisplay:{setActionBar(){}},applyDamage(){hits++;return true}};
 const w={getDynamicProperty:()=>placed,setDynamicProperty:()=>placed=true,getAllPlayers:()=>[p]};
 const tick=makeOuterTick();tick(w,d,0);
 for(let i=4;i<=48;i+=4)tick(w,d,i);
 assert.ok(entities[0].location.z-home.z>2.8);
 const old=hits;p.location={x:-29.5,y:62,z:5.1};
 for(let i=52;i<=160;i+=4)tick(w,d,i);
 assert.equal(hits,old);assert.ok(entities[0].location.z<1.0);
});
