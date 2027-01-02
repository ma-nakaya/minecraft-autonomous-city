import * as gt123 from '@minecraft/server-gametest';
import {bodyClear as clear123} from './navigation.js';
let a123,b123,removeMode123=false,removed123=null;
const q123=(x,y,z)=>({x,y,z}),center123=q123(237,-53,-290);
const es123=type=>dim().getEntities({type,location:center123,maxDistance:42});
function ground123(p){const who=p.name.normalize('NFC').toLowerCase();let h=2166136261;for(const k of who){h^=k.charCodeAt(0);h=Math.imul(h,16777619)}world.setDynamicProperty(NS+'ocean.survey.v1.'+(h>>>0).toString(16),JSON.stringify({v:1,who,found:[],ground:true}))}
function floor123(x,z){for(const y of [-53,-54,-52,-55,-51,-56,-57,-50]){const q=q123(x+.5,y,z+.5);if(clear123(dim(),q))return q}return null}
let itemEvidence123=new Map(),healthEvidence123=new Map(),foodEvidence123=[];
function itemSample123(){if(!a123)return;
 for(const e of es123('minecraft:item'))try{const tag=e.getTags().find(t=>t.startsWith('campfood:'));if(tag&&!itemEvidence123.has(tag))itemEvidence123.set(tag,{id:e.id,tag,type:e.getComponent('minecraft:item')?.itemStack?.typeId,loc:e.location});if(tag&&removeMode123&&!removed123){removed123={id:e.id,tag};e.remove();log('QA123_PHYSICAL_REMOVED '+JSON.stringify(removed123))}}catch{}
 for(const e of es123(NS+'moss_hart'))try{const tag=e.getTags().find(t=>t.startsWith('northlife:h5_'));if(tag){const h=e.getComponent('minecraft:health').currentValue,old=healthEvidence123.get(tag)??{initial:h,min:h};healthEvidence123.set(tag,{initial:old.initial,min:Math.min(old.min,h)})}}catch{}
 for(const e of es123(NS+'camp_watcher'))try{const f=e.getProperty(NS+'camp_food');if(f>0&&!foodEvidence123.some(v=>v.f===f))foodEvidence123.push({f,loc:e.location,tag:e.getTags()})}catch{}
}
system.runInterval(itemSample123,1);
function state123(){itemSample123();const s=northwoodLifeStatus(),fire=dim().getBlock(q123(233,-53,-280));log('QA123_STATE '+JSON.stringify({tod:world.getTimeOfDay(),tick:system.currentTick,removed:removed123,guards:es123(NS+'camp_watcher').map(e=>({loc:e.location,id:e.id,tag:e.getTags(),hp:e.getComponent('minecraft:health').currentValue,role:e.getProperty(NS+'camp_role'),food:e.getProperty(NS+'camp_food')})),herd:es123(NS+'moss_hart').filter(e=>e.getTags().some(t=>t.startsWith('northlife:h5_'))).map(e=>({loc:e.location,tag:e.getTags(),hp:e.getComponent('minecraft:health').currentValue})),life:s.slots.filter(v=>v.kind==='camp_guard'||v.id.startsWith('h5_')),stats:s.stats,items:[...itemEvidence123.values()],health:[...healthEvidence123],food:foodEvidence123,fire:!fire.permutation.getState('extinguished'),a:a123?{loc:a123.location,hp:a123.getComponent('minecraft:health').currentValue}:null,b:b123?{loc:b123.location,hp:b123.getComponent('minecraft:health').currentValue}:null}))}
system.afterEvents.scriptEventReceive.subscribe(ev=>{if(!isServerEvent(ev)||ev.id!==NS+'qa123')return;system.run(()=>{try{const op=ev.message;
 if(op==='players'){const a=floor123(258,-291)??floor123(257,-290),b=floor123(259,-291)??floor123(258,-290);if(!a||!b)throw Error('safe observer floor');a123=gt123.spawnSimulatedPlayer({...a,dimension:dim()},'QA123A','Survival');b123=gt123.spawnSimulatedPlayer({...b,dimension:dim()},'QA123B','Survival');ground123(a123);ground123(b123);world.setTimeOfDay(3000)}
 if(op==='start')world.setTimeOfDay(6000);
 if(op==='arm_remove')removeMode123=true;
 if(op==='state')state123();
 if(op==='fire_off'||op==='fire_on'){const fire=dim().getBlock(q123(233,-53,-280));if(fire?.typeId!=='minecraft:campfire')throw Error('fire missing');fire.setPermutation(fire.permutation.withState('extinguished',op==='fire_off'))}
 if(op==='remove_actual_drop'){const rows=es123('minecraft:item').filter(e=>e.getTags().some(t=>t.startsWith('campfood:')));if(rows.length!==1)throw Error('expected one actual drop');const e=rows[0];log('QA123_REMOVED_DROP '+JSON.stringify({id:e.id,tag:e.getTags()}));e.remove()}
 if(op==='leave'){a123?.disconnect();b123?.disconnect();a123=b123=null}
}catch(e){log('QA123_ERROR '+e+' '+e.stack)}})});
