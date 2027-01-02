import test from 'node:test';import assert from 'node:assert/strict';
import {GUIDE,guideRead,guideVerified,guideDecision} from '../behavior_pack/scripts/sluice_guide_rules.js';
import fs from 'node:fs';
const m=JSON.parse(fs.readFileSync(new URL('./sluice_guide_measured.json',import.meta.url),'utf8'));
test('sign reservation requires the actually surveyed air/support/marker and never replaces unrelated signs',()=>{
 assert.equal(guideDecision(guideRead(undefined),m.before),'reserve');
 assert.equal(guideDecision(guideRead(undefined),m.actual),'conflict');
 assert.equal(guideDecision(guideRead(undefined),{...m.before,support:'minecraft:air'}),'conflict');
 assert.equal(guideDecision(guideRead(undefined),{...m.before,type:null}),'unobserved');
});
test('pending sign resumes only empty/exact unwaxed or verified sign; done requires actual text, rotation and wax',()=>{
 const pending=guideRead(JSON.stringify({v:1,phase:'pending'})),done=guideRead(JSON.stringify({v:1,phase:'done'}));
 assert.equal(guideDecision(pending,m.before),'resume');
 assert.equal(guideDecision(pending,{...m.actual,text:'',waxed:false}),'resume');
 assert.equal(guideDecision(pending,{...m.actual,text:'別の看板'}),'conflict');
 assert.equal(guideVerified(m.actual),true);assert.equal(guideVerified(m.restart),true);
 assert.equal(guideDecision(done,m.restart),'verified');
 assert.equal(guideDecision(done,{...m.actual,waxed:false}),'conflict');
 assert.equal(guideDecision(done,{...m.actual,facing:2}),'conflict');
 assert.equal(guideRead('broken'),null);
});
