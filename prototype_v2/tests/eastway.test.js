import test from 'node:test';import assert from 'node:assert/strict';import {GROUND_EASTWAY as P,GROUND_EASTWAY_SHA as S} from '../behavior_pack/scripts/ground_eastway_plan.js';import {createHash} from 'node:crypto';
test('authored eastway 81 chunks, gradual dry terrain and actual arch/waystation',()=>{
 assert.equal(P.columns,20736);assert.equal(createHash('sha256').update(JSON.stringify(P)).digest('hex'),S);
 const m=new Map();for(const [x,y,z,X,Y,Z,t] of P.volumes){assert.equal(Math.floor(x/16),Math.floor(X/16));assert.equal(Math.floor(z/16),Math.floor(Z/16));assert.ok(x>=368&&X<=511&&z>=16&&Z<=159&&y>=-60);for(let a=x;a<=X;a++)for(let b=y;b<=Y;b++)for(let c=z;c<=Z;c++){const k=[a,b,c].join(',');assert.ok(!m.has(k));m.set(k,t)}}
 const h=new Map(P.height.map(([x,z,y])=>[[x,z].join(','),y]));
 for(const [x,z,y] of P.height)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]])assert.ok(Math.abs(y-(h.get([a,b].join(','))??-61))<=1);
 assert.ok(P.paths[0].some(([x,z])=>x===368&&z===109));
 for(let x=435;x<=437;x++){const y=h.get([x,97].join(','));assert.ok(!m.has([x,y+1,97].join(','))&&!m.has([x,y+2,97].join(',')));assert.equal(m.get([x,P.arch[1],97].join(',')),'lanternmap:stone')}
 assert.equal(m.get(P.marker.join(',')),'lanternmap:survey_tag');assert.ok(P.trees.length>=50&&P.wash.length>1000);assert.ok([...m.values()].includes('lanternmap:clay_ground'));
});
