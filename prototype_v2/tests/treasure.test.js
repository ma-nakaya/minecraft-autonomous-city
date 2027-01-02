import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {CHESTS,TAG,claim,buyHint,installTreasureBoxes,interactTreasure,handleTreasureBefore,treasureChatCommand,handleTreasureChat,readTreasureLedger,treasureLedgerKey,configurePhysicalTreasure} from "../behavior_pack/scripts/treasure.js";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";
const root=new URL("../",import.meta.url);
function lines(n){
 return fs.readFileSync(new URL("behavior_pack/functions/"+n+".mcfunction",root),"utf8").split(/\r?\n/).flatMap(l=>l.startsWith("function ")?lines(l.slice(9)):l.startsWith("fill ")||l.startsWith("setblock ")?[l]:[]);
}
const ops=lines("setup_complete").map(l=>{const [op,...v]=l.split(/\s+/);const p=v.slice(0,3).map(Number),q=op==="fill"?v.slice(3,6).map(Number):p;return {p,q,t:v[op==="fill"?6:3]}});
function key(p){return [p.x,p.y,p.z].join(",")}
function mockWorld(){
 const prop=new Map(),changes=new Map();
 const world={getDynamicProperty:k=>prop.get(k),setDynamicProperty:(k,v)=>prop.set(k,v)};
 const dim={world,id:"minecraft:overworld",getBlock(p){
  const xyz=[p.x,p.y,p.z],k=key(p);
  let typeId=changes.get(k);
  if(!typeId)for(let i=ops.length-1;i>=0;i--){const o=ops[i];if(xyz.every((v,j)=>v>=Math.min(o.p[j],o.q[j])&&v<=Math.max(o.p[j],o.q[j]))){typeId=o.t;break}}
  if(!typeId)return undefined;
  return {location:{x:p.x,y:p.y,z:p.z},typeId,setType:v=>changes.set(k,v)};
 }};
 return {world,dim,prop,changes};
}
function player(name,dim){
 const prop=new Map(),messages=[];
 return {name,id:name,world:dim.world,dimension:dim,location:null,isSneaking:false,getDynamicProperty:k=>prop.get(k),setDynamicProperty:(k,v)=>prop.set(k,v),sendMessage:v=>messages.push(v),prop,messages};
}
function click(world,dim,p,c,first=true){
 p.location={x:c.x+.5,y:c.y,z:c.z+.5};
 return interactTreasure(world,{player:p,block:dim.getBlock(c),isFirstEvent:first});
}
function raw(p){return p.world.getDynamicProperty(treasureLedgerKey(p))}
function data(p){return readTreasureLedger(p.world,p)}
test("all 7 caches install once on original empty supported map without altering NPC route",()=>{
 const {world,dim,changes,prop}=mockWorld();
 installTreasureBoxes(world,dim);
 assert.equal(changes.size,7,CHESTS.filter(c=>!changes.has(key(c))).map(c=>c.id+':'+dim.getBlock(c)?.typeId).join(','));
 for(const c of CHESTS.filter(c=>!c.requires&&!c.site)){
  for(const [x,z] of [[-17,24],[-12,24],[16,-19],[6,-19],[0,23],[20,-18],[14,5],[26,0],[32,27],[52,27],[88,24],[94,24],[68,5],[89,6],[95,-7],[3,-22],[89,-18]])assert.ok(Math.hypot(c.x-x,c.z-z)>1.5,c.id+" crosses protected destination "+x+","+z);
  assert.ok(!(c.x>=5&&c.x<=20&&Math.abs(c.z+21)<=1),c.id+" crosses cargo platform");
  assert.equal(prop.get(TAG+".installed."+c.id),true,c.id);
  for(const [a,b] of LAYOUT.edges){
   const p=LAYOUT.waypoints[a],q=LAYOUT.waypoints[b],dx=q.x-p.x,dz=q.z-p.z,t=Math.max(0,Math.min(1,((c.x+.5-p.x)*dx+(c.z+.5-p.z)*dz)/(dx*dx+dz*dz)));
   assert.ok(Math.hypot(c.x+.5-p.x-t*dx,c.z+.5-p.z-t*dz)>1.2,c.id+" "+a+" "+b);
  }
 }
 changes.set(key(CHESTS[0]),"minecraft:air");
 installTreasureBoxes(world,dim);
 assert.equal(changes.get(key(CHESTS[0])),"minecraft:air");
});
test("occupied target remains untouched; reload after interruption adopts exact installed block",()=>{
 const {world,dim,changes,prop}=mockWorld(),a=CHESTS[0],b=CHESTS[1];
 changes.set(key(a),"lanternmap:plaster");
 changes.set(key(b),"lanternmap:cache");
 installTreasureBoxes(world,dim);
 assert.equal(changes.get(key(a)),"lanternmap:plaster");
 assert.equal(prop.get(TAG+".installed."+a.id),undefined);
 assert.equal(prop.get(TAG+".installed."+b.id),true);
});
test("two players have independent durable loot, logical key use, repeated claims, and hints",()=>{
 const {world,dim}=mockWorld();installTreasureBoxes(world,dim);
 const a=player("Alice",dim),b=player("Bob",dim),normal=CHESTS[0],locked=CHESTS.find(x=>x.locked==="bronze");
 click(world,dim,a,locked);assert.equal(Boolean(raw(a)),false);
 click(world,dim,a,normal);const snapshot=raw(a);assert.equal(data(a).keys.bronze,1);
 click(world,dim,a,normal);assert.equal(raw(a),snapshot);
 click(world,dim,b,normal);assert.equal(data(b).keys.bronze,1);
 assert.notDeepEqual(data(a).opened,data(b).opened);
 click(world,dim,a,locked);assert.equal(data(a).keys.bronze,0);assert.ok(data(a).opened[locked.id]);assert.equal(data(b).opened[locked.id],undefined);
 const shards=data(a).shards;a.isSneaking=true;click(world,dim,a,normal);assert.equal(data(a).shards,shards-1);
 const after=raw(a);click(world,dim,a,normal,false);assert.equal(raw(a),after);
});
test("failed write prevents announcement and retry does not duplicate durable state",()=>{
 const {world,dim}=mockWorld();installTreasureBoxes(world,dim);
 const a=player("Alice",dim),write=world.setDynamicProperty;world.setDynamicProperty=()=>{throw Error("failed")};
 click(world,dim,a,CHESTS[0]);assert.equal(Boolean(raw(a)),false);assert.ok(!a.messages.some(s=>s.includes("探索手帳に記録しました")));
 world.setDynamicProperty=write;click(world,dim,a,CHESTS[0]);const saved=raw(a);
 click(world,dim,a,CHESTS[0]);assert.equal(raw(a),saved);
});

