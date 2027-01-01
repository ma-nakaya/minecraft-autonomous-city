import test from 'node:test';import assert from 'node:assert/strict';
import {journeyGoal,goalText} from '../behavior_pack/scripts/journey_rules.js';
const base={story:{observed:[],heard:[],reported:false},drainReady:true,drain:{intake:false,outlet:false,cabinet:false},coast:[],ocean:{found:[],ground:false},east:{markers:[]},sluice:{phase:'new'},ground:false};
const choose=x=>journeyGoal({...base,...x});
test('initial identity and single goal then personal evidence advances without extra save flags',()=>{
 let a=choose({});assert.equal(a.id,'label');assert.match(goalText(a),/旅の地図師/);assert.doesNotMatch(goalText(a),/X=17 Z=16/);assert.match(goalText(a,2),/X=17 Z=16/);
 const label={...base.story,observed:['label']};assert.equal(choose({story:label}).id,'witness');
 const heard={...label,heard:['nagi']};assert.equal(choose({story:heard}).id,'underground_intake');
 assert.equal(choose({story:heard,drain:{intake:true,outlet:false,cabinet:false}}).id,'underground_outlet');
 assert.equal(choose({story:heard,drain:{intake:true,outlet:true,cabinet:false}}).id,'underground_cabinet');
 assert.equal(choose({story:heard,drain:{intake:true,outlet:true,cabinet:true}}).id,'east_tower');
 const arrived={...heard,observed:['label','east']};assert.equal(choose({story:arrived}).id,'yuno');
 assert.equal(choose({story:{...arrived,heard:['nagi','yuno']}}).id,'report');
 assert.equal(choose({story:{...arrived,heard:['nagi','yuno'],reported:true}}).id,'shore');
 assert.equal(choose({story:label}).id,'witness'); // another personal record is not advanced
});
test('alternate path skips optional underground, pre-existing report continues and ground overrides sky',()=>{
 const report={observed:['label','east'],heard:['yuno'],reported:true};
 assert.equal(choose({story:{...report,reported:false}}).id,'report');
 assert.equal(choose({story:report,coast:['shore']}).id,'reef');
 assert.equal(choose({story:report,coast:['shore','reef']}).id,'descent');
 assert.equal(choose({ground:true}).id,'earth_signal');
 assert.equal(choose({ground:true,ocean:{found:['signal'],ground:true}}).id,'earth_road');
 assert.equal(choose({ground:true,east:{markers:['crossroad']}}).id,'earth_supply');
 assert.equal(choose({ground:true,east:{markers:['supply']}}).id,'earth_gate');
 assert.equal(choose({ground:true,east:{markers:['gate']}}).id,'earth_archive');
 assert.equal(choose({ground:true,east:{markers:['archive']}}).id,'earth_sluice');
 assert.equal(choose({ground:true,east:{markers:['archive']},sluice:{phase:'done'}}).id,'earth_free');
});
test('unreadable evidence is never inferred completed',()=>{
 assert.equal(choose({story:null}).id,'unknown');
 assert.equal(choose({ground:true,east:null}).id,'unknown');
 assert.equal(choose({ground:null}).id,'unknown');
});
test('optional new underground training is after existing record and before tower; old completion never reset',()=>{
 const story={observed:['label'],heard:['nagi'],reported:false};
 const drain={intake:true,outlet:true,cabinet:true},tutorial={defeated:false,reward:'new'};
 assert.equal(choose({story,drain,tutorialReady:true,tutorial}).id,'tutorial_fight');
 assert.equal(choose({story,drain,tutorialReady:true,tutorial:{defeated:true,reward:'new'}}).id,'tutorial_record');
 assert.equal(choose({story,drain,tutorialReady:true,tutorial:{defeated:true,reward:'done'}}).id,'east_tower');
 assert.equal(choose({story:{...story,observed:['label','east']},drain,tutorialReady:true,tutorial}).id,'yuno');
});
