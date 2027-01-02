import {EnchantmentTypes as ET128} from '@minecraft/server';
import {visibleBlock as VB128} from './investigation.js';
import * as gt128wind from '@minecraft/server-gametest';
import {valleyWindProgress as wind128Progress,valleyWindAttempt as wind128Attempt,valleyWindBlock as wind128Block} from './valley_wind.js';
let a128w,b128w;
const row128w=p=>p?{loc:p.location,progress:wind128Progress(p),attempt:wind128Attempt(p),items: Array.from({length:p.getComponent('minecraft:inventory').container.size},(_,i)=>p.getComponent('minecraft:inventory').container.getItem(i)).filter(Boolean).map(x=>({type:x.typeId,amount:x.amount,ff:x.getComponent('minecraft:enchantable')?.getEnchantment('minecraft:feather_falling')?.level??null})),feet:p.getComponent('minecraft:equippable')?.getEquipment('Feet')?.typeId??null,hp:p.getComponent('minecraft:health').currentValue}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa128wind')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b128w:a128w;
 if(op==='state')log('QA128WIND_STATE '+JSON.stringify({grove:valleyGroveStatus(),wind:valleyWindStatus(),a:row128w(a128w),b:row128w(b128w)}));
 if(op==='players'){a128w=gt128wind.spawnSimulatedPlayer({x:40.5,y:51,z:7.5,dimension:dim()},'QA128WINDA','Survival');b128w=gt128wind.spawnSimulatedPlayer({x:43.5,y:51,z:9.5,dimension:dim()},'QA128WINDB','Survival');a128w.teleport({x:40.5,y:51,z:7.75});a128w.clearVelocity()}
 if(op==='go'){p.move(0,1,1)}
 if(op==='halt'){p.stopMoving()}
 if(op==='reset'){p.stopMoving();p.teleport({x:40.5,y:51,z:7.75});p.clearVelocity()}
 if(op==='away'){p.stopMoving();p.teleport({x:43.5,y:51,z:9.5});p.clearVelocity()}
 if(op==='bypass'){p.teleport({x:40.5,y:51,z:14.5});p.clearVelocity()}
 if(op==='cache'){p.stopMoving();const i=Array.from({length:9},(_,i)=>i).find(i=>!p.getComponent('minecraft:inventory').container.getItem(i));if(i!==undefined)p.selectedSlotIndex=i;const q={x:40,y:51,z:15};p.lookAtBlock(q);log('QA128WIND_CACHE_GEOM '+JSON.stringify({visible:VB128(p,q,.35,3.4),block:wind128Block(dim().getBlock(q)),pos:p.location}));log('QA128WIND_TAP '+p.interactWithBlock(q))}
 if(op==='gearprobe'){const it=new ItemStack(NS+'valley_boots',1),e=it.getComponent('minecraft:enchantable'),t=ET128.get('minecraft:feather_falling');let detail={item:it.typeId,dura:it.getComponent('minecraft:durability')?.damage??null,slots:e?.slots,type:t?.id};try{detail.can=e.canAddEnchantment({type:t,level:2});if(detail.can)e.addEnchantment({type:t,level:2});detail.read=e.getEnchantments().map(x=>[x.type.id,x.level]);detail.bystring=e.getEnchantment('minecraft:feather_falling')?.level??null;}catch(ex){detail.error=String(ex)}log('QA128WIND_GEARPROBE '+JSON.stringify(detail))}
 if(op==='equip'){const c=p.getComponent('minecraft:inventory').container,i=Array.from({length:c.size},(_,j)=>j).find(j=>c.getItem(j)?.typeId===NS+'valley_boots');if(i===undefined)throw Error('no actual boots');const hot=i<9?i:[0,1,2,3,4,5,6,7,8].find(j=>!c.getItem(j));if(hot===undefined)throw Error('no hotbar');if(i!==hot)c.swapItems(i,hot,c);p.selectedSlotIndex=hot;log('QA128WIND_EQUIP '+p.useItemInSlot(hot))}
 if(op==='drop'){p.stopMoving();p.teleport({x:w==='b'?45.5:44.5,y:62,z:9.5});p.clearVelocity()}
 if(op==='leave'){a128w?.disconnect();b128w?.disconnect()}
}catch(e){log('QA128WIND_ERROR '+e+' '+e.stack)}})});

system.runInterval(()=>{if(a128w?.isValid&&a128w.location.z>=7.5&&a128w.location.z<=15.35){const a=wind128Attempt(a128w);log('QA128WIND_TRACE '+JSON.stringify({t:system.currentTick,p:a128w.location,a,phy:valleyWindStatus().physical.map(x=>[x.power,x.head])}))}},2);

world.beforeEvents.playerInteractWithBlock.subscribe(e=>{if(e.player.name.startsWith('QA128WIND'))log('QA128WIND_INTERACT '+JSON.stringify({type:e.block.typeId,block:e.block.location,cancel:e.cancel,item:e.itemStack?.typeId}))});
