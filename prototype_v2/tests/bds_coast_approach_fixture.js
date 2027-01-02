import {EnchantmentTypes as et129} from '@minecraft/server';
import * as gt129c from '@minecraft/server-gametest';
import {COAST_APPROACH as cp129} from './coast_approach_plan.js';
import {coastApproachProgress as prog129,coastApproachStatus as stat129,coastApproachBlock as block129} from './coast_approach.js';
import {guardianRewardProgress as guardReward129} from './guardian_reward.js';
import {visibleBlock as vb129} from './investigation.js';
let ca129,cb129,under129=null;
const inv129=p=>p.getComponent('minecraft:inventory').container,eq129=p=>p.getComponent('minecraft:equippable'),hp129=p=>p.getComponent('minecraft:health').currentValue;
const row129=p=>p?.isValid?{loc:p.location,hp:hp129(p),progress:prog129(p),bossReward:guardReward129(p),items:Array.from({length:inv129(p).size},(_,i)=>inv129(p).getItem(i)).filter(x=>x?.typeId===NS+'breathing_elixir').map(x=>x.amount),head:eq129(p)?.getEquipment('Head')?.typeId??null}:null;
const log129=(m,v)=>log('QA129COAST_'+m+' '+JSON.stringify(v));
const move129=(p,q)=>{if(!bodyClear(dim(),q,.35))throw Error('initial cell blocked');p.stopMoving();p.teleport(q,{checkForBlocks:true});p.clearVelocity()};
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(ev.id!==NS+'qa129coast'||!isServerEvent(ev))return;system.run(()=>{try{
 const [op,w,x,y,z]=ev.message.split(' '),p=w==='b'?cb129:ca129;
 if(op==='state')log129('STATE',{site:stat129(),a:row129(ca129),b:row129(cb129),under:under129});
 if(op==='players'){ca129=gt129c.spawnSimulatedPlayer({x:6.5,y:70,z:-28.5,dimension:dim()},'QA129CoastA','Survival');cb129=gt129c.spawnSimulatedPlayer({x:-13.5,y:54,z:-44.5,dimension:dim()},'QA129CoastB','Survival');move129(ca129,{x:6.5,y:70,z:-28.5});move129(cb129,{x:-13.5,y:54,z:-44.5})}
 if(op==='walk'){p.navigateToLocation({x:Number(x),y:Number(y),z:Number(z)},1)}
 if(op==='halt')p.stopMoving();
 if(op==='upper'){move129(p,{x:-11.5,y:59,z:-39.5})} // Separate high-path initial position after low bypass case.
 if(op==='cache'){p.stopMoving();const q={x:cp129.cache[0],y:cp129.cache[1],z:cp129.cache[2]};const i=Array.from({length:9},(_,i)=>i).find(i=>!inv129(p).getItem(i));if(i!==undefined)p.selectedSlotIndex=i;p.lookAtBlock(q);log129('CACHE_GEOM',{visible:vb129(p,q,.35,3.4),block:block129(dim().getBlock(q)),loc:p.location});log129('TAP',p.interactWithBlock(q))}
 if(op==='leave'){ca129?.disconnect();cb129?.disconnect();ca129=null;cb129=null;}
 if(op==='breathers'){ca129=gt129c.spawnSimulatedPlayer({x:6.5,y:49,z:-51.5,dimension:dim()},'QA36A','Survival');cb129=gt129c.spawnSimulatedPlayer({x:7.5,y:49,z:-51.5,dimension:dim()},'QA36B','Survival');move129(ca129,{x:6.5,y:49,z:-51.5});move129(cb129,{x:7.5,y:49,z:-51.5});const a=eq129(ca129).getEquipment('Head'),b=eq129(cb129).getEquipment('Head');log129('RECONNECT_EQUIPMENT',{a:a?.typeId??null,b:b?.typeId??null,receipts:[guardReward129(ca129),guardReward129(cb129)]});
 // GameTest simulated players spawn with empty native inventory, unlike a real retained player account.
 // Use one identical item only as the isolated head-equipment effect test fixture, not a new reward grant.
 if(a)eq129(ca129).setEquipment('Head',undefined);if(b)eq129(cb129).setEquipment('Head',undefined);const it=new ItemStack(NS+'tide_hood',1),ench=it.getComponent('minecraft:enchantable'),t=et129.get('minecraft:respiration');if(!ench.canAddEnchantment({type:t,level:1}))throw Error('native enchant probe');ench.addEnchantment({type:t,level:1});inv129(cb129).setItem(5,it);cb129.selectedSlotIndex=5;log129('NATIVE_EQUIP',cb129.useItemInSlot(5));ca129.getComponent('minecraft:health').resetToMaxValue();cb129.getComponent('minecraft:health').resetToMaxValue()}
 if(op==='dive'){const a={x:2.5,y:44.3,z:-70.5},b={x:3.5,y:44.3,z:-70.5};for(const q of [a,b])if(!['minecraft:water','minecraft:flowing_water'].includes(typeAt(dim(),q))||typeAt(dim(),{...q,y:q.y+1.5})!=='minecraft:water')throw Error('dive not fully wet');ca129.teleport(a);cb129.teleport(b);ca129.clearVelocity();cb129.clearVelocity();under129={start:system.currentTick,a:null,b:null,heads:[row129(ca129).head,row129(cb129).head]};log129('DIVE',under129)}
}catch(e){log129('ERROR',String(e)+' '+e.stack)}})});
world.afterEvents.entityHurt.subscribe(e=>{try{if(!under129||!ca129?.isValid||!cb129?.isValid||e.damageSource?.cause!=='drowning')return;const p=e.hurtEntity,w=p.id===ca129.id?'a':p.id===cb129.id?'b':null;if(!w||under129[w])return;under129[w]={ticks:system.currentTick-under129.start,hp:hp129(p),loc:p.location};log129('DROWN',{w,result:under129[w]});system.run(()=>{p.teleport({x:w==='a'?6.5:7.5,y:49,z:-51.5});p.clearVelocity()})}catch(e){log129('ERROR',String(e))}});
