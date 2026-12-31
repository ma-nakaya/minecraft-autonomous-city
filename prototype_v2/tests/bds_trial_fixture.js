// TEST-only QA. Appended to the isolated server copy, never shipped.
import * as gt from "@minecraft/server-gametest";
import {MARKS as TRIAL_MARKS,GUARDIAN,personal,readTrial,loadedGuardian,activeCompanion} from "./trial_rules.js";
import {loadedWild} from "./ecology.js";
import {readSummonLedger} from "./summon_ledger.js";
let qT1,qT2;
function qTrialPlayer(s){return s==="2"?qT2:qT1}
function qTrialState(){
 const l=readTrial(world),g=loadedGuardian(dim(),l),player=p=>({pos:p?.location,hp:p?.getComponent("minecraft:health")?.currentValue,personal:personal(p),summons:readSummonLedger(world,p),companion:activeCompanion(world,p,14)?.entity.location});
 log("QA_TRIAL_STATE "+JSON.stringify({fixtures:trialStatus(),ledger:l,guardian:g&&{pos:g.location,hp:g.getComponent("minecraft:health")?.currentValue},a:player(qT1),b:player(qT2)}));
}
function qTrialTouch(p,id){
 const m=TRIAL_MARKS.find(x=>x.id===id);
 const spots=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,z])=>({x:m.x+x+.5,y:m.y,z:m.z+z+.5}));let c=spots.find(q=>clearAt(dim(),q));if(!c)throw Error("no approach "+id);
 p.teleport(c);p.lookAtBlock(m);let a=p.interact();log("QA_TRIAL_TAP "+id+" "+a);if(!a)log("QA_TRIAL_HIT "+p.breakBlock(m));
}
function qCapture(p){
 const wild=loadedWild(dim()).filter(t=>t.slot.zone==="starter"&&t.slot.species==="mete").sort((a,b)=>a.slot.id.localeCompare(b.slot.id));if(!wild.length)throw Error("starter creatures missing");
 const t=wild.find(v=>v.e&&[[-1,0],[1,0],[0,-1],[0,1]].some(([x,z])=>clearAt(dim(),{x:v.e.location.x+x,y:v.e.location.y,z:v.e.location.z+z})));
 if(!t)throw Error("no capture approach");
 const q=[[-1,0],[1,0],[0,-1],[0,1]].map(([x,z])=>({x:t.e.location.x+x,y:t.e.location.y,z:t.e.location.z+z})).find(q=>clearAt(dim(),q));
 p.teleport(q);p.getComponent("minecraft:inventory").container.setItem(p.selectedSlotIndex,new ItemStack(NS+"binding_whistle",1));
 handleSummonChat(world,p,"召喚獣:捕獲");
}
function qSummon(p,id){
 const m=TRIAL_MARKS.find(x=>x.id===id);const pos=id==="gate"&&p===qT2?{x:18.5,y:71,z:19.5}:{x:m.x+1.5,y:m.y,z:m.z+.5};p.teleport(pos);
 const s=readSummonLedger(world,p);if(!s.ok||!s.creatures.length)throw Error("no companion");
 if(s.active)handleSummonChat(world,p,"召喚獣:戻す");
 handleSummonChat(world,p,"召喚獣:召喚 "+s.creatures[0].id);
}
function qStrike(p){
 const g=loadedGuardian(dim(),readTrial(world));if(!g)return;
 const pos=g.location,spots=(p===qT1?[[-1.8,0],[0,-1.8],[1.8,0],[0,1.8]]:[[1.8,0],[0,-1.8],[-1.8,0],[0,1.8]]).map(([x,z])=>({x:pos.x+x,y:71,z:pos.z+z}));const q=spots.find(x=>x.x>=7&&x.x<=22&&x.z>=19.1&&x.z<=23.7&&clearAt(dim(),x));if(!q)throw Error("no melee spot");
 p.teleport(q);p.lookAtEntity(g);let a=p.interact();log("QA_TRIAL_ATTACK_TAP "+a);if(!a){try{log("QA_TRIAL_ATTACK_NATIVE "+p.attackEntity(g))}catch(e){log("QA_TRIAL_ATTACK_ERR "+String(e))}}
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev))return;system.run(()=>{try{
 const [id,n]=ev.message.split(" ");
 if(ev.id===NS+"qa_trial_start"){qT1=gt.spawnSimulatedPlayer({x:5.5,y:71,z:19.5,dimension:dim()},"V014WEST","Survival");qT2=gt.spawnSimulatedPlayer({x:24.5,y:71,z:20.5,dimension:dim()},"V014EAST","Survival")}
 if(ev.id===NS+"qa_trial_state")qTrialState();
 if(ev.id===NS+"qa_trial_touch")qTrialTouch(qTrialPlayer(n),id);
 if(ev.id===NS+"qa_trial_capture")qCapture(qTrialPlayer(id));
 if(ev.id===NS+"qa_trial_summon")qSummon(qTrialPlayer(n),id);
 if(ev.id===NS+"qa_trial_attack")qStrike(qTrialPlayer(id));
 if(ev.id===NS+"qa_trial_menu_attack"){const p=qTrialPlayer(id);qStrike(p);system.runTimeout(()=>{const l=readTrial(world),g=loadedGuardian(dim(),l);if(g){const hp=g.getComponent("minecraft:health")?.currentValue;const ok=trialAttack(p,g);log("QA_TRIAL_MENU_ATTACK "+JSON.stringify({ok,who:id,pos:p.location,g:g.location,hp,comp:activeCompanion(world,p,12,false)?.entity.location}));}},1)}
 if(ev.id===NS+"qa_trial_leave"){qT1?.disconnect();qT2?.disconnect();qT1=null;qT2=null}
}catch(e){log("QA_TRIAL_ERROR "+e)}})});
