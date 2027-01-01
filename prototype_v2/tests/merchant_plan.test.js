import test from 'node:test';import assert from 'node:assert/strict';
import {MERCHANT_BUILD_PLAN as P,MERCHANT_BUILD_DIGEST as D} from '../behavior_pack/scripts/merchant_build_plan.js';
import {VENUE_COUNTERS} from '../behavior_pack/scripts/trade_venue.js';
import {planWalk,bodyClear} from '../behavior_pack/scripts/navigation.js';
const at=(x,y,z)=>P.find(c=>c.x===x&&c.y===y&&c.z===z);
test('shop plan safeguards unique measured cells and leaves existing tree unchanged',()=>{
 assert.equal(new Set(P.map(c=>[c.x,c.y,c.z].join(','))).size,P.length);assert.match(D,/^[0-9a-f]{64}$/);
 for(const c of P){assert.ok(['minecraft:air','lanternmap:ground','lanternmap:path'].includes(c.before)||(c.z===-17&&c.y===76&&c.before===c.after&&['lanternmap:beam','lanternmap:roof'].includes(c.before)))}
 assert.equal(P.filter(c=>c.after==='lanternmap:shop_door').length,4);
 assert.equal(at(-5,71,-20).after,'lanternmap:market_counter');assert.ok(VENUE_COUNTERS.some(v=>v.zone==='west'&&v.pos.x===-5&&v.pos.z===-20));
});
test('customer area, stock room and work route have actual clear floor after construction',()=>{
 const types=new Map(P.map(c=>[[c.x,c.y,c.z].join(','),c.after==='lanternmap:shop_door'?'minecraft:air':c.after]));
 const d={getBlock:p=>({typeId:types.get([p.x,p.y,p.z].join(','))??null})};
 const desk={x:-5.5,y:71,z:-19.5},stock={x:-8.5,y:71,z:-19.5},customer={x:-3.5,y:71,z:-19.5},entry={x:-1.5,y:71,z:-18.5};
 for(const p of [desk,stock,customer,entry])assert.ok(bodyClear(d,p),JSON.stringify(p));
 assert.ok(planWalk(d,desk,stock,{maxNodes:120}));assert.ok(planWalk(d,entry,customer,{maxNodes:120}));
});
