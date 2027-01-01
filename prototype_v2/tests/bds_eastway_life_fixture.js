import * as gt85 from '@minecraft/server-gametest';
import {EASTWAY_LIFE_PLAN as P85} from './eastway_life_plan.js';
import {eastwayLifeSummary as summary85} from './eastway_life.js';
let a85,b85;
const source85='lanternmap:ridge_lizard',pos85=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5}),dist85=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function ground85(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function out85(){const s=P85.slots[0];return [{x:470.5,y:-54,z:94.5},{x:470.5,y:-53,z:95.5},{x:471.5,y:-54,z:93.5},{x:469.5,y:-53,z:95.5},{x:472.5,y:-54,z:96.5}].find(q=>clearAt(dim(),q)&&dist85(q,pos85(s.spawn))>3)??null}
function move85(p,q){if(!q)throw Error('no clear player approach');p.teleport(q);p.clearVelocity()}
function entity85(s){return dim().getEntities({type:source85,location:pos85(s.spawn),maxDistance:18}).find(e=>e.getTags().some(t=>t.startsWith('eastwaylife:'+s.id+':')))}
const player85=p=>p?{loc:p.location,summary:summary85(p)}:null;
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa85')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' '),p=arg==='b'?b85:a85;
 if(op==='players'){const q=out85();if(!q)throw Error('no player approach');a85=gt85.spawnSimulatedPlayer({...q,dimension:dim()},'QA85A','Survival');b85=gt85.spawnSimulatedPlayer({...q,dimension:dim()},'QA85B','Survival');for(const v of [a85,b85]){ground85(v);move85(v,q)}}
 if(op==='state')log('QA85_STATE '+JSON.stringify({life:eastwayLifeStatus(),a:player85(a85),b:player85(b85),time:world.getTimeOfDay(),entities:dim().getEntities({type:source85,location:{x:478,y:-55,z:94},maxDistance:24}).map(e=>({id:e.id,tag:e.getTags(),loc:e.location}))}));
 if(op==='day')world.setTimeOfDay(2000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='observe'){const s=P85.slots[0],e=entity85(s);if(!e)throw Error('entity absent');const q=s.cells.map(pos85).filter(q=>clearAt(dim(),q)&&dist85(q,e.location)>4.2&&dist85(q,e.location)<7.5&&canSee(dim(),q,e.location)).sort((a,b)=>dist85(a,e.location)-dist85(b,e.location))[0]??out85();move85(p,q);p.lookAtEntity(e);log('QA85_NATIVE_LOOK '+JSON.stringify(p.getEntitiesFromViewDirection({maxDistance:8})?.map(x=>({type:x.entity.typeId,id:x.entity.id}))))}
 if(op==='approach'){const s=P85.slots[0],e=entity85(s);if(!e)throw Error('entity absent');const cells=[];for(let x=470;x<=483;x++)for(let z=86;z<=96;z++)for(let y=-56;y<=-53;y++){const q={x:x+.5,y,z:z+.5};if(clearAt(dim(),q)&&dist85(q,e.location)>1.5&&dist85(q,e.location)<3.3)cells.push(q)}const q=cells.sort((a,b)=>dist85(b,pos85(s.den))-dist85(a,pos85(s.den)))[0];move85(p,q);p.lookAtEntity(e)}
 if(op==='away'){move85(p,out85())}
 if(op==='leave'){a85?.disconnect();b85?.disconnect();a85=b85=null}
 }catch(e){log('QA85_ERROR '+e+' '+e.stack)}})});
