import {groundMode as groundMode97} from './ocean.js';
import * as gt97 from '@minecraft/server-gametest';
import {chapterKey as ck97} from './ground_chapter_rules.js';
import {groundChapterProgress as gp97} from './ground_chapter.js';
import {ROAD_NOTICE as RN97} from './ridge_keeper_rules.js';
let a97,b97;
function ground97(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function proof97(p,reed){const who=p.name.toLowerCase();world.setDynamicProperty(ck97(p.name),JSON.stringify({v:1,who,phase:'witness'}));if(reed)world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who)}
const ruler97=()=>dim().getEntities({type:NS+'ridge_keeper',location:{x:469.5,y:-54,z:109.5},maxDistance:25})[0];
function touch97(p,e){const a=e.location;const q=[[1.8,0],[-1.8,0],[0,1.8],[0,-1.8],[1.8,1.8],[-1.8,-1.8]].map(([x,z])=>({x:a.x+x,y:a.y,z:a.z+z})).find(v=>clearAt(dim(),v)&&canSee(dim(),a,v));if(!q)throw Error('approach');p.teleport(q);p.clearVelocity();system.runTimeout(()=>{p.lookAtEntity(e);log('QA97_NATIVE_PERSON '+p.name+' '+p.interactWithEntity(e));p.attack()},5)}
function board97(p){const q=[{x:467.5,y:-54,z:107.5},{x:467.5,y:-54,z:105.5},{x:467.5,y:-54,z:106.5}].find(q=>clearAt(dim(),q));if(!q)throw Error('board approach');p.teleport(q);p.clearVelocity();const t={x:RN97[0],y:RN97[1],z:RN97[2]};system.runTimeout(()=>{p.lookAtBlock(t);log('QA97_NATIVE_BOARD '+p.name+' '+p.interactWithBlock(t))},5)}
function state97(){log('QA97_STATE '+JSON.stringify({keeper:ridgeKeeperStatus(),a:a97?gp97(a97):null,b:b97?gp97(b97):null,loc:ruler97()?.location??null,working:ruler97()?.getProperty(NS+'working')??false,physical:typeAt(dim(),{x:466,y:-53,z:106}),time:world.getTimeOfDay()}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa97')return;system.run(()=>{try{
 const [op,w]=ev.message.split(' '),p=w==='b'?b97:a97;
 if(op==='players'||op==='rejoin'){a97=gt97.spawnSimulatedPlayer({x:471.5,y:-54,z:104.5,dimension:dim()},'QA97A','Survival');b97=gt97.spawnSimulatedPlayer({x:472.5,y:-54,z:108.5,dimension:dim()},'QA97B','Survival');ground97(a97);ground97(b97);if(op==='players'){proof97(a97,true);proof97(b97,false)}}
 if(op==='state')state97();
 if(op==='day')world.setTimeOfDay(2000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='tap')touch97(p,ruler97());
 if(op==='board')board97(p);
 if(op==='desk'){p.teleport({x:470.5,y:-54,z:107.5});p.clearVelocity();system.runTimeout(()=>{const t={x:469,y:-54,z:106};p.lookAtBlock(t);log('QA97_NATIVE_DESK '+p.name+' '+p.interactWithBlock(t))},5)}
 if(op==='adapter'){const e=ruler97();log('QA97_ADAPTER '+p.name+' '+ridgeKeeperTap(p,e)+' '+JSON.stringify({p:p.location,e:e.location,mode:p.getGameMode(),ground:groundMode97(p),los:canSee(dim(),p.location,e.location),health:p.getComponent('minecraft:health').currentValue}))}
 if(op==='reed'){const who=p.name.toLowerCase();world.setDynamicProperty(NS+'reed.cistern.discovery.v1.'+encodeURIComponent(who),who)}
 if(op==='leave'){a97?.disconnect();b97?.disconnect();a97=b97=null}
 }catch(e){log('QA97_ERROR '+e+' '+e.stack)}})});
