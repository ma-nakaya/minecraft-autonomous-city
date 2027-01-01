import {groundMode as q24gm} from "./ocean.js";
// isolated BDS, never shipped. Test-only encounter setup; combat and presentation run unchanged.
import * as gt from "@minecraft/server-gametest";
import {battleDisplayFor} from "./battle_display.js";
import {register as q24register,readTrial as q24read,saveTrial as q24save,GUARDIAN as q24guardian,guardianTag as q24tag,loadedGuardian as q24loaded} from "./trial_rules.js";
let q24a,q24b;
function q24ground(p){const who=p.name.normalize("NFC").toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty("lanternmap:ocean.survey.v1."+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function q24state(){
 const g=q24loaded(dim(),q24read(world)),p=t=>({pos:t.location,hp:t.getComponent("minecraft:health").currentValue,display:battleDisplayFor(t),ground:q24gm(t),floor:typeAt(dim(),{x:t.location.x,y:-61,z:t.location.z})});
 log("QA24_STATE "+JSON.stringify({a:p(q24a),b:p(q24b),guardian:g?{hp:g.getComponent("minecraft:health").currentValue,pos:g.location}:null,abyss:abyssStatus(),outer:outerStatus(),tutorial:tutorialLiveStatus(),display:battleDisplayStatus()}))
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+"qa_battle_display"||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,arg]=ev.message.split(" "),p=arg==="b"?q24b:q24a;
 if(op==="start"){
  q24a=gt.spawnSimulatedPlayer({x:11.5,y:71,z:21.5,dimension:dim()},"V024A","Survival");q24b=gt.spawnSimulatedPlayer({x:8.5,y:71,z:20.5,dimension:dim()},"V024B","Survival");
  world.setTimeOfDay(3000);
  for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000);const s=state(p.id);if(s?.action){endAction(s,false,"QA",time());trips.delete(p.id);routeJobs.delete(p.id);store(s)}}
 }
 if(op==="trial"){
  const current=q24read(world),next=q24register(current,q24a.name.normalize("NFC").toLowerCase(),"s1",Date.now());if(!next||!q24save(world,next))throw Error("reserve");
  const g=dim().spawnEntity(q24guardian,{x:18.5,y:71,z:21.5});g.addTag(q24tag(next.gen));g.nameTag="QA Guardian";
  if(!q24save(world,{...next,encounter:{...next.encounter,phase:"active"}}))throw Error("active");
 }
 if(op==="damage"){const g=q24loaded(dim(),q24read(world));g.getComponent("minecraft:health").setCurrentValue(18)}
 if(op==="retreat")p.teleport({x:1.5,y:71,z:13.5});
 if(op==="reenter"){p.getComponent("minecraft:health").setCurrentValue(20);p.teleport({x:11.5,y:71,z:21.5})}
 if(op==="tutorial")p.teleport({x:-20.5,y:67,z:15.5});
 if(op==="sea"){q24ground(p);p.getComponent("minecraft:health").setCurrentValue(20);p.teleport({x:13.5,y:-35,z:-169.5});p.addEffect("water_breathing",1000,{showParticles:false})}
 if(op==="shore"){q24ground(p);p.teleport({x:8.5,y:-22,z:-148.5})}
 if(op==="outer"){q24ground(p);p.getComponent("minecraft:health").setCurrentValue(20);p.teleport({x:-90.5,y:-60,z:-179.5})}
 if(op==="outerretreat")p.teleport({x:-65.5,y:-57,z:-179.5});
 if(op==="state")q24state();
 if(op==="leave"){q24a?.disconnect();q24b?.disconnect();q24a=null;q24b=null}
}catch(e){log("QA24_ERROR "+e+" "+e.stack)}})});
system.runInterval(()=>{if(q24a)for(const p of PROFILES){due.set(p.id,system.currentTick+24000);nextThought.set(p.id,system.currentTick+24000)}},10);
