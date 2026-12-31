import test from "node:test";import assert from "node:assert/strict";
import {createState,beginDecision,setPhase,finishRestock,validateDecision,loadState} from "../behavior_pack/scripts/engine.js";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
test("material collection uses actual designated site, verified arrival and cooldown",()=>{
 const s=createState(PROFILES[0],0);s.stock.supply=0;
 const v={tod:3000,time:100,wallTime:100,sites:{westOrchard:{},workshopYard:{}},restockSite:"westOrchard",actors:[]};
 assert.equal(validateDecision({action:"restock",target:"workshopYard",reason:"test"},v,s).ok,false);
 assert.equal(beginDecision(s,{id:"r",revision:s.revision,expires:200},{action:"restock",target:"westOrchard",reason:"test"},v,100).ok,true);
 assert.equal(finishRestock(s,100,true),false);
 setPhase(s,"acting",100);assert.equal(finishRestock(s,110,false),false);
 assert.equal(finishRestock(s,120,true),true);assert.equal(s.stock.supply,3);
 assert.equal(finishRestock(s,121,true),false);
 const saved=loadState(JSON.stringify(s),PROFILES[0],200);saved.stock.supply=0;
 assert.equal(validateDecision({action:"restock",target:"westOrchard",reason:"test"},{...v,time:200},saved).ok,false);
 assert.equal(validateDecision({action:"restock",target:"westOrchard",reason:"test"},{...v,time:1920},saved).ok,true)
});
