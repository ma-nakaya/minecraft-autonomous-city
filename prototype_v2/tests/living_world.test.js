import test from "node:test";
import assert from "node:assert/strict";
import {createState,loadState,endAction,makeSnapshot} from "../behavior_pack/scripts/engine.js";
import {rememberOutcome,siteLearningPenalty,validateCognition} from "../behavior_pack/scripts/cognition.js";
import {DUTIES,startResidentCycle,completeResidentCycle,machineOutcome} from "../behavior_pack/scripts/civic_rules.js";
import {initialMachine,finishMachine,validMachine} from "../behavior_pack/scripts/machine_rules.js";
import {freshLife,evolveLife,lifeFor,validateLife,verifiedMeal,preyBehavior} from "../behavior_pack/scripts/wildlife_mind.js";
const p={id:"mitsu",name:"test",stock:{supply:3},goal:"work",job:"worker"};
test("existing resident state migrates, verified work outcomes survive JSON reload without private dialogue",()=>{
 const s=createState(p);delete s.cognition;const t=loadState(JSON.stringify(s),p);
 t.action={kind:"inspect",target:"civicDrain",id:"test-1",phase:"acting"};endAction(t,true,"observed real site",20);
 t.action={kind:"move",target:"civicCargo",id:"test-2",phase:"travel"};endAction(t,false,"blocked or unloaded",30);
 t.action={kind:"reply",target:"player:private",id:"test-3",phase:"travel"};endAction(t,false,"会話のため中断",40);
 const actual=loadState(JSON.stringify(t),p);
 assert.equal(actual.cognition.places.find(x=>x.key==="civicDrain").success,1);
 assert.equal(actual.cognition.places.find(x=>x.key==="civicCargo").blocked,1);
 assert.equal(actual.cognition.skills.find(x=>x.key==="reply").interrupted,1);
 assert.equal(siteLearningPenalty(actual.cognition,"civicCargo",50),5);
 assert.equal(siteLearningPenalty(actual.cognition,"civicCargo",4000),0);
 assert.ok(!JSON.stringify(actual.cognition).includes("private"));
 assert.equal(rememberOutcome(actual,{id:"test-2",kind:"move",target:"civicCargo"},true,"duplicate",50),false);
});
test("corrupt cognition fails closed and recent memory remains bounded",()=>{
 const s=createState(p);for(let i=0;i<50;i++)rememberOutcome(s,{kind:"move",target:"p"+i,id:"a"+i},true,"ok",i);
 assert.equal(s.cognition.places.length,16);assert.equal(s.cognition.recent.length,24);
 assert.throws(()=>validateCognition({...s.cognition,places:[{key:"p",success:-1}]}));
});
test("machine work is exclusive, attributed, completed only after actual transition, and cooldown survives reload",()=>{
 const s=initialMachine();assert.equal(startResidentCycle(s,DUTIES.civicCargo,"oru","a",100),null);
 const run=startResidentCycle(s,DUTIES.civicCargo,"mitsu","a",100);assert.ok(validMachine(run));
 assert.equal(machineOutcome(run,"mitsu","a").status,"running");assert.equal(machineOutcome(run,"yuno","a").status,"unclaimed");
 assert.equal(startResidentCycle(run,DUTIES.civicCargo,"mitsu","b",120),null);
 const complete=completeResidentCycle(run,finishMachine(run));assert.ok(validMachine(complete));
 assert.deepEqual(machineOutcome(complete,"mitsu","a"),{status:"complete",cycle:1});
 assert.equal(startResidentCycle(JSON.parse(JSON.stringify(complete)),DUTIES.civicCargo,"mitsu","b",150),null);
 assert.ok(startResidentCycle(complete,DUTIES.civicCargo,"mitsu","b",8000));
 assert.equal(startResidentCycle(complete,DUTIES.civicCargo,"mitsu","a",8000),null);
});
test("player operation cannot mint a resident completion",()=>{
 const s={...initialMachine(),to:1,operator:null};const c=completeResidentCycle(s,finishMachine(s));
 assert.equal(machineOutcome(c,"mitsu","never").status,"unclaimed");assert.equal(c.lastResident,undefined);
});
test("wildlife needs individual, elapsed time capped, meals only verified and generation reset",()=>{
 const a=freshLife("mete",1,0),b=freshLife("mete",1,0);
 assert.equal(evolveLife(a,"mete",4999,{kind:"graze",grazed:true}),false);
 assert.equal(evolveLife(a,"mete",999999,{kind:"graze",grazed:true}),true);
 assert.equal(a.hunger,27);assert.equal(b.hunger,35);assert.equal(a.meals,1);
 evolveLife(a,"mete",1005000,{kind:"flee",threat:true,grazed:true});assert.equal(a.meals,1);
 assert.equal(preyBehavior(a,true,false),"flee");
 const hunter=freshLife("rekkyu",1,0);verifiedMeal(hunter);assert.equal(hunter.hunger,25);assert.equal(hunter.meals,1);
 const record={gen:2,life:a};assert.equal(lifeFor(record,"mete",123).gen,2);
 assert.ok(validateLife(record.life,2));assert.equal(record.life.meals,0);
});

import {stepCorridor} from "../behavior_pack/scripts/navigation.js";
import {advanceActionClock,setPhase} from "../behavior_pack/scripts/engine.js";
test("step corridor permits real one-block descent but rejects unknown ground and head obstruction",()=>{
 const map={getBlock(p){return {typeId:p.y<=(p.x<=-5?69:70)?"lanternmap:stone":"minecraft:air"}}};
 const a={x:-3.4,y:71,z:22.5},b={x:-4.5,y:70,z:22.5};
 assert.equal(stepCorridor(map,a,b),true);
 assert.equal(stepCorridor({getBlock(p){if(p.x<=-5&&p.y===72)return {typeId:"lanternmap:stone"};return map.getBlock(p)}},a,b),false);
 assert.equal(stepCorridor({getBlock(p){if(p.x<=-5&&p.y===69)return undefined;return map.getBlock(p)}},a,b),false);
 assert.equal(stepCorridor(map,a,{...b,y:68}),false);
});
test("ordinary action clock is persisted and phase resets only on scheduled action",()=>{
 const s=createState(p);s.action={kind:"work",id:"a",phase:"travel",startedAt:1,phaseAt:1};
 for(let i=0;i<3;i++)advanceActionClock(s.action);
 assert.equal(s.action.activeTicks,12);assert.equal(s.action.phaseTicks,12);
 setPhase(s,"acting",100000);assert.equal(s.action.activeTicks,12);assert.equal(s.action.phaseTicks,0);
 const loaded=loadState(JSON.stringify(s),p,200000);assert.equal(loaded.action.activeTicks,12);
 advanceActionClock(loaded.action);assert.equal(loaded.action.activeTicks,16);
});
