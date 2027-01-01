import test from 'node:test';import assert from 'node:assert/strict';
import {GROUND_SPRINGWOOD as P,GROUND_SPRINGWOOD_SHA as S} from '../behavior_pack/scripts/ground_springwood_plan.js';
import {createHash} from 'node:crypto';
import {locateGround,coverage,addVisit,visitKey} from '../behavior_pack/scripts/exploration_rules.js';
test('springwood has connected entrances, actual walkable route centers and separate water/solid volumes',()=>{
 assert.equal(P.columns,20736);assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),S);assert.deepEqual(P.bounds,[512,16,655,159]);
 const m=new Map();for(const [x,y,z,X,Y,Z,t] of P.volumes){assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));assert.ok(x>=512&&X<=655&&z>=16&&Z<=159&&y>=-60);for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=[a,b,c].join(',');assert.ok(!m.has(k));m.set(k,t)}}
 const h=new Map(P.height.map(([x,z,y])=>[[x,z].join(','),y])),wet=new Set(P.wet.map(q=>q.join(','))),deck=new Set(P.deck.map(q=>q.join(','))),steps=new Map(P.steps.map(([x,z,y])=>[[x,z].join(','),y]));
 for(const [x,z,y] of P.height)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){assert.ok(Math.abs(y-(h.get([a,b].join(','))??-61))<=1);if(wet.has([x,z].join(','))&&!wet.has([a,b].join(',')))assert.ok(h.get([a,b].join(','))>=-56);}
 for(const v of P.paths){let prev=null;for(const [x,z] of v){const k=[x,z].join(','),y=deck.has(k)?-55:steps.get(k)??h.get(k);assert.ok(!m.has([x,y+1,z].join(','))&&!m.has([x,y+2,z].join(',')),k);assert.ok(prev===null||Math.abs(y-prev)<=1,k);prev=y;}}
 for(const z of [63,64,65,118,119,120])assert.equal(m.get([512,-60,z].join(',')),'lanternmap:path');
 for(const v of [P.marker,P.sideMarker])assert.equal(m.get(v.join(',')),'lanternmap:survey_tag');
 assert.ok(P.wet.length>800&&P.trees.length>100&&P.paths.length>=9&&P.landmarks.length===3);
});
test('springwood is independent region and not discovered until installed and physically visited',()=>{
 const p={x:513,y:-59,z:64},old={x:511,y:-59,z:64};assert.equal(locateGround(p,id=>id!=='springwood_06'),null);
 assert.equal(locateGround(old).region,'eastway_05');assert.deepEqual(locateGround(p),{region:'springwood_06',cell:'32,4'});
 const k=visitKey('A','springwood_06'),s=addVisit(undefined,'A','springwood_06','32,4');const read=x=>x===k?JSON.stringify(s.record):undefined;
 assert.equal(coverage('A',()=>true,read).visited,1);assert.equal(coverage('B',()=>true,read).visited,0);assert.equal(coverage('A',id=>id!=='springwood_06',read).visited,0);
});