test("before-event cancels held tool interaction, defers mutation, and rechecks the live box",()=>{
 const {world,dim,changes}=mockWorld();installTreasureBoxes(world,dim);const p=player("Tap",dim),c=CHESTS[0],queued=[];
 p.location={x:c.x+.5,y:c.y,z:c.z+.5};const system={run:f=>queued.push(f)};
 let ev={player:p,block:dim.getBlock(c),isFirstEvent:false,cancel:false};
 assert.equal(handleTreasureBefore(world,system,ev),true);assert.equal(ev.cancel,true);assert.equal(queued.length,0);
 ev={...ev,isFirstEvent:true,cancel:false};handleTreasureBefore(world,system,ev);assert.equal(ev.cancel,true);assert.equal(queued.length,1);assert.equal(Boolean(raw(p)),false);
 changes.set(key(c),"minecraft:air");queued.shift()();assert.equal(Boolean(raw(p)),false);
 changes.set(key(c),"lanternmap:cache");ev.block=dim.getBlock(c);handleTreasureBefore(world,system,ev);queued.shift()();assert.ok(data(p).opened[c.id]);
});
test("native chat fallback opens only visible nearby box, private ledger works anywhere",()=>{
 const {world,dim,changes}=mockWorld();installTreasureBoxes(world,dim);const p=player("Phone",dim),c=CHESTS[0];
 assert.equal(treasureChatCommand("箱：開く"),"open");assert.equal(treasureChatCommand("箱を探す"),null);
 p.location={x:0,y:71,z:0};assert.equal(handleTreasureChat(world,p,"箱：開く"),true);assert.equal(Boolean(raw(p)),false);
 p.location={x:c.x+.5,y:c.y,z:c.z+2.5};changes.set(key({x:c.x,y:72,z:c.z+1}),"lanternmap:stone");changes.set(key({x:c.x,y:71,z:c.z+1}),"lanternmap:stone");
 handleTreasureChat(world,p,"箱：開く");assert.equal(Boolean(raw(p)),false);
 changes.set(key({x:c.x,y:72,z:c.z+1}),"minecraft:air");changes.set(key({x:c.x,y:71,z:c.z+1}),"minecraft:air");p.location={x:c.x+.5,y:c.y,z:c.z+.5};
 handleTreasureChat(world,p,"箱：開く");assert.ok(data(p).opened[c.id]);assert.match(p.messages.at(-1),/探索手帳に記録しました.*持ち物欄には入りません/);const saved=raw(p);
 p.dimension={id:"nether"};handleTreasureChat(world,p,"探索手帳");assert.equal(raw(p),saved);assert.ok(p.messages.some(x=>x.includes("持ち物欄のアイテムではありません")));
 p.dimension=dim;const shards=data(p).shards;handleTreasureChat(world,p,"箱：手掛かり");assert.equal(data(p).shards,shards-1);
 handleTreasureChat(world,p,"探索手帳");assert.ok(p.messages.some(x=>x.includes("購入済みの手掛かり")));
});

