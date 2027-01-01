import * as gt86 from '@minecraft/server-gametest';
import {RIDGE_KEEPER_PLAN as P86} from './ridge_keeper_plan.js';
let a86,b86;
function ground86(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}

function move86(p,q){p.teleport(q);p.clearVelocity()}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa86')return;system.run(()=>{try{
 const op=ev.message;
 if(op==='players'){const q={x:471.5,y:-54,z:104.5},b={x:472.5,y:-54,z:108.5};if(!clearAt(dim(),q)||!clearAt(dim(),b))throw Error('player approach');a86=gt86.spawnSimulatedPlayer({...q,dimension:dim()},'QA86A','Survival');b86=gt86.spawnSimulatedPlayer({...b,dimension:dim()},'QA86B','Survival');ground86(a86);ground86(b86);move86(a86,q);move86(b86,b)}
 if(op==='state')log('QA86_STATE '+JSON.stringify({keeper:ridgeKeeperStatus(),life:eastwayLifeStatus(),time:world.getTimeOfDay(),entities:dim().getEntities({type:NS+'ridge_keeper',location:{x:469.5,y:-54,z:109.5},maxDistance:30}).map(e=>({tag:e.getTags(),loc:e.location}))}));
 if(op==='day')world.setTimeOfDay(2000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='leave'){a86?.disconnect();b86?.disconnect();a86=b86=null}
 }catch(e){log('QA86_ERROR '+e+' '+e.stack)}})});
