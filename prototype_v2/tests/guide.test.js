import test from "node:test";
import assert from "node:assert/strict";
import {guideSites,explicitGuideRequest,guideRequestIntent,guideArea,guidePlayerArea,escortDecision,guideControl,WAIT_TICKS} from "../behavior_pack/scripts/guide.js";
import {createState,receiveMessage,beginDecision,loadState,endAction,makeSnapshot,truthfulReply} from "../behavior_pack/scripts/engine.js";
import {PROFILES} from "../behavior_pack/scripts/profiles.js";
import {planWalk,planWalkSteps} from "../behavior_pack/scripts/navigation.js";
import {LAYOUT} from "../behavior_pack/scripts/layout.js";
import {LOCAL_SPOTS,verifiedSites,restrictResidentSites} from "../behavior_pack/scripts/destinations.js";
import {HOME_INTERIOR_PLAN} from "../behavior_pack/scripts/home_interior_plan.js";
import {INTERIOR_PLAN} from "../behavior_pack/scripts/interior_plan.js";
import fs from "node:fs";
const P=PROFILES.find(p=>p.id==="mitsu"),start={x:12.5,y:71,z:-7.5},site=LOCAL_SPOTS.find(x=>x.id==="westCargoWest").pos,player={x:12.5,y:71,z:-6.5},siteId="westCargoWest",who="player:a";
function fixture(){
 const s=createState(P,100);receiveMessage(s,{id:"m1",from:who,text:"保守記録まで案内して"},100);
 const sites={[siteId]:site,eastWarehouseGate:{x:89.5,y:71,z:6.5}};
 const view={tod:6000,time:100,wallTime:1000,location:start,sites,guideSites:guideSites(sites,start),actors:[{id:who,near:true,type:"player"},{id:"player:b",near:true,type:"player"},{id:"oru",near:true,type:"resident"}]};
 const req={id:"r1",revision:s.revision,expires:2000,replyToId:"m1",replyTarget:who,replyIds:["m1"],guideSites:view.guideSites};
 const raw={action:"guide",target:siteId,recipient:who,reason:"案内を依頼された",text:"勝手に到着したと主張"};
 return {s,view,req,raw}
}
test("guide is a direct structured decision; actual site and exact recipient validated, text cannot be executed",()=>{
 const {s,req,view,raw}=fixture(),r=beginDecision(s,req,raw,view,100);
 assert.ok(r.ok);assert.equal(s.action.recipient,who);assert.equal(s.action.text,null);assert.equal(s.action.phase,"travel");assert.deepEqual(s.action.replyIds,["m1"]);
 assert.ok(s.history.every(x=>x.kind!=="action_complete"));
 assert.equal(loadState(JSON.stringify(s),P).action.kind,"guide");
 assert.equal(makeSnapshot(P,s,view).resident.selfModel.identity,P.name);
 endAction(s,true,"現地到着",120,{to:who,site:siteId});assert.equal(s.history.at(-1).kind,"action_complete")
});
test("a third party/unknown site/unsolicited plan/stale site cannot start guiding",()=>{
 for(const patch of [{recipient:"player:b"},{recipient:"oru"},{target:"eastWarehouseGate"},{target:"not_real"}]){const {s,view,req,raw}=fixture();assert.equal(beginDecision(s,req,{...raw,...patch},view,100).ok,false)}
 const {s,view,req,raw}=fixture();
 assert.equal(beginDecision(s,{...req,replyToId:null},raw,view,100).ok,false);
 assert.equal(beginDecision(s,{...req,guideSites:{}},raw,view,100).ok,false);
 assert.equal(beginDecision(s,req,raw,{...view,guideSites:{}},100).ok,false);
 assert.equal(beginDecision(s,req,raw,{...view,actors:[{id:who,near:false}]},100).ok,false)
});
test("escort moves only locally; waits for lagging player, resumes nearby, cancels absent and expired, arrives only together",()=>{
 const args={npc:start,player,destination:site,tick:100,side:"west",visible:true};
 assert.equal(escortDecision(args).kind,"walk");
 const wait=escortDecision({...args,player:{...player,z:player.z+8}});assert.equal(wait.kind,"wait");
 assert.equal(escortDecision({...args,waitSince:wait.since,tick:120}).kind,"walk");
 assert.equal(escortDecision({...args,waitSince:wait.since,tick:100+WAIT_TICKS,player:{...player,z:player.z+8}}).kind,"cancel");
 assert.equal(escortDecision({...args,npc:site,player:{...site,z:site.z+5}}).kind,"wait");
 assert.equal(escortDecision({...args,npc:site,player:{...site,z:site.z+2}}).kind,"arrived");
 assert.equal(escortDecision({...args,player:null}).kind,"cancel");
 assert.equal(escortDecision({...args,player:{x:70,y:71,z:5}}).kind,"cancel");
 assert.equal(escortDecision({...args,player:{...player,y:72.5}}).kind,"walk");
 assert.equal(guidePlayerArea("west",{...site,y:69}),false);assert.equal(guideArea("west",{x:0,y:71,z:28}),false);
 assert.equal(guideControl("案内を中止。"),"cancel");assert.equal(guideControl("待って"),null);assert.equal(guideControl("待って",{allowShort:true}),"pause")
});
const folder=new URL("../behavior_pack/functions/",import.meta.url);
function lines(name){return fs.readFileSync(new URL(name+".mcfunction",folder),"utf8").split(/\r?\n/).flatMap(l=>l.startsWith("function ")?lines(l.slice(9)):[l])}
function city(){
 const m=new Map(),key=(x,y,z)=>x+","+y+","+z;
 for(const row of lines("setup_complete")){const a=row.split(" "),t=a[0];if(!["fill","setblock"].includes(t))continue;const n=t==="fill"?6:3,v=a.slice(1,1+n).map(Number),hi=n===6?v.slice(3):v;
  for(let x=Math.max(-25,Math.min(v[0],hi[0]));x<=Math.min(101,Math.max(v[0],hi[0]));x++)for(let y=Math.max(68,Math.min(v[1],hi[1]));y<=Math.min(75,Math.max(v[1],hi[1]));y++)for(let z=Math.max(-30,Math.min(v[2],hi[2]));z<=Math.min(30,Math.max(v[2],hi[2]));z++)m.set(key(x,y,z),a[n+1])
 }
 for(const e of [...HOME_INTERIOR_PLAN.edits,...INTERIOR_PLAN.edits])m.set(key(e.p.x,e.p.y,e.p.z),e.new);
 return {getBlock:p=>{const t=m.get(key(p.x,p.y,p.z));return t?{typeId:t}:undefined}}
}
test("real furnished city route from Mitsu's home to cargo records, sliced with actual terrain and allowed region",()=>{
 const d=city(),from=LAYOUT.residents.find(r=>r.id==="mitsu").home;
 const gen=planWalkSteps(d,from,site,{maxNodes:1200,allow:p=>guideArea("west",p),nodesPerSlice:16});
 let r=gen.next(),n=0;while(!r.done){n++;r=gen.next()}
 assert.ok(r.value?.length,"Mitsu house -> cargo records");assert.ok(n>1);assert.ok(r.value.every(p=>guideArea("west",p)));assert.ok(Math.hypot(r.value.at(-1).x-site.x,r.value.at(-1).z-site.z)<.5)
});
test("real furnished city navigation preserves both residents' local routes and rejects unloaded terrain",()=>{
 const d=city();for(const id of ["nagi","oru"]){const r=LAYOUT.residents.find(a=>a.id===id);assert.ok(planWalk(d,r.home,r.work,{maxNodes:1200}),id+" home to work")}
 const unavailable={getBlock:p=>p.x>15?undefined:d.getBlock(p)};
 assert.equal(planWalk(unavailable,start,{x:24.5,y:71,z:-18.5},{maxNodes:1200}),null)
});


