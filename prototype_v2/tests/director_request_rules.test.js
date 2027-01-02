import test from 'node:test';
import assert from 'node:assert/strict';
import {directorSnapshot,directorRecord,directorBegin,directorResolve,directorCanUse,directorUsed} from '../behavior_pack/scripts/director_request_rules.js';
const facts={project:'orchard-rest-stand',region:'springwood',localWorker:'haru',tick:123,id:'orchard-demand:123',demand:true,siteClear:true,stockVerified:true,day:true},st={stock:4,harvested:4};
const snapshot=directorSnapshot(facts,st);
test('exact bounded input and persistent request ID',()=>{
 assert.deepEqual(Object.keys(snapshot),['world','director']);assert.equal(snapshot.director.factId,'orchard-demand:123');
 for(const k of ['demand','siteClear','stockVerified','day'])assert.equal(directorSnapshot({...facts,[k]:false},st),null);
 assert.equal(directorSnapshot(facts,{stock:3,harvested:8}),null);
 const a=directorBegin(undefined,snapshot,1000);assert.equal(a.id,'director-orchard-1000-123');assert.deepEqual(directorRecord(JSON.stringify(a)),a);
 assert.equal(directorBegin(a,snapshot,1001),null);assert.equal(directorRecord(JSON.stringify({...a,source:'model'})),null)
});
test('defer remains defer, bad/late result cannot become model authorization',()=>{
 const a=directorBegin(undefined,snapshot,1000),defer=directorResolve(a,{status:'ready',source:'model',decision:{choice:'defer'}},2000);
 assert.equal(defer.phase,'deferred');assert.equal(directorCanUse(defer,snapshot,2000),false);assert.equal(directorBegin(defer,snapshot,2000),null);assert.ok(directorBegin(defer,snapshot,601000));
 assert.equal(directorResolve(a,{status:'ready',source:'model',decision:{choice:'build',command:'bad'}},2000),null);
 const fallback=directorResolve(a,null,28000);assert.equal(fallback.source,'fallback');assert.equal(directorCanUse(fallback,snapshot,28000),true);
 const approve=directorResolve(a,{status:'ready',source:'model',decision:{choice:'build'}},2000);assert.equal(approve.source,'model');assert.equal(directorCanUse(approve,null,2000),false);assert.equal(directorCanUse(approve,{director:{candidate:'orchard-rest-stand'},world:{}},2000),false);assert.equal(directorCanUse(approve,snapshot,22001),false);assert.equal(directorCanUse(directorUsed(approve),snapshot,2000),false)
});
