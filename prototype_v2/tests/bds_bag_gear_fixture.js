import * as gt168 from '@minecraft/server-gametest';
import {EnchantmentTypes as ET168} from '@minecraft/server';
import {prepareBagGear as prep168,fieldBagSnapshot as snap168} from './field_bag.js';
import {bagSignature as sig168} from './bag_rules.js';
import {gearCandidates as candidates168} from './bag_ui_rules.js';
let a168,b168;
const slots168=p=>{const c=p.getComponent('minecraft:inventory').container;return Array.from({length:c.size},(_,slot)=>({slot,item:c.getItem(slot)}))};
const snapshot168=p=>({selected:p.selectedSlotIndex,bag:snap168(p)});
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa168bag')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a168=gt168.spawnSimulatedPlayer({x:40.5,y:51,z:7.5,dimension:dim()},'QA168A','Survival');b168=gt168.spawnSimulatedPlayer({x:43.5,y:51,z:9.5,dimension:dim()},'QA168B','Survival')}
 if(op==='seed'){
  const c=a168.getComponent('minecraft:inventory').container,other=b168.getComponent('minecraft:inventory').container;
  for(const [slot,id,name,damage] of [[12,'tide_hood','QA hood',5],[13,'roadguard_coat','QA coat',9]]){const it=new ItemStack(NS+id,1);it.nameTag=name;it.getComponent('minecraft:durability').damage=damage;it.getComponent('minecraft:enchantable').addEnchantment({type:ET168.get('minecraft:protection'),level:2});c.setItem(slot,it);other.setItem(slot,new ItemStack(NS+id,1))}
  c.setItem(14,new ItemStack(NS+'roadguard_spear',1));c.setItem(15,new ItemStack(NS+'memoria_emblem',1));
  if(c.getItem(6)||c.getItem(7)||c.getItem(1)?.lockMode!=='inventory')throw Error('fixture requires empty targets and genuine protected journal');
 }
 if(op==='head'||op==='chest'){
  const kind=op==='head'?'Head':'Chest',from=op==='head'?12:13,to=op==='head'?6:7,c=a168.getComponent('minecraft:inventory').container,s=sig168(c.getItem(from));
  const list=candidates168(slots168(a168),kind).map(r=>r.slot),wrong=prep168(a168,kind==='Head'?'Chest':'Head',from,to,s,null),locked=prep168(a168,kind,from,1,s,sig168(c.getItem(1))),stale=prep168(a168,kind,from,to,'stale',null),ok=prep168(a168,kind,from,to,s,null);
  log('QA168_PREP '+JSON.stringify({kind,from,to,list,wrong,locked,stale,ok,signature:s}));
 }
 if(op==='equip')log('QA168_NATIVE_EQUIP '+a168.useItemInSlot(a168.selectedSlotIndex));
 if(op==='state')log('QA168_STATE '+JSON.stringify({a:snapshot168(a168),b:snapshot168(b168)}));
 if(op==='leave'){a168?.disconnect();b168?.disconnect();a168=b168=null}
}catch(e){log('QA168_ERROR '+e+' '+e.stack)}})});
