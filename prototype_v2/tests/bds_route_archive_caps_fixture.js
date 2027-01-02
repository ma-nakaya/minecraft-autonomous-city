import * as gt57 from '@minecraft/server-gametest';
import {ARCHIVE_PLAN as AP57} from './northwood_archive_plan.js';
import {tradeInventory as iv57,inventorySignature as sig57,writeInventorySlot as edit57} from './trade_inventory.js';
import {captureSummon as cap57} from './summon_ledger.js';
import {companionClear as clear57} from './summon_game.js';
import {planWalk as plan57} from './navigation.js';
let a57,b57;
const pos57=q=>({x:q[0],y:q[1],z:q[2]});
const center57=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
function ground57(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const count57=p=>p?Array.from({length:iv57(p).size},(_,i)=>sig57(iv57(p),i)).filter(x=>x?.type===NS+'northwood_chart').reduce((a,b)=>a+b.amount,0):0;
function touch57(p,q){p.lookAtBlock(pos57(q));const hit=p.getBlockFromViewDirection({maxDistance:5});log('QA57_RAY '+JSON.stringify({at:p.location,target:q,block:hit?.block?.location,type:hit?.block?.typeId}));log('QA57_TAP '+p.name+' '+p.interactWithBlock(pos57(q)))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa57')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b57:a57;
 if(op==='players'){a57=gt57.spawnSimulatedPlayer({x:0.5,y:71,z:13.5,dimension:dim()},'QA57A','Survival');b57=gt57.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA57B','Survival');for(const p of [a57,b57])ground57(p);system.runTimeout(()=>{a57.teleport({x:268.5,y:-54,z:-318.5});b57.teleport({x:272.5,y:-54,z:-323.5});a57.clearVelocity();b57.clearVelocity()},10)}
 if(op==='state')log('QA57_STATE '+JSON.stringify({archive:archiveStatus(),a:a57?{pos:a57.location,chart:count57(a57),companions:dim().getEntities({location:{x:269,y:-54,z:-319},maxDistance:12}).filter(e=>e.getTags().some(t=>t.startsWith('bond:'))).map(e=>({pos:e.location,tags:e.getTags()}))}:null,b:b57?{pos:b57.location,chart:count57(b57)}:null}));
 if(op==='stand'){p.navigateToLocation(center57([269,-54,-319]),1);system.runTimeout(()=>{p.stopMoving();p.teleport(center57([269,-54,-319]));p.clearVelocity()},30)}
 if(op==='summon'){p.teleport({x:268.5,y:-54,z:-318.5});p.clearVelocity();edit57(iv57(p),{slot:0,item:{type:NS+'binding_whistle',amount:1}});p.selectedSlotIndex=0;const r=cap57(world,p,{species:'mete',kind:'craft',wildId:'qa:v057:mete',evidenceId:'qa:v057:binding'});if(!r.ok)throw Error('capture '+JSON.stringify(r));p.getComponent('minecraft:player.hunger').setCurrentValue(16);p.lookAtLocation({x:p.location.x,y:p.location.y+4,z:p.location.z});log('QA57_SUMMON '+p.attack())}
 if(op==='diagnose'){const e=dim().getEntities({location:{x:269,y:-54,z:-319},maxDistance:12}).find(e=>e.getTags().some(t=>t.startsWith('bond:'))),q=center57([269,-54,-319]);if(e)log('QA57_PATH '+JSON.stringify({from:e.location,target:q,clear:clear57(dim(),'mete',q),route:plan57(dim(),e.location,q,{maxNodes:180})}));}
 if(op==='hold'){p.teleport({x:268.5,y:-54,z:-318.5});p.clearVelocity();touch57(p,AP57.plate)}
 if(op==='recall')handleSummonChat(world,p,'召喚獣:戻す');
 if(op==='near'){p.navigateToLocation({x:267.5,y:-54,z:-317.5},1)}
 if(op==='off'){p.teleport({x:268.5,y:-54,z:-318.5});p.clearVelocity()}
 if(op==='lens'){p.stopMoving();p.teleport({x:272.5,y:-54,z:-324.5});p.clearVelocity();system.runTimeout(()=>{p.lookAtBlock(pos57(AP57.lens));log('QA57_CUE '+JSON.stringify(archiveCue(p)));touch57(p,AP57.lens)},3)}
 if(op==='unhold')p.selectedSlotIndex=1;
 if(op==='lantern'){edit57(iv57(p),{slot:0,item:{type:NS+'scent_lantern',amount:1}});p.selectedSlotIndex=0}
 if(op==='chart'){p.teleport({x:275.5,y:-54,z:-323.5});p.clearVelocity();system.runTimeout(()=>touch57(p,AP57.archive),5)}
 if(op==='leave'){a57?.disconnect();b57?.disconnect();a57=b57=null}
}catch(e){log('QA57_ERROR '+e+' '+e.stack)}})});

world.beforeEvents.playerInteractWithBlock.subscribe(e=>{if(e.player?.name?.startsWith('QA57'))log('QA57_INTERACT '+JSON.stringify({player:e.player.name,pos:e.block?.location,type:e.block?.typeId,item:e.itemStack?.typeId}))});