test("ordinary reply never promises escort without a guide action; an offer is allowed",()=>{
 const {s,req,view}=fixture();
 const raw={action:"reply",target:who,reason:"会話のみ",text:"保守区画の記録が残っている場所にまず案内するね。"};
 assert.ok(beginDecision(s,req,raw,view,100).ok);
 assert.match(s.action.text,/どの場所/);assert.doesNotMatch(s.action.text,/案内するね/);
 assert.equal(truthfulReply("必要なら案内しようか？"),"必要なら案内しようか？")
});

test("same-world multiplayer loaded distant regions cannot make a local resident take an impossible remote job",()=>{
 const d=city(),r=LAYOUT.residents.find(a=>a.id==="nagi");
 const all=verifiedSites(d,{home:r.home,work:r.work,...LAYOUT.sites},r.home,{dynamic:false});
 assert.ok(all.sites.oldSettlement,"loaded opposite town was exposed before restriction");
 restrictResidentSites(all,r.home,{failed:id=>id==="westCargoWest"});
 assert.ok(!all.sites.oldSettlement);assert.ok(!all.sites.westCargoWest);assert.ok(all.sites.home&&all.sites.work);
});

test("specific natural-language request binds only a known place; ambiguous or unrelated phrases don't start guidance",()=>{
 const sites={westCargoWest:{label:"旧荷車路の保守記録"},westCargoSouth:{label:"旧荷車路南側"},workshopYard:{label:"工房の作業場"}};
 assert.deepEqual(explicitGuideRequest("保守区画の記録が残っている場所まで案内してくれる？",sites,who),{site:"westCargoWest",recipient:who,label:"旧荷車路の保守記録"});
 assert.equal(explicitGuideRequest("旧荷車路南側に案内して",sites,who).site,"westCargoSouth");
 assert.equal(explicitGuideRequest("地図の外まで案内して",sites,who),null);
 assert.equal(explicitGuideRequest("保守記録はどこ？",sites,who),null);
 assert.equal(explicitGuideRequest("保守記録まで案内しないで",sites,who),null);
 assert.equal(explicitGuideRequest("案内して",sites,who),null);
 assert.equal(explicitGuideRequest("お願い",sites,who,"保守記録まで案内しようか？").site,"westCargoWest");
 assert.equal(explicitGuideRequest("お願い",sites,who,"保守記録を調べたい。"),null);
 assert.equal(explicitGuideRequest("保守記録に案内して",sites,"oru"),null);
});

