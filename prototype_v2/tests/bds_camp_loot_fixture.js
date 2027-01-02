import * as gt169 from '@minecraft/server-gametest';
import {prepareBagGear as prep169,fieldBagSnapshot as snap169} from './field_bag.js';
import {bagSignature as sig169} from './bag_rules.js';
let a169,b169,run169=false,results169=[],picked169=null;
const pos169={x:-494.5,y:71,z:-500.5};
const item169='lanternmap:watcher_leggings',resin169='lanternmap:material_resin';
const near169=()=>dim().getEntities({type:'minecraft:item',location:pos169,maxDistance:4}).map(e=>({e,stack:e.getComponent('minecraft:item')?.itemStack})).filter(v=>v.stack);
const counts169=()=>near169().reduce((v,x)=>(v[x.stack.typeId]=(v[x.stack.typeId]??0)+x.stack.amount,v),{});
const clear169=()=>{for(const v of near169())v.e.remove()};
const die169=()=>{const e=dim().spawnEntity(NS+'camp_watcher',pos169);e.addTag('QA169_test_loot');const hp=e.getComponent('minecraft:health').currentValue;if(hp!==14||!e.applyDamage(hp,{cause:'entityAttack',damagingEntity:a169}))throw Error('native fixture lethal damage failed');};
const sample169=(n,retain=false)=>{if(n<=0){run169=false;log('QA169_LOOT_DONE '+JSON.stringify({results:results169,picked:picked169}));return}die169();system.runTimeout(()=>{try{const c=counts169();if(c[resin169]!==1||(c[item169]??0)>1||Object.keys(c).some(k=>![resin169,item169].includes(k)))throw Error('loot count '+JSON.stringify(c));if(retain&&c[item169]===1){picked169=c;run169=false;log('QA169_LOOT_DONE '+JSON.stringify({results:results169,picked:picked169}));return}if(!retain)results169.push(c);clear169();sample169(n-1,retain)}catch(e){run169=false;log('QA169_LOOT_ERROR '+e+' '+e.stack)}},12)};
const inv169=p=>p.getComponent('minecraft:inventory').container;
const gear169=p=>Array.from({length:inv169(p).size},(_,slot)=>({slot,item:inv169(p).getItem(slot)})).filter(r=>r.item?.typeId===item169);
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa169loot')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){a169=gt169.spawnSimulatedPlayer({x:-500.5,y:71,z:-500.5,dimension:dim()},'QA169LootA','Survival');b169=gt169.spawnSimulatedPlayer({x:-503.5,y:71,z:-500.5,dimension:dim()},'QA169LootB','Survival')}
 if(op==='roll'){if(run169||near169().length)throw Error('occupied sample area');run169=true;sample169(48)}
 if(op==='retain'){if(run169||near169().length)throw Error('occupied sample area');run169=true;sample169(40,true)}
 if(op==='collect'){if(run169||!picked169)throw Error('no rare item');a169.navigateToLocation(pos169,1)}
 if(op==='prepare'){const rows=gear169(a169);if(rows.length!==1||rows[0].item.amount!==1)throw Error('gear pickup not unique');const r=rows[0],c=inv169(a169),to=r.slot<9?r.slot:Array.from({length:9},(_,i)=>i).find(i=>!c.getItem(i));const s=sig169(r.item),ok=prep169(a169,'Legs',r.slot,to,s,sig169(c.getItem(to)));log('QA169_LOOT_PREP '+JSON.stringify({from:r.slot,to,s,ok}));}
 if(op==='equip')log('QA169_LOOT_EQUIP '+a169.useItemInSlot(a169.selectedSlotIndex));
 if(op==='state')log('QA169_LOOT_STATE '+JSON.stringify({running:run169,a:{loc:a169.location,bag:snap169(a169)},b:{loc:b169.location,bag:snap169(b169)},items:counts169(),picked:picked169,results:results169}));
 if(op==='leave'){clear169();a169?.disconnect();b169?.disconnect();a169=b169=null}
}catch(e){log('QA169_LOOT_ERROR '+e+' '+e.stack)}})});
