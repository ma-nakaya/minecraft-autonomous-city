import test from "node:test";
import assert from "node:assert/strict";
import {createState,loadState,makeSnapshot} from "../behavior_pack/scripts/engine.js";
import {rememberGuide,recallGuideSites,recallGuideRelationship} from "../behavior_pack/scripts/experience.js";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
const P=PROFILES[0],a={kind:"guide",target:"westCargoWest",recipient:"player:a",id:"a1"};
test("older resident saves gain bounded memory; actual event is recorded only once and restored",()=>{
 const s=createState(P,1);delete s.experience;const old=loadState(s,P);
 assert.equal(rememberGuide(old,a,true,"arrived",2),true);
 assert.equal(rememberGuide(old,a,true,"arrived",2),false);
 const copy=loadState(JSON.stringify(old),P);
 assert.equal(recallGuideSites(copy)[0].arrived,1);
 assert.equal(recallGuideRelationship(copy,"player:a").lastOutcome,"arrived");
 assert.equal(recallGuideRelationship(copy,"player:b"),null);
 assert.equal(makeSnapshot(P,copy,{tod:1,actors:[],sites:{}}).resident.selfModel.relationship,undefined);
 assert.ok(!JSON.stringify(recallGuideSites(copy)).includes("player:"));
});
test("failures and interruptions never count as successful, per-person memory does not mix",()=>{
 const s=createState(P,1);
 rememberGuide(s,a,false,"安全な経路が見つからない",2);rememberGuide(s,{...a,id:"b1",recipient:"player:b"},false,"同行者が中止",3);
 assert.deepEqual(recallGuideSites(s)[0],{site:a.target,arrived:0,unreachable:1,interrupted:1,lastOutcome:"interrupted",lastTick:3});
 assert.equal(recallGuideRelationship(s,"player:a").unreachable,1);
 assert.equal(recallGuideRelationship(s,"player:b").interrupted,1);
 for(let i=0;i<30;i++)rememberGuide(s,{...a,id:"c"+i,recipient:"player:"+i,target:"site"+i},true,"arrived",i+4);
 assert.ok(s.experience.sites.length<=16&&s.experience.relations.length<=12);assert.ok(recallGuideSites(s).length<=6)
});

