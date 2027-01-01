import * as gt81 from '@minecraft/server-gametest';
import {EAST_WORKSHOP_PLAN as Q81} from './east_workshop_plan.js';
import {readTreasureLedger as ledger81} from './treasure.js';
let a81,b81;
function ground81(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
const spawn81=(name,x,z)=>gt81.spawnSimulatedPlayer({x,y:-51,z,dimension:dim()},name,'Survival');
const info81=p=>p?{loc:p.location,grounded:p.isOnGround,record:ledger81(world,p).opened.east_workshop??null}:null;
const move81=(p,x,z)=>p.navigateToLocation({x,y:-51,z},1);
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa81')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){a81=spawn81('QA81A',454.5,103.5);b81=spawn81('QA81B',452.5,104.5);ground81(a81);ground81(b81);a81.teleport({x:454.5,y:-51,z:103.5});b81.teleport({x:452.5,y:-51,z:104.5});a81.clearVelocity();b81.clearVelocity()}
 if(op==='state')log('QA81_STATE '+JSON.stringify({workshop:workshopStatus(),a:info81(a81),b:info81(b81),installed:world.getDynamicProperty('lanternmap:treasure.v1.installed.east_workshop')??false}));
 if(op==='stone')move81(a81,458.5,105.5);
 if(op==='stoneB')move81(b81,458.5,105.5);
 if(op==='lever'){const q={x:451,y:-51,z:103};b81.lookAtBlock(q);log('QA81_NATIVE_PANEL '+b81.interactWithBlock(q))}
 if(op==='wood')move81(b81,450.5,103.5);
 if(op==='off')move81(b81,452.5,104.5);
 if(op==='awayA')move81(a81,454.5,103.5);
 if(op==='doorA')move81(a81,454.5,106.5);
 if(op==='insideA')move81(a81,454.5,109.5);
 if(op==='doorB')move81(b81,454.5,106.5);
 if(op==='insideB')move81(b81,454.5,109.5);
 if(op==='tapA'||op==='tapB'){const p=op==='tapA'?a81:b81,q={x:455,y:-51,z:110};p.lookAtBlock(q);log('QA81_NATIVE_CACHE '+p.interactWithBlock(q))}
 if(op==='leave'){a81?.disconnect();b81?.disconnect();a81=b81=null}
 }catch(e){log('QA81_ERROR '+e+' '+e.stack)}})});
