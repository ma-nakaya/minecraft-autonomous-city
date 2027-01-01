import {springViewClear as clearView102} from './spring_life_rules.js';
import * as gt102 from '@minecraft/server-gametest';
import {SPRING_LIFE_PLAN as P102} from './spring_life_plan.js';
import {GROUND_SPRINGWOOD as G102} from './ground_springwood_plan.js';
import {springLifeSummary as sum102} from './spring_life.js';
let a102,b102;
const types102={fish:NS+'spring_dart',hare:NS+'moss_hare'},h102=new Map(G102.height.map(([x,z,y])=>[x+','+z,y])),dist102=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),pos102=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
const water102=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
function ground102(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc102(p,q){if(!q)throw Error('no verified player approach');p.teleport(q);p.clearVelocity()}
function safe102(p,offset,min=5,max=14){const d=dim(),a=[];for(let x=Math.floor(p.x)-15;x<=p.x+15;x++)for(let z=Math.floor(p.z)-15;z<=p.z+15;z++){const y=h102.get(x+','+z);if(y===undefined)continue;const q={x:x+.5,y:y+1,z:z+.5},r=dist102(q,p);if(r<min||r>max||!bodyClear(d,q))continue;a.push(q)}return a.sort((a,b)=>dist102(a,offset)-dist102(b,offset))}
const first102=k=>P102.slots.find(s=>s.kind===k);
function one102(k){return dim().getEntities({type:types102[k],location:pos102(first102(k).spawn),maxDistance:35}).filter(e=>e.getTags().some(t=>t.startsWith('springlife:'))).sort((a,b)=>dist102(a.location,pos102(first102(k).spawn))-dist102(b.location,pos102(first102(k).spawn)))[0]}
const player102=p=>p?{loc:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:sum102(p)}:null;
function state102(){const es=Object.values(types102).flatMap(type=>dim().getEntities({type,location:{x:584,y:-54,z:83},maxDistance:100})).map(e=>({id:e.id,type:e.typeId,tags:e.getTags(),loc:e.location,wet:water102(typeAt(dim(),e.location))}));log('QA102_STATE '+JSON.stringify({life:springLifeStatus(),a:player102(a102),b:player102(b102),entities:es,time:world.getTimeOfDay(),old:northwoodLifeStatus().active,reed:reedLifeStatus().active}))}
function away102(p,k){const q=pos102(first102(k).spawn);loc102(p,safe102(q,{x:q.x-9,y:q.y,z:q.z-5})[0])}
function observe102(p,k){const e=one102(k);if(!e)throw Error('no creature '+k);const d=dim(),q=e.location,candidates=safe102(q,q,4.5,7.5);
 if(k==='fish'){for(let x=Math.floor(q.x)-6;x<=q.x+6;x++)for(let z=Math.floor(q.z)-6;z<=q.z+6;z++){const v={x:x+.5,y:-55,z:z+.5};if(dist102(v,q)>3.7&&dist102(v,q)<7.5&&water102(typeAt(d,{...v,y:-56}))&&typeAt(d,v)==='minecraft:air'&&typeAt(d,{...v,y:-54})==='minecraft:air')candidates.push(v)}}
 for(const v of candidates){loc102(p,v);const head=p.getHeadLocation(),target={...e.location,y:e.location.y+(k==='fish'?.15:.33)};
  if(dist102(head,target)>8||!clearView102(head,target,q=>typeAt(d,q),k==='fish'))continue;
  p.lookAtLocation(target);let n=0;const h=system.runInterval(()=>{if(++n>25||!p.isValid||!e.isValid){system.clearRun(h);return}p.lookAtLocation({...e.location,y:e.location.y+(k==='fish'?.15:.33)})},2);log('QA102_TRACK_ACTUAL_VIEW '+k);return
 }
 log('QA102_LOOK_RETRY '+k)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa102')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' '),p=arg==='b'?b102:a102;
 if(op==='players'){a102=gt102.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA102A','Survival');b102=gt102.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA102B','Survival');ground102(a102);ground102(b102);away102(a102,'fish');away102(b102,'hare')}
 if(op==='state')state102();
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='observe')observe102(p,arg==='b'?'hare':'fish');
 if(op==='approach'){const k=arg==='b'?'hare':'fish',e=one102(k);if(!e)throw Error('creature absent');const q=safe102(e.location,e.location,1.5,3.4)[0];if(q)loc102(p,q);else if(k==='fish')loc102(p,{x:e.location.x+2,y:-55,z:e.location.z});p.lookAtEntity(e)}
 if(op==='away')away102(p,arg==='b'?'hare':'fish');
 if(op==='south')loc102(a102,safe102({x:590.5,y:-55,z:96.5},{x:603,y:-55,z:99})[0]);
 if(op==='otherHare'){const s=P102.slots.filter(s=>s.kind==='hare')[Number(arg)];loc102(b102,safe102(pos102(s.spawn),{x:s.spawn[0]+7,y:s.spawn[1],z:s.spawn[2]})[0])}
 if(op==='leave'){a102?.disconnect();b102?.disconnect();a102=b102=null}
}catch(e){log('QA102_ERROR '+e+' '+e.stack)}})});
