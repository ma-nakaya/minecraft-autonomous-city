import test from 'node:test';
import assert from 'node:assert/strict';
import {EXCHANGE_COUNTER,tradeAtCounter} from '../behavior_pack/scripts/trade_venue.js';
test('exchange requires the real counter block, range, unobstructed line and adventuring player',()=>{
 const pos=EXCHANGE_COUNTER;
 let type='lanternmap:meal_crate',block=false,mode='survival';
 const dim={id:'minecraft:overworld',getBlock:q=>({typeId:q.x===pos.x&&q.y===pos.y&&q.z===pos.z?type:block&&q.x===pos.x+1?'minecraft:stone':'minecraft:air'})};
 const p={dimension:dim,location:{x:pos.x+2.5,y:pos.y,z:pos.z+.5},getGameMode:()=>mode};
 assert.equal(tradeAtCounter(p),true);type='lanternmap:empty_crate';assert.equal(tradeAtCounter(p),true);
 type='minecraft:chest';assert.equal(tradeAtCounter(p),false);type='lanternmap:meal_crate';block=true;assert.equal(tradeAtCounter(p),false);block=false;
 p.location.x+=5;assert.equal(tradeAtCounter(p),false);p.location.x-=5;mode='creative';assert.equal(tradeAtCounter(p),false);mode='adventure';assert.equal(tradeAtCounter(p),true);
 dim.id='minecraft:nether';assert.equal(tradeAtCounter(p),false);
});