test("stable Gamertag reload uses world record despite changed simulated entity ID",()=>{
 const {world,dim,prop}=mockWorld();installTreasureBoxes(world,dim);const p=player("Alice",dim);click(world,dim,p,CHESTS[0]);const saved=raw(p);
 const restored=new Map(prop),world2={getDynamicProperty:k=>restored.get(k),setDynamicProperty:(k,v)=>restored.set(k,v)};const dim2={...dim,world:world2},same=player("aLiCe",dim2);same.id="new-runtime-id";
 assert.equal(same.prop.size,0);assert.equal(raw(same),saved);assert.equal(data(same).keys.bronze,1);click(world2,dim2,same,CHESTS[0]);assert.equal(raw(same),saved);
 click(world2,dim2,same,CHESTS.find(c=>c.locked==="bronze"));assert.equal(data(same).keys.bronze,0);
 const other=player("Other",dim2);assert.equal(Object.keys(data(other).opened).length,0);
});
test("legacy migration writes once and principal collision fails closed",()=>{
 const {world,dim}=mockWorld();installTreasureBoxes(world,dim);const p=player("Legacy",dim),old={v:1,seed:"Legacy|oldid",opened:{},keys:{bronze:0,silver:0},shards:0,hints:[]};claim(old,CHESTS[0]);p.prop.set(TAG,JSON.stringify(old));
 let writes=0;const write=world.setDynamicProperty;world.setDynamicProperty=(...a)=>{writes++;write(...a)};
 assert.deepEqual(readTreasureLedger(world,p),old);assert.equal(writes,1);assert.deepEqual(readTreasureLedger(world,p),old);assert.equal(writes,1);
 const bad=player("Other",dim);write(treasureLedgerKey(bad),raw(p));assert.throws(()=>readTreasureLedger(world,bad),/principal mismatch/);
 click(world,dim,bad,CHESTS[1]);assert.equal(writes,1);
});

test("direct treasure tap cannot grant a hidden box through a wall",()=>{
 const {world,dim,changes}=mockWorld();installTreasureBoxes(world,dim);const p=player("TapWall",dim),c=CHESTS[0];
 p.location={x:c.x+.5,y:c.y,z:c.z+2.5};changes.set(key({x:c.x,y:72,z:c.z+1}),"lanternmap:stone");changes.set(key({x:c.x,y:71,z:c.z+1}),"lanternmap:stone");
 assert.equal(interactTreasure(world,{player:p,block:dim.getBlock(c),isFirstEvent:true}),false);assert.equal(Boolean(raw(p)),false);
});

test('silent treasure write and mismatched readback cannot commit or announce reward',()=>{
 const {world,dim}=mockWorld();installTreasureBoxes(world,dim);const p=player('Silent',dim),c=CHESTS[0],write=world.setDynamicProperty;
 world.setDynamicProperty=()=>{};click(world,dim,p,c);assert.equal(raw(p),undefined);assert.ok(!p.messages.some(s=>s.includes('\u8a18\u9332\u3057\u307e\u3057\u305f')));
 world.setDynamicProperty=write;click(world,dim,p,c);const saved=raw(p);assert.ok(data(p).opened[c.id]);click(world,dim,p,c);assert.equal(raw(p),saved);
 const bad=JSON.parse(saved);bad.state.seed='Different|id';write(treasureLedgerKey(p),JSON.stringify(bad));assert.throws(()=>readTreasureLedger(world,p));
});

