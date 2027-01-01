import * as gt115 from '@minecraft/server-gametest';
import {MIRROR_LAKE as LP115} from './mirror_lake_plan.js';
let a115,b115,jobs115=new Map();const water115=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
function ground115(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const count115=(p,type)=>{const i=p.getComponent('minecraft:inventory').container;return Array.from({length:i.size},(_,n)=>i.getItem(n)).filter(v=>v?.typeId===type).reduce((a,b)=>a+b.amount,0)};
const row115=p=>p?{loc:p.location,head:p.getHeadLocation(),headWet:water115(typeAt(p.dimension,p.getHeadLocation())),hp:p.getComponent('minecraft:health').currentValue,effect:p.getEffect('water_breathing')?.duration??0,shell:count115(p,NS+'lake_shell'),memory:count115(p,NS+'lake_memory'),summary:mirrorLakeSummary(p)}:null;
function stop115(p){const h=jobs115.get(p.name);if(h)system.clearRun(h);jobs115.delete(p.name);p.stopMoving();p.clearVelocity()}
function walk115(p,q){stop115(p);let n=0;const h=system.runInterval(()=>{if(!p.isValid||++n>180){system.clearRun(h);return}const a=p.location;if(Math.hypot(a.x-q.x,a.z-q.z)<.4){stop115(p);return}p.lookAtLocation({x:q.x,y:q.y,z:q.z});p.moveRelative(0,1,.35)},4);jobs115.set(p.name,h)}
function nodeTap115(p,n){stop115(p);const start={x:n.x+.5,y:n.y+1.05,z:n.z+.5};p.teleport(start);p.clearVelocity();system.runTimeout(()=>{p.lookAtBlock(n);log('QA115_NATIVE_TAP '+p.name+' '+p.interactWithBlock(n)+' '+JSON.stringify(row115(p)))},4)}
function state115(){log('QA115_STATE '+JSON.stringify({lake:mirrorLakeStatus(),a:row115(a115),b:row115(b115)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa115')return;system.run(()=>{try{const [op,w]=ev.message.split(' '),p=w==='b'?b115:a115;
 if(op==='players'){a115=gt115.spawnSimulatedPlayer({x:281.5,y:-55,z:-296.5,dimension:dim()},'QA115A','Survival');b115=gt115.spawnSimulatedPlayer({x:280.5,y:-55,z:-296.5,dimension:dim()},'QA115B','Survival');ground115(a115);ground115(b115);world.setTimeOfDay(1000)}
 if(op==='state')state115();
 if(op==='drink'){stop115(p);p.selectedSlotIndex=6;p.getComponent('minecraft:inventory').container.setItem(6,new ItemStack(NS+'breathing_elixir',1));log('QA115_NATIVE_DRINK '+p.useItemInSlot(6))}
 if(op==='observe'){const es=dim().getEntities({type:NS+'mirror_minnow',location:{x:299.5,y:-57,z:-303.5},maxDistance:45});stop115(p);let e,q;for(const v of es){const h=v.location;const dest=[1.2,2,3].flatMap(r=>[[r,0],[-r,0],[0,r],[0,-r]].flatMap(([x,z])=>[-1.3,-1.52,-1.75,-2].map(dy=>({x:h.x+x,y:h.y+dy,z:h.z+z})))).find(k=>water115(typeAt(dim(),k))&&water115(typeAt(dim(),{...k,y:k.y+1.52})));if(dest){e=v;q=dest;break}}if(!q)throw Error('no submerged observation approach');p.teleport(q);p.clearVelocity();let n=0;const h=system.runInterval(()=>{if(!p.isValid||!e.isValid||++n>12){system.clearRun(h);return}p.lookAtLocation({...e.location,y:e.location.y+.1});if(n===1)log('QA115_VIEW '+JSON.stringify(row115(p)))},2);jobs115.set(p.name,h)}
 if(op==='dive')walk115(p,{x:289.5,y:-58,z:-296.5});
 if(op==='stop')stop115(p);
 if(op==='bank'){stop115(p);p.teleport(w==='b'?{x:317.5,y:-55,z:-319.5}:{x:281.5,y:-55,z:-296.5});p.clearVelocity()}
 if(op==='shell')nodeTap115(p,LP115.shells[0]);
 if(op==='other')nodeTap115(p,LP115.shells[1]);
 if(op==='relic')nodeTap115(p,LP115.relic);
 if(op==='return'){stop115(p);const pts=[[294.5,-59,-303.5],[290.5,-58,-303.5],[286.5,-56,-303.5],[284.5,-56,-303.5],[284.5,-56,-299.5],[283.5,-56,-299.5],[283.5,-56,-297.5],[282.5,-56,-297.5],[282.5,-56,-295.5],[281.5,-55,-295.5]];let i=0,n=0,last=null,stuck=0;
  const h=system.runInterval(()=>{if(!p.isValid||++n>480){stop115(p);return}const q=pts[i],a=p.location;if(!q){stop115(p);return}if(Math.hypot(a.x-q[0],a.z-q[2])<.42){i++;p.stopMoving();return}if(last&&Math.hypot(a.x-last.x,a.z-last.z)<.04)stuck++;else stuck=0;last={...a};p.lookAtLocation({x:q[0],y:Math.max(q[1]+1.5,p.getHeadLocation().y),z:q[2]});p.moveRelative(0,1,.58);if(stuck>=5||a.y<q[1]-.25){p.jump();stuck=0}},2);jobs115.set(p.name,h)}
 if(op==='ascend'){stop115(p);let n=0;const h=system.runInterval(()=>{if(!p.isValid||!water115(typeAt(dim(),p.getHeadLocation()))||++n>240){stop115(p);return}p.jump()},2);jobs115.set(p.name,h)}
 if(op==='leave'){for(const h of jobs115.values())system.clearRun(h);jobs115.clear();a115?.disconnect();b115?.disconnect();a115=b115=null}
}catch(e){log('QA115_ERROR '+e+' '+e.stack)}})});
