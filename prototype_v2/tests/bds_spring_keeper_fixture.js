import * as gt104 from '@minecraft/server-gametest';
import {chapterKey as ck104} from './ground_chapter_rules.js';
import {groundChapterProgress as gp104} from './ground_chapter.js';
import {treasureLedgerKey as tk104,readTreasureLedger as tl104,claim as claim104} from './treasure.js';
let a104,b104;
function ground104(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function pump104(p){const who=p.name.toLowerCase();world.setDynamicProperty(NS+'spring.pump.player.v1.'+encodeURIComponent(who),JSON.stringify({v:1,who,phase:'done'}))}
function proof104(p,pump){const who=p.name.toLowerCase();world.setDynamicProperty(ck104(p.name),JSON.stringify({v:1,who,phase:'witness',road:'read'}));world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who);const s=tl104(world,p);claim104(s,{id:'east_workshop'});world.setDynamicProperty(tk104(p),JSON.stringify({principal:who,state:s}));if(pump)pump104(p)}
const io104=()=>dim().getEntities({type:NS+'spring_keeper',location:{x:609.5,y:-57,z:70.5},maxDistance:25})[0];
function touch104(p,e){const a=e.location;const q=[[1.8,0],[-1.8,0],[0,1.8],[0,-1.8],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>clearAt(dim(),v)&&canSee(dim(),a,v));if(!q)throw Error('approach');p.teleport(q);p.clearVelocity();system.runTimeout(()=>{p.lookAtEntity(e);log('QA104_NATIVE_PERSON '+p.name+' '+p.interactWithEntity(e));p.attack()},5)}
function board104(p,note){p.teleport({x:613.5,y:-57,z:74.5});p.clearVelocity();const t={x:613,y:note?-56:-57,z:72};system.runTimeout(()=>{p.lookAtBlock(t);log('QA104_NATIVE_'+(note?'NOTE ':'SHELF ')+p.name+' '+p.interactWithBlock(t))},5)}
function state104(){const e=io104();log('QA104_STATE '+JSON.stringify({keeper:springKeeperStatus(),a:a104?gp104(a104):null,b:b104?gp104(b104):null,loc:e?.location??null,working:e?.getProperty(NS+'working')??false,resting:e?.getProperty(NS+'resting')??false,physical:typeAt(dim(),{x:613,y:-56,z:72}),time:world.getTimeOfDay()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa104')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b104:a104;
 if(op==='players'||op==='rejoin'){a104=gt104.spawnSimulatedPlayer({x:607.5,y:-57,z:67.5,dimension:dim()},'QA104A','Survival');b104=gt104.spawnSimulatedPlayer({x:610.5,y:-57,z:74.5,dimension:dim()},'QA104B','Survival');ground104(a104);ground104(b104);if(op==='players'){proof104(a104,true);proof104(b104,false)}}
 if(op==='state')state104();
 if(op==='day')world.setTimeOfDay(2000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='tap')touch104(p,io104());
 if(op==='note')board104(p,true);
 if(op==='shelf')board104(p,false);
 if(op==='move'){p.teleport({x:606.5,y:-57,z:w==='b'?69.5:70.5});p.clearVelocity()}
 if(op==='pump')pump104(p);
 if(op==='leave'){a104?.disconnect();b104?.disconnect();a104=b104=null}
 }catch(e){log('QA104_ERROR '+e+' '+e.stack)}})});
