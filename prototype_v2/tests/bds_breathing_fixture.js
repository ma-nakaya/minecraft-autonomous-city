import * as gt93 from '@minecraft/server-gametest';
let a93=null,b93=null;
const HB93={x:83,y:71,z:-10},P93=NS+'breathing_elixir',wet93=q=>['minecraft:water','minecraft:flowing_water'].includes(typeAt(q.dimension,q.getHeadLocation()));
function state93(){const who=p=>p?{pos:p.location,headWet:wet93(p),hp:p.getComponent('minecraft:health').currentValue,effect:p.getEffect('water_breathing')?.duration??0,count:p.getComponent('minecraft:inventory').container.getItem(p.selectedSlotIndex)?.typeId===P93?p.getComponent('minecraft:inventory').container.getItem(p.selectedSlotIndex).amount:0,other:p.getEffect('night_vision')?.duration??0}:null;log('QA93_STATE '+JSON.stringify({a:who(a93),b:who(b93)}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa93')return;system.run(()=>{try{
 const [op,who]=ev.message.split(' '),p=who==='b'?b93:a93;
 if(op==='players'){
  a93=gt93.spawnSimulatedPlayer({x:83.5,y:71,z:-8.5,dimension:dim()},'QA93A','Survival');
  b93=gt93.spawnSimulatedPlayer({x:84.5,y:71,z:-8.5,dimension:dim()},'QA93B','Survival')
 }
 if(op==='fixture'){p.selectedSlotIndex=6;p.getComponent('minecraft:inventory').container.setItem(6,new ItemStack(P93,2));log('QA93_FIXTURE native craft GUI not emulated')}
 if(op==='bench'){p.lookAtBlock(HB93);log('QA93_BENCH '+p.interactWithBlock(HB93))}
 if(op==='drink'){log('QA93_DRINK '+p.useItemInSlot(p.selectedSlotIndex))}
 if(op==='dive'){const principal=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of principal){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who:principal,found:[],ground:true}));p.teleport({x:-7.5,y:-35.7,z:-174.5});p.clearVelocity()}
 if(op==='surface'){p.teleport({x:8.5,y:-22,z:-148.5});p.clearVelocity()}
 if(op==='state')state93();
 if(op==='leave'){a93?.disconnect();b93?.disconnect();a93=b93=null}
 }catch(e){log('QA93_ERROR '+e+' '+e.stack)}})});
