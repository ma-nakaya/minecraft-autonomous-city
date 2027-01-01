// isolated BDS only. In-memory AI response double exercises real queue/decision/escort, no HTTP.
import * as gt from "@minecraft/server-gametest";
let q26a,q26b;const q26answers=new Map();
brain.submit=async(id,snap)=>{
 const g=snap.world.guideRequest;if(g?.mode==="expedition"){const accepted=snap.world.replyTarget==="player:V026A";q26answers.set(id,{status:"ready",decision:accepted?{action:"guide",recipient:g.recipient,target:g.site,reason:"QA approved invitation",text:""}:{action:"reply",target:g.recipient,reason:"QA refusal",text:"今日は休みたいんだ。"}});log("QA26_REQUEST "+JSON.stringify({site:g.site,mode:g.mode,recipient:g.recipient,accepted}))}
 else q26answers.set(id,{status:"working"});return {status:"accepted"};
};
brain.poll=async(id)=>q26answers.get(id)??{status:"working"};
function q26state(){
 const actors=actorMap(),npc=id=>{const s=state(id),e=actors.get(id),g=guides.get(id);return {pos:e?.location,action:s?.action??null,waiting:g?.waitSince??null,route:g?.route?.length??null,history:s?.history.filter(h=>h.kind.startsWith("expedition")||h.expedition).slice(-8),relations:s?.experience?.relations}};
 log("QA26_STATE "+JSON.stringify({a:q26a?.location,b:q26b?.location,nagi:npc("nagi"),mitsu:npc("mitsu"),guides:[...guides.keys()],requests:q26answers.size,battle:battleDisplayStatus(),scenic:scenicStatus()}))
}
function q26prepare(id,pos){
 const e=actorMap().get(id),s=state(id);if(!e||!s)throw Error("missing resident");
 if(s.action){endAction(s,false,"QA fixture reset",time());trips.delete(id);routeJobs.delete(id)}
 clearLease(sessions.release(id),"qa");pending.delete(id);s.inbox=[];s.needs.hunger=.2;s.needs.fatigue=.2;property(e,NS+"lying",false);e.teleport(pos);stopMotion(e);store(s)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+"qa_expedition"||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg]=ev.message.split(" ");
 if(op==="start"||op==="restart"){
  q26a=gt.spawnSimulatedPlayer({x:0.5,y:71,z:10.5,dimension:dim()},"V026A","Survival");q26b=gt.spawnSimulatedPlayer({x:3.5,y:71,z:10.5,dimension:dim()},"V026B","Survival");
  world.setTimeOfDay(3000);for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}
  if(op==="start"){q26prepare("nagi",{x:0.5,y:71,z:8.5});q26prepare("mitsu",{x:3.5,y:71,z:8.5})}
 }
 if(op==="invite")acceptPlayerSpeech(q26a,arg||"nagi","一緒に探索しよう。近くの安全な場所へ、私が先に歩くよ。")
 if(op==="inviteb")acceptPlayerSpeech(q26b,arg||"nagi","一緒に探索しよう。近くの安全な場所へ、私が先に歩くよ。")
 if(op==="walk"){q26a.navigateToLocation({x:0.5,y:71,z:14.5},.55)}
 if(op==="destination"){const s=state("nagi"),g=guides.get("nagi"),p=guideDestination(dim(),LAYOUT.sites,s.action.target,g.side,dangerAt);q26a.navigateToLocation(p,.55)}
 if(op==="stop")q26a.stopMoving();
 if(op==="separate"){q26a.stopMoving();const e=actorMap().get("nagi"),p={x:e.location.x,y:71,z:e.location.z+10};q26a.teleport(p)}
 if(op==="rejoin"){const e=actorMap().get("nagi");q26a.teleport({x:e.location.x+1.5,y:71,z:e.location.z+1.5})}
 if(op==="state")q26state();
 if(op==="cancel")controlGuide(q26a,"cancel");
 if(op==="again"){q26a.teleport({x:0.5,y:71,z:10.5});q26prepare("nagi",{x:0.5,y:71,z:8.5});acceptPlayerSpeech(q26a,"nagi","一緒に探索しよう。近くの安全な場所へ、私が先に歩くよ。")}
 if(op==="leave"){q26a?.disconnect();q26b?.disconnect();q26a=null;q26b=null}
}catch(e){log("QA26_ERROR "+e+" "+e.stack)}})});
system.runInterval(()=>{if(q26a)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);
