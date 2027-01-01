import test from 'node:test';import assert from 'node:assert/strict';
import {keeperRead,powerRead,reserveLight,confirmLight,keeperTask} from '../behavior_pack/scripts/ridge_keeper_rules.js';
test('native power and exact pending generation required for work receipt',()=>{const s=keeperRead(undefined),p=reserveLight(s,2,true);assert.equal(confirmLight(p,1,powerRead(true,15,'minecraft:lit_redstone_lamp')),null);assert.equal(confirmLight(p,2,powerRead(true,0,'minecraft:redstone_lamp')),null);const n=confirmLight(p,2,powerRead(true,15,'minecraft:lit_redstone_lamp'));assert.equal(n.seq,1);assert.equal(n.light,true);assert.equal(n.pending,null);assert.equal(keeperRead('invalid'),null)});
test('physical task selection gives pending light precedence; no note without actual prior observation',()=>{const s=keeperRead(undefined),off=powerRead(false,0,'minecraft:redstone_lamp');assert.equal(keeperTask(s,true,off,0),'lamp');assert.equal(keeperTask(s,false,off,0),'lookout');assert.equal(keeperTask({...s,seen:{tag:'eastwaylife:ridge_a:1'}},false,off,0),'note');assert.equal(keeperTask(s,true,powerRead(true,15,'minecraft:lit_redstone_lamp'),0),'rest')});

import {roadNoticeRead,roadNoticeNext} from '../behavior_pack/scripts/ridge_keeper_rules.js';
test('ruu notice is reserved, real air only, verified physical placement, explicit generation handoff',()=>{
 const a=roadNoticeNext(null,1,'request','minecraft:air');assert.equal(a.phase,'pending');assert.equal(roadNoticeNext(null,1,'request','minecraft:stone'),null);
 assert.equal(roadNoticeNext(a,1,'confirm','lanternmap:survey_tag'),null);assert.equal(roadNoticeNext(a,1,'place','minecraft:stone'),null);
 const b=roadNoticeNext(a,1,'place','minecraft:air');assert.equal(b.phase,'placing');assert.equal(roadNoticeNext(b,2,'confirm','lanternmap:survey_tag'),null);assert.equal(roadNoticeNext(b,1,'confirm','lanternmap:survey_tag').phase,'complete');assert.equal(roadNoticeNext(b,2,'recover','minecraft:air').gen,2);assert.equal(roadNoticeNext(b,2,'recover','minecraft:stone'),null);assert.equal(roadNoticeRead('bad'),undefined);
});
