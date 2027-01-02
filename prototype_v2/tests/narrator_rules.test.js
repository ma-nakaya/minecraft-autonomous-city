import test from 'node:test';
import assert from 'node:assert/strict';
import {eligibleBeat,narratorSnapshot,narratorRead,narratorBegin,narratorResolve,narratorCanOffer,narratorOffered,narratorExpire} from '../behavior_pack/scripts/narrator_rules.js';
const f={available:true,pumpReceipt:true,pumpFlow:true,inspected:true,day:true,inSight:true,inside:true,spring:'none',tick:12};
test('only real eligible story branches and whitelisted snapshot without identity',()=>{
 assert.equal(eligibleBeat(f),'offer-note');assert.equal(eligibleBeat({...f,spring:'requested'}),null);
 for(const k of ['available','pumpReceipt','pumpFlow','inspected','day','inSight','inside'])assert.equal(eligibleBeat({...f,[k]:false}),null);
 assert.equal(eligibleBeat({...f,spring:'read',noteVerified:true,dispatchAvailable:true,dispatchCleared:false,dispatch:'unknown'}),'warn-dispatch');
 assert.equal(eligibleBeat({...f,spring:'read',noteVerified:true,dispatchAvailable:true,dispatchCleared:true,dispatch:'unknown'}),'cache-ready');
 assert.equal(eligibleBeat({...f,spring:'read',noteVerified:true,dispatchAvailable:true,dispatchCleared:true,dispatch:'read'}),null);
 assert.equal(narratorSnapshot({...f,who:'private'}).director.candidate,'offer-note');assert.equal(JSON.stringify(narratorSnapshot({...f,who:'private'})).includes('private'),false);
});
test('one persistent attempt, recipient and local actor identity rechecked; no repeat or spoiler',()=>{
 const a=narratorBegin(narratorRead(undefined),'a',1,f,1000);assert.ok(a);assert.deepEqual(narratorRead(JSON.stringify(a)),a);
 assert.equal(narratorBegin(a,'b',1,f,1001),null);
 assert.equal(narratorResolve(a,{status:'ready',source:'model',decision:{choice:'warn-dispatch'}},2000),null);
 const b=narratorResolve(a,{status:'ready',source:'model',decision:{choice:'offer-note'}},2000);
 assert.equal(narratorCanOffer(b,'b',1,f,2100),false);assert.equal(narratorCanOffer(b,'a',2,f,2100),false);assert.equal(narratorCanOffer(b,'a',1,{...f,spring:'requested'},2100),false);
 const c=narratorOffered(b,'a',1,f,2100);assert.equal(c.last.source,'model');assert.equal(narratorBegin(c,'a',1,f,121000),null);assert.ok(narratorBegin(c,'b',1,f,121000));
 const deferred=narratorResolve(a,{status:'ready',source:'fixture',decision:{choice:'defer'}},2000);assert.equal(deferred.active,null);assert.equal(deferred.last.outcome,'deferred');assert.equal(narratorBegin(deferred,'a',1,f,2100),null);
 const fallback=narratorResolve(a,null,28000);assert.equal(fallback.active.source,'fallback');assert.equal(narratorCanOffer(fallback,'a',1,{...f,inSight:false},28000),false);assert.equal(narratorExpire(fallback,57001).last.outcome,'expired');
});

test('late model output cannot revive an expired authorization; private data and malformed facts never pass',()=>{
 const a=narratorBegin(narratorRead(undefined),'a',3,f,1000);
 for(const choice of ['defer','offer-note']){const b=narratorResolve(a,{status:'ready',source:'model',decision:{choice}},27001);assert.equal(b.active.source,'fallback');assert.equal(b.active.validUntil,57000)}
 assert.equal(narratorSnapshot({...f,tick:-1}),null);
 assert.equal(narratorCanOffer(narratorResolve(a,{status:'ready',source:'model',decision:{choice:'offer-note'}},2000),'a',3,{...f,pumpFlow:false},2100),false);
 assert.equal(narratorRead(JSON.stringify({...a,entries:[...a.entries,a.entries[0]]})),null);
});