test("authored workshop cache is adopted only after physical gate completion, never recreated",()=>{const {world,dim,changes,prop}=mockWorld(),c=CHESTS.find(c=>c.id==="east_workshop"),p=player("A",dim);changes.set(key(c),"lanternmap:cache");changes.set(key({...c,y:c.y+1}),"minecraft:air");installTreasureBoxes(world,dim);assert.equal(prop.get(TAG+".installed."+c.id),undefined);assert.equal(click(world,dim,p,c),false);prop.set(c.requires,"open");installTreasureBoxes(world,dim);assert.equal(prop.get(TAG+".installed."+c.id),true);click(world,dim,p,c);assert.ok(data(p).opened[c.id]);changes.set(key(c),"minecraft:air");installTreasureBoxes(world,dim);assert.equal(changes.get(key(c)),"minecraft:air")});

import {WRECK_PLAN,WRECK_KEY} from '../behavior_pack/scripts/wreck_plan.js';
test('wreck cache uses exact site ledger and actual water sight, stable unique reward; no auto construction',()=>{
 const {world,dim,prop,changes}=mockWorld(),c=CHESTS.find(c=>c.id==='wreck_cabin');
 const p=player('Diver',dim),q={x:c.x+1.5,y:c.y+.5,z:c.z+.5};p.location=q;p.getHeadLocation=()=>q;
 for(let x=c.x;x<=c.x+2;x++)for(let y=c.y;y<=c.y+2;y++)changes.set([x,y,c.z].join(','),'minecraft:water');
 installTreasureBoxes(world,dim);assert.equal(prop.get(TAG+'.installed.'+c.id),undefined);
 changes.set(key(c),'lanternmap:cache');assert.equal(interactTreasure(world,{player:p,block:dim.getBlock(c)}),false);
 prop.set(WRECK_KEY,JSON.stringify({v:1,digest:WRECK_PLAN.digest,phase:'complete',cursor:WRECK_PLAN.edits.length}));
 installTreasureBoxes(world,dim);assert.equal(prop.get(TAG+'.installed.'+c.id),true);
 changes.set([c.x+1,c.y,c.z].join(','),'minecraft:stone');assert.equal(interactTreasure(world,{player:p,block:dim.getBlock(c)}),false);
 changes.set([c.x+1,c.y,c.z].join(','),'minecraft:water');assert.equal(interactTreasure(world,{player:p,block:dim.getBlock(c)}),true);
 const before=raw(p);assert.equal(data(p).opened[c.id].relic,'古い羅針盤');interactTreasure(world,{player:p,block:dim.getBlock(c)});assert.equal(raw(p),before);
});


test('old workshop chest pays one real spear independent of journal and old opened state',()=>{
 const {world,dim,changes,prop}=mockWorld(),c=CHESTS.find(c=>c.id==='east_workshop');prop.set(c.requires,'open');prop.set(TAG+'.installed.'+c.id,true);changes.set(key(c),'lanternmap:cache');changes.set(key({x:c.x,y:c.y+1,z:c.z}),'minecraft:air');changes.set(key({x:c.x,y:c.y+2,z:c.z}),'minecraft:air');
 const a=player('OldA',dim),b=player('NewB',dim);a.inv=[null,null];b.inv=[{type:'x',amount:1}];
 // Original journal-only player. No physical adapter yet; old opened state remains.
 configurePhysicalTreasure(null);click(world,dim,a,c);const old=raw(a);assert(data(a).opened[c.id]);assert.equal(a.inv[0],null);
 configurePhysicalTreasure({inventory:p=>({size:p.inv.length,p}),read:(v,i)=>v.p.inv[i],write:(v,i,item)=>{v.p.inv[i]={...item};return true}});
 try{click(world,dim,a,c);assert.deepEqual(a.inv[0],{type:'lanternmap:roadguard_spear',amount:1});assert.equal(raw(a),old);click(world,dim,a,c);assert.equal(a.inv.filter(Boolean).length,1);click(world,dim,b,c);assert(data(b).opened[c.id]);assert.equal(b.inv[0].type,'x');b.inv[0]=null;click(world,dim,b,c);assert.equal(b.inv[0].type,'lanternmap:roadguard_spear');assert.equal(a.inv.filter(Boolean).length,1)}finally{configurePhysicalTreasure(null)}
});
