import * as gt106 from '@minecraft/server-gametest';
import {SPRING_LIFE_PLAN as P106} from './spring_life_plan.js';
import {GROUND_SPRINGWOOD as G106} from './ground_springwood_plan.js';
import {hareFootprint as footprint106,hareRecoveryCandidates as recover106} from './spring_life_rules.js';
import {clearLine as clear106} from './navigation.js';
let a106,b106,job106,summary106;
const slot106=P106.slots.find(s=>s.id==='spring_hare_5_0'),area106=new Map(P106.areas[slot106.habitat].cells.map(([x,y,z])=>[x+','+z,y])),h106=new Map(G106.height.map(([x,z,y])=>[x+','+z,y]));
const ds106=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),home106={x:slot106.spawn[0]+.5,y:slot106.spawn[1],z:slot106.spawn[2]+.5};
function ground106(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function hare106(){return dim().getEntities({type:NS+'moss_hare',location:home106,maxDistance:40}).find(e=>e.getTags().some(t=>t.startsWith('springlife:'+slot106.id+':')))}
function safe106(p,min,max){const out=[];for(let x=Math.floor(p.x)-12;x<=p.x+12;x++)for(let z=Math.floor(p.z)-12;z<=p.z+12;z++){const y=h106.get(x+','+z);if(y===undefined)continue;const q={x:x+.5,y:y+1,z:z+.5},d=ds106(q,p);if(d>=min&&d<=max&&bodyClear(dim(),q))out.push(q)}return out.sort((a,b)=>ds106(a,p)-ds106(b,p))}
function loc106(p,q){if(!q)throw Error('no safe approach');p.teleport(q);p.clearVelocity()}
function start106(threat,ticks){if(job106)system.clearRun(job106);let n=0;summary106={samples:0,outside:0,footprintOutside:0,positions:new Set(),missing:0,maxGap:0};job106=system.runInterval(()=>{const e=hare106();if(!e){summary106.missing++;return}const p=e.location,k=Math.floor(p.x)+','+Math.floor(p.z),y=area106.get(k);summary106.samples++;summary106.positions.add(k);if(y===undefined||Math.abs(p.y-y)>.8)summary106.outside++;if(!footprint106(area106,p))summary106.footprintOutside++;
 if(threat&&n%30===0){const q=safe106(p,2.8,4.2)[0];if(q)loc106(a106,q)}
 if(++n>=ticks){system.clearRun(job106);job106=null;log('QA106_SAMPLE_DONE '+JSON.stringify({...summary106,positions:summary106.positions.size}))}},4)}
function displace106(){const e=hare106();if(!e)throw Error('missing hare');const p=e.location,candidates=[];for(const [k,y] of area106){const [x,z]=k.split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){if(area106.has((x+dx)+','+(z+dz)))continue;const q={x:x+dx+.5,y,z:z+dz+.5};if(!bodyClear(dim(),q,.26))continue;const g=recover106(area106,q).find(v=>clear106(dim(),q,v));if(g)candidates.push({q,g})}}const found=candidates.sort((a,b)=>ds106(a.q,p)-ds106(b.q,p))[0];if(!found)throw Error('no verified boundary displacement');e.teleport(found.q);e.clearVelocity();loc106(a106,safe106(found.q,6,11)[0]);log('QA106_TEST_DISPLACED '+JSON.stringify(found))}
function state106(){const e=hare106();log('QA106_STATE '+JSON.stringify({life:springLifeStatus(),hare:e?{loc:e.location,tags:e.getTags(),inside:footprint106(area106,e.location)}:null,a:a106?.location??null,sampling:job106!==null&&job106!==undefined,summary:summary106?{...summary106,positions:summary106.positions.size}:null}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa106')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' ');
 if(op==='players'||op==='rejoin'){a106=gt106.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA106A','Survival');b106=gt106.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA106B','Survival');ground106(a106);ground106(b106);loc106(a106,safe106(home106,6,11)[0]);loc106(b106,safe106(home106,9,13)[0])}
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='sample')start106(arg==='threat',180);
 if(op==='state')state106();
 if(op==='displace')displace106();
 if(op==='away')loc106(a106,safe106(home106,8,11)[0]);
 if(op==='leave'){if(job106)system.clearRun(job106);job106=null;a106?.disconnect();b106?.disconnect();a106=b106=null}
 }catch(e){log('QA106_ERROR '+e+' '+e.stack)}})});
