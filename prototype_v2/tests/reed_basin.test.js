import assert from 'node:assert/strict';
import test from 'node:test';
import {GROUND_REED_BASIN as P,GROUND_REED_BASIN_SHA as S} from '../behavior_pack/scripts/ground_reed_basin_plan.js';
import {createHash} from 'node:crypto';
test('reed basin geometry is deterministic, chunk-bounded and disjoint',()=>{
 assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),S);
 assert.equal(P.columns,16384);const cells=new Map();
 for(const [x,y,z,X,Y,Z,t] of P.volumes){assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));assert.ok(x>=240&&X<=367&&z>=24&&Z<=151&&y>=-60);for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=[a,b,c].join(',');assert.equal(cells.has(k),false);cells.set(k,t)}}
 const wet=new Set(P.wet.map(v=>v.join(','))),deck=new Set(P.deck.map(v=>v.join(','))),h=new Map(P.height.map(([x,z,y])=>[[x,z].join(','),y]));
 assert.equal(wet.size,816);assert.ok(P.reeds.length>40);
 for(const [x,z,y] of P.height)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(Math.abs(y-(h.get(a+','+b)??-61))<=1);
 for(const [x,z] of P.wet){assert.equal(cells.get([x,-56,z].join(',')),'minecraft:water');for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(wet.has(a+','+b)||h.get(a+','+b)>=-56)}
 for(const [x,z] of P.deck)assert.equal(cells.get([x,-55,z].join(',')),'lanternmap:beam');
 for(const route of P.paths)for(const [x,z] of route)if(wet.has([x,z].join(',')))assert.ok(deck.has([x,z].join(',')));
 assert.equal(cells.get(P.marker.join(',')),'lanternmap:survey_tag');assert.ok(P.paths[0].some(([x,z])=>x===300&&z===24));
});
