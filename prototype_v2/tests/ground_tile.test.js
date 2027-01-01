import assert from 'node:assert/strict';
import test from 'node:test';
import {GROUND_TILE as P,GROUND_TILE_SHA} from '../behavior_pack/scripts/ground_tile_plan.js';
import {createHash} from 'node:crypto';
test('tile is original, deterministic, chunk bounded and nonoverlapping',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),GROUND_TILE_SHA);
 assert.equal(P.columns,11520);let seen=new Set();
 for(const v of P.volumes){const [x,y,z,X,Y,Z,t]=v;assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));assert.ok(x>=206&&X<=301&&z>=-224&&Z<=-105&&y>=-60);for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=a+','+b+','+c;assert.equal(seen.has(k),false);seen.add(k)}}
});
test('natural terrain, contained pond, path grading and actual landmark',()=>{
 const h=new Map(P.height.map(([x,z,y])=>[x+','+z,y])),wet=new Set(P.pond.map(([x,z])=>x+','+z));assert.ok(wet.size>100);assert.ok(P.trees.length>10);
 for(const [x,z,y] of P.height)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(Math.abs(y-(h.get(a+','+b)??-61))<=1);
 for(const [x,z] of P.pond)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(wet.has(a+','+b)||h.get(a+','+b)>=-55);
 for(const route of P.paths)for(const [x,z] of route)assert.ok(h.has(x+','+z)&&!wet.has(x+','+z));
 assert.ok(P.volumes.some(v=>v[0]<=P.marker[0]&&P.marker[0]<=v[3]&&v[1]<=P.marker[1]&&P.marker[1]<=v[4]&&v[2]<=P.marker[2]&&P.marker[2]<=v[5]&&v[6]==='lanternmap:survey_tag'));
});

