import test from 'node:test';
import assert from 'node:assert/strict';
import {GROUND_NORTHWOOD as P} from '../behavior_pack/scripts/ground_northwood_plan.js';
import {GROUND_TILE as M} from '../behavior_pack/scripts/ground_tile_plan.js';
import {locateGround} from '../behavior_pack/scripts/exploration_rules.js';
test('northwood exact bounded forest, contained lake, and route seam',()=>{
 assert.equal(P.columns,16384);assert.equal(P.height.length,P.columns);assert.ok(P.trees.length>=40&&P.flowers.length>50&&P.reeds.length>30);
 const h=new Map(P.height.map(([x,z,y])=>[x+','+z,y])),wet=new Set(P.lake.map(q=>q.join(',')));
 for(const [x,z,y] of P.height)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])assert.ok(Math.abs(y-(h.get((x+dx)+','+(z+dz))??-61))<=1);
 for(const [x,z] of P.lake)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])assert.ok(wet.has((x+dx)+','+(z+dz))||(h.get((x+dx)+','+(z+dz))??-61)>=-56);
 const old=new Set(M.height.map(([x,z])=>x+','+z));assert.ok(P.height.every(([x,z])=>!old.has(x+','+z)));
 assert.ok(M.paths.some(p=>p.some(([x,z])=>x===251&&z===-224)));assert.ok(P.paths.some(p=>p.some(([x,z])=>x===251&&z===-225)));
 assert.equal(locateGround({x:251.5,y:-59,z:-225.5},id=>id!=='northwood_03'),null);
 assert.equal(locateGround({x:251.5,y:-59,z:-225.5}).region,'northwood_03');
});
test('actual volume union disjoint, chunk bounded, water final',()=>{
 const cells=new Set();let water=0;
 for(const [i,v] of P.volumes.entries()){const [x,y,z,X,Y,Z,t]=v;assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));assert.ok(y>=-60);
  if(i>=P.waterStart){assert.equal(t,'minecraft:water');water+=(X-x+1)*(Y-y+1)*(Z-z+1)}
  else assert.notEqual(t,'minecraft:water');
  for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=a+','+b+','+c;assert.ok(!cells.has(k));cells.add(k)}
 }
 assert.equal(water,P.lake.length);assert.equal(P.volumes.filter(v=>v[6]==='lanternmap:survey_tag').length,1);
});
