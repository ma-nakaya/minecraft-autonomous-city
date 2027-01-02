import * as gt139 from '@minecraft/server-gametest';
import {EnchantmentTypes as ET139} from '@minecraft/server';
import {prepareBagGear as prep139,fieldBagSnapshot as snapshot139} from './field_bag.js';
import {bagSignature as sig139} from './bag_rules.js';
import {bagRich as rich139,setBagRich as setRich139,gearCandidates as candidates139} from './bag_ui_rules.js';
let a139,b139;
function row139(p){const c=p.getComponent('minecraft:inventory').container,eq=p.getComponent('minecraft:equippable'),feet=eq.getEquipment('Feet');return {style:rich139(p),selected:p.selectedSlotIndex,slots:[0,1,2,12].map(i=>[i,sig139(c.getItem(i))]),feet:sig139(feet),footEnchant:feet?.getComponent('minecraft:enchantable')?.getEnchantment('minecraft:feather_falling')?.level??null,footDamage:feet?.getComponent('minecraft:durability')?.damage??null,bag:snapshot139(p)}}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa139bag')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a139=gt139.spawnSimulatedPlayer({x:40.5,y:51,z:7.5,dimension:dim()},'QA139A','Survival');b139=gt139.spawnSimulatedPlayer({x:43.5,y:51,z:9.5,dimension:dim()},'QA139B','Survival')}
 if(op==='prepare'){
  const c=a139.getComponent('minecraft:inventory').container,other=b139.getComponent('minecraft:inventory').container,boots=new ItemStack(NS+'valley_boots',1);
  const e=boots.getComponent('minecraft:enchantable');e.addEnchantment({type:ET139.get('minecraft:feather_falling'),level:2});boots.getComponent('minecraft:durability').damage=3;boots.nameTag='QA boots';
  c.setItem(12,boots);other.setItem(12,new ItemStack('minecraft:iron_boots',1));
  const sig=sig139(c.getItem(12)),occupied=c.getItem(0),protectedItem=new ItemStack(NS+'field_bag',1);protectedItem.lockMode='inventory';c.setItem(1,protectedItem);
  const stale=prep139(a139,'Head',12,2,sig,sig139(c.getItem(2))),locked=prep139(a139,'Feet',12,1,sig,sig139(c.getItem(1))),old=prep139(a139,'Feet',12,2,'bad',sig139(c.getItem(2)));
  const br=candidates139(Array.from({length:c.size},(_,slot)=>({slot,item:c.getItem(slot)})),'Feet').map(r=>r.slot);
  c.setItem(2,undefined);const ok=prep139(a139,'Feet',12,2,sig,null);
  log('QA139_PREP '+JSON.stringify({stale,locked,old,br,ok,signature:sig,prior:occupied?sig139(occupied):null,actual:row139(a139)}));
 }
 if(op==='equip')log('QA139_EQUIP_NATIVE '+a139.useItemInSlot(a139.selectedSlotIndex))
 if(op==='style'){if(!setRich139(a139,true))throw Error('style write')}
 if(op==='state')log('QA139_STATE '+JSON.stringify({a:row139(a139),b:row139(b139)}))
 if(op==='leave'){a139?.disconnect();b139?.disconnect();a139=b139=null}
}catch(e){log('QA139_ERROR '+e+' '+e.stack)}})});