import {beginCrossing,crossingStep,advanceCrossing,RIDGE_WEST} from "../behavior_pack/scripts/crossing.js";
import {predatorDangerAt} from "../behavior_pack/scripts/ecology.js";
import {routeCrossesDanger} from "../behavior_pack/scripts/destinations.js";
test("Oru returns from east shore by verified safe ridge segments, avoiding southern predator habitat",()=>{
 const d=city(),home=LAYOUT.residents.find(r=>r.id==="oru").home,from={x:88.9,y:71,z:6.5};
 let c=beginCrossing(from,home),last=from,n=0;
 assert.ok(c);
 for(;c;c=advanceCrossing(c)){
  const dest=crossingStep(c);assert.ok(dest);const route=planWalk(d,last,dest,{maxNodes:1200,allow:p=>!predatorDangerAt(p)});
  assert.ok(route?.length,"safe segment "+JSON.stringify({last,dest}));
  assert.equal(routeCrossesDanger(last,route,predatorDangerAt),false);last=dest;n++;
 }
 assert.equal(n,RIDGE_WEST.length);
 const homeRoute=planWalk(d,last,home,{maxNodes:1200,allow:p=>!predatorDangerAt(p)});
 assert.ok(homeRoute?.length);assert.equal(routeCrossesDanger(last,homeRoute,predatorDangerAt),false);
 assert.equal(beginCrossing(home,home),null);
 const resumed=beginCrossing({x:46.5,y:71,z:27.5},home);assert.equal(crossingStep(resumed).x,42.5);
});

 test("generic guide request opens a destination choice; unrelated or negative messages do not",()=>{assert.equal(guideRequestIntent("案内お願い"),true);assert.equal(guideRequestIntent("案内して"),true);assert.equal(guideRequestIntent("案内しないで"),false);assert.equal(guideRequestIntent("倉庫はどこ？"),false)});
