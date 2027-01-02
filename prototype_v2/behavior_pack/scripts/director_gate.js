import {world,system} from '@minecraft/server';
import {brain} from './brain_client.js';
import {directorSnapshot,directorRecord,directorBegin,directorResolve,directorCanUse,directorUsed} from './director_request_rules.js';
const K='lanternmap:orchard_director.v1';
const stats={requests:0,polls:0,models:0,fixtures:0,fallbacks:0,deferred:0,errors:0,used:0};
const read=()=>directorRecord(world.getDynamicProperty(K));
function save(s){if(!s)return false;const raw=JSON.stringify(s);world.setDynamicProperty(K,raw);return world.getDynamicProperty(K)===raw}
let busy=null;
function resolve(a,response){
 const current=read(),now=Date.now();
 if(current?.phase!=='pending'||current.id!==a.id)return;
 const next=directorResolve(current,response,now);
 if(!next||!save(next))return;
 if(next.source==='model')stats.models++;else if(next.source==='fixture')stats.fixtures++;else stats.fallbacks++;
 if(next.phase==='deferred')stats.deferred++;
 console.log('[lanternmap] director '+next.phase+' '+next.source);
}
function poll(){
 const a=read();if(a?.phase!=='pending'||busy)return;
 if(Date.now()>=a.deadline+10000){resolve(a,null);return}
 busy=a.id;stats.polls++;
 // On restart only poll the reserved ID; never re-submit an uncertain paid request.
 brain.poll(a.id).then(response=>system.run(()=>{if(busy===a.id)busy=null;resolve(a,response)})).catch(()=>system.run(()=>{if(busy===a.id)busy=null;stats.errors++;if(Date.now()>=a.deadline)resolve(a,null)}));
}
system.runInterval(()=>{try{poll()}catch{stats.errors++}},40);
export function orchardDirectorChoice(facts,stock){
 const snapshot=directorSnapshot(facts,stock);if(!snapshot)return null;
 const old=read(),now=Date.now();
 if(directorCanUse(old,snapshot,now))return {id:old.id,source:old.source};
 const a=directorBegin(old,snapshot,now);if(!a||!save(a))return null;
 // Durable reserve first. No user strings or arbitrary coordinates in the snapshot.
 busy=a.id;stats.requests++;
 brain.submit(a.id,snapshot,a.deadline).then(()=>system.run(()=>{if(busy===a.id)busy=null})).catch(()=>system.run(()=>{if(busy===a.id)busy=null;stats.errors++}));
 return null;
}
export function orchardDirectorUsed(choice){
 const a=read();if(a?.id!==choice?.id||a.source!==choice.source)return false;
 if(!save(directorUsed(a)))return false;stats.used++;return true;
}
export function orchardDirectorStatus(){return {attempt:read()??null,health:read()===null?'invalid':busy?'requesting':'idle',stats:{...stats}}}
