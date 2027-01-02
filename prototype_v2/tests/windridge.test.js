import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {GROUND_WINDRIDGE as P,GROUND_WINDRIDGE_SHA as S} from '../behavior_pack/scripts/ground_windridge_plan.js';
import {GROUND_NORTHWOOD as N} from '../behavior_pack/scripts/ground_northwood_plan.js';
import {locateGround,addVisit,coverage} from '../behavior_pack/scripts/exploration_rules.js';
import {CHESTS,TAG,installTreasureBoxes,interactTreasure,readTreasureLedger} from '../behavior_pack/scripts/treasure.js';
const key=(x,y,z)=>[x,y,z].join(','),cells=new Map(),h=new Map(P.height.map(([x,z,y])=>[x+','+z,y]));
for(const [x,y,z,X,Y,Z,t] of P.volumes)for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=key(a,b,c);assert(!cells.has(k));cells.set(k,t)}
const at=(x,y,z)=>cells.get(key(x,y,z))??'minecraft:air';
const walk=(x,z)=>{const y=h.get(x+','+z);return Number.isFinite(y)&&at(x,y+1,z)==='minecraft:air'&&at(x,y+2,z)==='minecraft:air'};
test('windridge has nonuniform continuous hills and two actual seam roads without overlapping the forest',()=>{
 assert.equal(P.columns,10240);assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),S);assert.deepEqual(P.bounds,[334,-352,413,-225]);
 const ys=P.height.map(q=>q[2]);assert(Math.max(...ys)-Math.min(...ys)>=12&&new Set(ys).size>=12);
 for(const [x,z,y] of P.height)for(const [dx,dz] of [[1,0],[0,1]]){const v=h.get((x+dx)+','+(z+dz));assert(v===undefined||Math.abs(v-y)<=1)}
 const old=new Map(N.height.map(([x,z,y])=>[x+','+z,y]));
 for(const z of [-337,-336,-335,-252,-251,-250]){assert.equal(old.get('333,'+z),h.get('334,'+z));assert.equal(at(334,-60,z),'lanternmap:path')}
 const seen=new Set(['334,-336']),todo=[[334,-336]];
 for(let i=0;i<todo.length;i++){const [x,z]=todo[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=a+','+b;if(seen.has(k)||!walk(a,b)||Math.abs(h.get(k)-h.get(x+','+z))>1)continue;seen.add(k);todo.push([a,b])}}
 assert(seen.has('334,-251'));for(const [x,,z] of [P.marker,P.cache])assert([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>seen.has((x+dx)+','+(z+dz))), 'isolated landmark');
 assert.equal(at(...P.marker),'lanternmap:survey_tag');assert.equal(at(...P.cache),'lanternmap:cache');
 assert.equal(P.trees.length,39);assert.equal(P.rocks.length,38);assert.equal(P.flowers.length,70);
});
test('fawn homes are separate verified terrain patches, not authored routes or structure footprints',()=>{
 assert.equal(P.slots.length,4);assert(new Set(P.slots.map(s=>s.id)).size===4);
 for(const s of P.slots){const [x,y,z]=s.spawn;assert(P.habitats[s.habitat].some(q=>q.join(',')===s.spawn.join(',')));assert.equal(h.get(x+','+z)+1,y);assert(walk(x,z));assert(at(x,y-1,z)!=='lanternmap:path');}
 assert.equal(locateGround({x:334.5,y:-59,z:-336.5},id=>id!=='windridge_07'),null);
 const a=locateGround({x:334.5,y:-59,z:-336.5});assert.equal(a.region,'windridge_07');const v=addVisit(undefined,'A',a.region,a.cell);assert.equal(v.status,'new');
});
test('authored shelter cache refuses incomplete installation and records one independent reward per principal',()=>{
 const c=CHESTS.find(c=>c.id==='windridge_shelter'),props=new Map();let blockType='lanternmap:cache',writes=0;
 const world={getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)};
 const dim={world,id:'minecraft:overworld',getBlock:q=>({location:{x:q.x,y:q.y,z:q.z},typeId:q.x===c.x&&q.y===c.y&&q.z===c.z?blockType:'minecraft:air',setType:()=>writes++})};
 const p=name=>({name,world,dimension:dim,location:{x:c.x+.5,y:c.y,z:c.z+.5},getDynamicProperty:()=>undefined,sendMessage:()=>{}});
 const a=p('Alice'),b=p('Bob'),click=q=>interactTreasure(world,{player:q,block:dim.getBlock(c),isFirstEvent:true});
 installTreasureBoxes(world,dim);assert.equal(click(a),false);
 props.set(c.site,JSON.stringify({v:1,digest:S,phase:'complete',cursor:P.volumes.length}));installTreasureBoxes(world,dim);assert.equal(props.get(TAG+'.installed.'+c.id),true);
 assert(click(a));assert(click(b));assert.equal(readTreasureLedger(world,a).opened[c.id].relic,c.relic);const n=readTreasureLedger(world,a).shards;click(a);assert.equal(readTreasureLedger(world,a).shards,n);
 blockType='minecraft:air';installTreasureBoxes(world,dim);assert.equal(blockType,'minecraft:air');assert.equal(writes,0);
});
