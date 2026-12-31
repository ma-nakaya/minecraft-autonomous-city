import test from 'node:test';import assert from 'node:assert/strict';
import {SLUICE_PLAN as P} from '../behavior_pack/scripts/sluice_plan.js';
import {EAST_PLAN as E} from '../behavior_pack/scripts/east_plan.js';
import {TYPES,AIR,WATER,key,readState,reserve,finish,stateCells,allowedTransition,movementIndex,plateOccupied,receipt} from '../behavior_pack/scripts/sluice_rules.js';
const n=P.rail.length,initial=()=>readState(undefined,n),actual=s=>new Map([...stateCells(P,s)].map(([k,v])=>[k,v.type]));
test('independent terrain, grade and walkable room, no overlap and fully contained basin',()=>{
 const old=new Map(E.height.map(([x,z,y])=>[x+','+z,y])),h=new Map(P.height.map(([x,z,y])=>[x+','+z,y]));
 for(const [k,y]of h){assert(!old.has(k));const [x,z]=k.split(',').map(Number);for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){let q=(x+dx)+','+(z+dz);assert(Math.abs(y-(h.get(q)??old.get(q)??-61))<=1)}}
 const cells=new Map();for(const [x,y,z,X,Y,Z,t]of P.volumes){assert((X-x+1)*(Y-y+1)*(Z-z+1)<=4096);for(let xx=x;xx<=X;xx++)for(let zz=z;zz<=Z;zz++)for(let yy=y;yy<=Y;yy++){let k=[xx,yy,zz].join(',');assert(!cells.has(k));cells.set(k,t)}}assert.equal(cells.size,P.blocks);
 for(const [x,y,z,t]of P.tankWalls)assert.equal(cells.get([x,y,z].join(',')),t);
 const tank=new Set(P.tank.map(key));for(const a of P.tank){assert(!cells.has(key(a)));for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){let k=[a[0]+dx,a[1],a[2]+dz].join(',');assert(tank.has(k)||cells.has(k),k)}}
 for(const a of [...P.door1,...P.door2])assert.equal(cells.get(key(a)),TYPES.door);
 assert.equal(cells.get(key(P.rail[0])),TYPES.weight);
});
test('physical push/pull is constrained to side and rail, no out-of-range moves',()=>{
 let s=initial();const a=P.rail[0],p={x:a[0]-1.5,y:a[1],z:a[2]+.5};
 assert.equal(movementIndex(s,P.rail,p,false),1);assert.equal(movementIndex(s,P.rail,p,true),null);
 s=finish(reserve(s,{kind:'move',from:0,to:1},n),n);assert.equal(s.crate,1);
 assert.equal(movementIndex(s,P.rail,{x:P.rail[1][0]-1.5,y:a[1],z:a[2]+.5},true),0);
 assert.equal(movementIndex(s,P.rail,{x:a[0]+.5,y:a[1],z:a[2]+5},false),null);
});
test('pending move preserves one weight, refuses foreign blocks and lost weight',()=>{
 const s=reserve(initial(),{kind:'move',from:0,to:1},n),o=actual(initial());
 assert(allowedTransition(P,s,o));o.set(key(P.rail[1]),TYPES.weight);assert(allowedTransition(P,s,o));
 o.set(key(P.rail[0]),AIR);assert(allowedTransition(P,s,o));o.set(key(P.rail[1]),AIR);assert(!allowedTransition(P,s,o));
 o.set(key(P.rail[1]),TYPES.weight);o.set(key(P.rail[2]),'minecraft:dirt');assert(!allowedTransition(P,s,o));
 assert.equal(reserve(s,{kind:'move',from:0,to:2},n),null)
});
test('two plate inputs; player/summon location or weight, not a nearby or airborne actor',()=>{
 const a=P.plates[0],b=P.plates[1],p={x:a.x+.5,y:a.y+1,z:a.z+.5};
 assert(plateOccupied(a,null,[p]));assert(!plateOccupied(b,null,[p]));assert(!plateOccupied(a,null,[{...p,y:p.y+1}]));
 assert(plateOccupied(b,[b.x,b.y+1,b.z],[]));
});
test('prime, fill, reset transition only expected blocks, actual water and gate changes',()=>{
 const s=initial();assert.equal(reserve(s,{kind:'fill'},n),null);
 const pending=reserve(s,{kind:'prime'},n),p=finish(pending,n);
 assert.equal(p.stage,'primed');assert.equal(stateCells(P,p).get(key(P.door1[0])).type,AIR);assert.equal(stateCells(P,p).get(key(P.door2[0])).type,TYPES.door);
 const f=finish(reserve(p,{kind:'fill'},n),n);assert.equal(f.stage,'flowing');assert.equal(stateCells(P,f).get(key(P.tank[0])).type,WATER);assert.equal(stateCells(P,f).get(key(P.door2[0])).type,AIR);
 const reset=reserve(f,{kind:'reset'},n);assert(allowedTransition(P,reset,actual(f)));const z=finish(reset,n);assert(z.stage==='locked'&&z.crate===0);
 assert(!allowedTransition(P,reset,new Map([...actual(f),[key(P.tank[0]),'minecraft:lava']])));
});
test('reward separate by principal, malformed state fails closed',()=>{
 const a=receipt(undefined,'a'),b=receipt(undefined,'b');assert.equal(a.phase,'new');assert.equal(b.phase,'new');
 assert.equal(receipt(JSON.stringify({...a,phase:'done'}),'b'),null);assert.equal(receipt('bad','a'),null);
 assert.equal(readState('bad',n),null);assert.equal(readState(JSON.stringify({...initial(),crate:n}),n),null);
});

