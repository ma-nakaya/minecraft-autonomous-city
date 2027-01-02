import * as gt128r from '@minecraft/server-gametest';
import {OLD_SETTLEMENT_ROOMS as room128Plan} from './old_settlement_rooms_plan.js';
import {oldSettlementProgress as room128Progress,oldSettlementCanReport as room128CanReport,oldSettlementReport as room128Report} from './old_settlement_rooms.js';
import {visibleBlock as room128Visible} from './investigation.js';
import {storyFactsFor as room128Facts} from './story_chapter.js';
let room128a,room128b;
const yuno128=()=>dim().getEntities({type:NS+'resident',tags:[NS+'npc.yuno']})[0];
const row128r=p=>p?.isValid?{loc:p.location,progress:room128Progress(p),canReport:room128CanReport(p),hp:p.getComponent('minecraft:health').currentValue}:null;
const q128r=a=>({x:a[0],y:a[1],z:a[2]});
const say128r=(m,obj)=>log('QA128ROOM_'+m+' '+JSON.stringify(obj));
function keep128r(p,q){if(!bodyClear(dim(),q,.35))throw Error('QA entry obstructed '+JSON.stringify(q));p.stopMoving();p.teleport(q,{checkForBlocks:true});p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa128room')return;system.run(()=>{try{
 const [op,w,x,y,z]=ev.message.split(' '),p=w==='b'?room128b:room128a;
 const e=yuno128();
 if(op==='state')say128r('STATE',{rooms:oldSettlementStatus(),a:row128r(room128a),b:row128r(room128b),yuno:e?.isValid?{loc:e.location,lying:e.getProperty(NS+'lying'),facts:room128Facts(world,e).filter(v=>v.id==='old-settlement-duty-book')}:null});
 if(op==='players'){room128a=gt128r.spawnSimulatedPlayer({x:68.5,y:71,z:6.5,dimension:dim()},'QA128ROOMA','Survival');room128b=gt128r.spawnSimulatedPlayer({x:89.5,y:71,z:7.5,dimension:dim()},'QA128ROOMB','Survival');keep128r(room128a,{x:68.5,y:71,z:6.5});keep128r(room128b,{x:89.5,y:71,z:7.5})}
 if(op==='walk'){const q={x:Number(x),y:Number(y),z:Number(z)};p.navigateToLocation(q,1)}
 if(op==='halt')p.stopMoving();
 if(op==='record'){p.stopMoving();const i=Array.from({length:9},(_,i)=>i).find(i=>!p.getComponent('minecraft:inventory').container.getItem(i));if(i!==undefined)p.selectedSlotIndex=i;const q=q128r(room128Plan.record);p.lookAtBlock(q);say128r('GEOM',{visible:room128Visible(p,q,.35,4),block:oldSettlementBlock(dim().getBlock(q)),loc:p.location});say128r('TAP',p.interactWithBlock(q))}
 if(op==='bench'){p.stopMoving();const q=q128r(room128Plan.bench);p.lookAtBlock(q);say128r('BENCH',{type:dim().getBlock(q)?.typeId,visible:room128Visible(p,q,.35,4),tap:p.interactWithBlock(q)})}
 if(op==='near_yuno'){if(!e?.isValid)throw Error('Yuno not loaded');const z=e.location;const choices=[{...z,x:z.x+2},{...z,x:z.x-2},{...z,z:z.z+2},{...z,z:z.z-2}].filter(q=>bodyClear(dim(),q,.35)&&canSee(dim(),q,e.location));if(!choices.length)throw Error('Yuno approach missing');p.navigateToLocation(choices[0],1);say128r('APPROACH',choices[0])}
 if(op==='report'){p.stopMoving();say128r('REPORT',{result:room128Report(p,e),p:p.location,e:e?.location,lying:e?.getProperty(NS+'lying')})}
 if(op==='leave'){room128a?.disconnect();room128b?.disconnect();room128a=null;room128b=null;}
}catch(e){say128r('ERROR',String(e)+' '+e.stack)}})});
