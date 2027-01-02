import {springViewClear as clearView170} from './spring_life_rules.js';
import * as gt170 from '@minecraft/server-gametest';
import {MEADOW_LIFE_PLAN as P170} from './meadow_life_plan.js';
import {GROUND_TILE as G170} from './ground_tile_plan.js';
import {meadowLifeSummary as sum170} from './meadow_life.js';
let a170,b170;
const types170={fish:NS+'spring_dart',hare:NS+'moss_hare'},h170=new Map(G170.height.map(([x,z,y])=>[x+','+z,y])),dist170=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),pos170=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
const water170=t=>['minecraft:water','minecraft:flowing_water'].includes(t);
function ground170(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.codePointAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function loc170(p,q){if(!q)throw Error('no verified player approach');p.teleport(q);p.clearVelocity()}
function safe170(p,offset,min=5,max=14){const d=dim(),a=[];for(let x=Math.floor(p.x)-15;x<=p.x+15;x++)for(let z=Math.floor(p.z)-15;z<=p.z+15;z++){const y=h170.get(x+','+z);if(y===undefined)continue;const q={x:x+.5,y:y+1,z:z+.5},r=dist170(q,p);if(r<min||r>max||!bodyClear(d,q))continue;a.push(q)}return a.sort((a,b)=>dist170(a,offset)-dist170(b,offset))}
const first170=k=>P170.slots.find(s=>s.kind===k);
function one170(k){return dim().getEntities({type:types170[k],location:pos170(first170(k).spawn),maxDistance:35}).filter(e=>e.getTags().some(t=>t.startsWith('meadowlife:'))).sort((a,b)=>dist170(a.location,pos170(first170(k).spawn))-dist170(b.location,pos170(first170(k).spawn)))[0]}
const player170=p=>p?{loc:p.location,hp:p.getComponent('minecraft:health').currentValue,summary:sum170(p),hunger:p.getComponent('minecraft:player.hunger').currentValue,berries:Array.from({length:p.getComponent('minecraft:inventory').container.size},(_,i)=>p.getComponent('minecraft:inventory').container.getItem(i)).reduce((n,it)=>n+(it?.typeId===NS+'orchard_berry'?it.amount:0),0)}:null;
function state170(){const es=Object.values(types170).flatMap(type=>dim().getEntities({type,location:{x:253,y:-54,z:-165},maxDistance:100})).filter(e=>e.getTags().some(t=>t.startsWith('meadowlife:'))).map(e=>({id:e.id,type:e.typeId,tags:e.getTags(),loc:e.location,wet:water170(typeAt(dim(),e.location))}));log('QA170_STATE '+JSON.stringify({life:meadowLifeStatus(),field:meadowFieldStatus(),a:player170(a170),b:player170(b170),entities:es,time:world.getTimeOfDay(),old:northwoodLifeStatus().active,reed:reedLifeStatus().active}))}
function away170(p,k){const q=pos170(first170(k).spawn);loc170(p,safe170(q,{x:q.x-9,y:q.y,z:q.z-5})[0])}
function observe170(p,k){const e=one170(k);if(!e)throw Error('no creature '+k);const d=dim(),q=e.location,candidates=safe170(q,q,4.5,7.5);
 if(k==='fish'){for(let x=Math.floor(q.x)-6;x<=q.x+6;x++)for(let z=Math.floor(q.z)-6;z<=q.z+6;z++){const v={x:x+.5,y:-54,z:z+.5};if(dist170(v,q)>3.7&&dist170(v,q)<7.5&&water170(typeAt(d,{...v,y:-55}))&&typeAt(d,v)==='minecraft:air'&&typeAt(d,{...v,y:-53})==='minecraft:air')candidates.push(v)}}
 for(const v of candidates){loc170(p,v);const head=p.getHeadLocation(),target={...e.location,y:e.location.y+(k==='fish'?.15:.33)};
  if(dist170(head,target)>8||!clearView170(head,target,q=>typeAt(d,q),k==='fish'))continue;
  p.lookAtLocation(target);let n=0;const h=system.runInterval(()=>{if(++n>25||!p.isValid||!e.isValid){system.clearRun(h);return}p.lookAtLocation({...e.location,y:e.location.y+(k==='fish'?.15:.33)})},2);log('QA170_TRACK_ACTUAL_VIEW '+k);return
 }
 log('QA170_LOOK_RETRY '+k)
}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa170')return;system.run(()=>{try{
 const [op,arg]=ev.message.split(' '),p=arg==='b'?b170:a170;
 if(op==='players'){a170=gt170.spawnSimulatedPlayer({x:.5,y:71,z:13.5,dimension:dim()},'QA170A','Survival');b170=gt170.spawnSimulatedPlayer({x:3.5,y:71,z:13.5,dimension:dim()},'QA170B','Survival');ground170(a170);ground170(b170);away170(a170,'fish');away170(b170,'hare');for(const q of [a170,b170])q.lookAtLocation({...q.location,y:q.location.y+5})}
 if(op==='state')state170();
 if(op==='day')world.setTimeOfDay(1000);
 if(op==='night')world.setTimeOfDay(14000);
 if(op==='observe')observe170(p,arg==='b'?'hare':'fish');
 if(op==='approach'){const k=arg==='b'?'hare':'fish',e=one170(k);if(!e)throw Error('creature absent');const q=safe170(e.location,e.location,1.5,3.4)[0];if(q)loc170(p,q);else if(k==='fish')loc170(p,{x:e.location.x+2,y:-55,z:e.location.z});p.lookAtEntity(e)}
 if(op==='away')away170(p,arg==='b'?'hare':'fish');
 if(op==='berry'){const n=P170.berries[Number(arg)];const q=n.pos, c=safe170(q,q,1.5,3.5).find(v=>bodyClear(dim(),v));loc170(a170,c);a170.lookAtBlock(q);a170.getComponent('minecraft:player.hunger').setCurrentValue(12);log('QA170_BERRY_APPROACH '+JSON.stringify(q));}
 if(op==='tapBerry'){const n=P170.berries[Number(arg)];a170.selectedSlotIndex=8;a170.lookAtBlock(n.pos);log('QA170_NATIVE_BERRY_TAP '+a170.interactWithBlock(n.pos));}
 if(op==='eat'){const c=a170.getComponent('minecraft:inventory').container,slot=Array.from({length:c.size},(_,i)=>i).find(i=>c.getItem(i)?.typeId===NS+'orchard_berry');if(slot===undefined)throw Error('earned berry absent');a170.selectedSlotIndex=slot;log('QA170_NATIVE_EAT '+a170.useItemInSlot(slot));}
 if(op==='survey'){const d=dim(),bad=[];let count=0;for(const a of Object.values(P170.areas))for(const [x,y,z] of a.cells){const q={x,y,z},head=typeAt(d,{x,y:y+1,z}),floor=typeAt(d,{x,y:y-1,z}),t=typeAt(d,q);count++;if(head!=='minecraft:air'||(a.kind==='fish'?!water170(t):t!=='minecraft:air'||!['lanternmap:ground','lanternmap:moss'].includes(floor)))bad.push({q,t,head,floor})}for(const n of P170.berries){const q=n.pos,t=typeAt(d,q),head=typeAt(d,{...q,y:q.y+1}),floor=typeAt(d,{...q,y:q.y-1});count++;if(t!=='minecraft:air'||head!=='minecraft:air'||floor!==n.support)bad.push({q,t,head,floor})}log('QA170_SURVEY '+JSON.stringify({count,bad}));}
 if(op==='otherHare'){const s=P170.slots.filter(s=>s.kind==='hare')[Number(arg)];loc170(b170,safe170(pos170(s.spawn),{x:s.spawn[0]+7,y:s.spawn[1],z:s.spawn[2]})[0])}
 if(op==='leave'){a170?.disconnect();b170?.disconnect();a170=b170=null}
}catch(e){log('QA170_ERROR '+e+' '+e.stack)}})});
