import {world,system} from '@minecraft/server';
import {brain} from './brain_client.js';
import {narratorSnapshot,narratorRead,narratorBegin,narratorResolve,narratorCanOffer,narratorOffered,narratorExpire} from './narrator_rules.js';
const K='lanternmap:spring_narrator.v1';
const stats={requests:0,polls:0,models:0,fixtures:0,fallbacks:0,deferred:0,offered:0,expired:0,errors:0};
const read=()=>narratorRead(world.getDynamicProperty(K));
function save(s){if(!s)return false;const raw=JSON.stringify(s);if(!narratorRead(raw))return false;world.setDynamicProperty(K,raw);return world.getDynamicProperty(K)===raw}
let busy=null;
function resolve(a,response){
 const s=read();if(s?.active?.id!==a.id||s.active.phase!=='pending')return;
 const next=narratorResolve(s,response,Date.now());if(!next||!save(next))return;
 const source=next.active?.source??next.last?.source;
 if(source==='model')stats.models++;else if(source==='fixture')stats.fixtures++;else stats.fallbacks++;
 if(!next.active&&next.last?.outcome==='deferred')stats.deferred++;
 console.log('[lanternmap] spring narrator '+(next.active?.phase??next.last?.outcome)+' '+source)
}
system.runInterval(()=>{try{
 const s=read(),a=s?.active;if(!a)return;
 if(a.phase==='approved'){const next=narratorExpire(s,Date.now());if(next&&save(next))stats.expired++;return}
 if(busy)return;if(Date.now()>=a.deadline+10000){resolve(a,null);return}
 busy=a.id;stats.polls++;
 brain.poll(a.id).then(response=>system.run(()=>{if(busy===a.id)busy=null;resolve(a,response)})).catch(()=>system.run(()=>{if(busy===a.id)busy=null;stats.errors++;if(Date.now()>=a.deadline)resolve(a,null)}));
}catch{stats.errors++}},40);
export const narratorActive=()=>read()?.active??null;
export function narratorAsk(who,gen,f){
 const snapshot=narratorSnapshot(f);if(!snapshot)return false;
 const next=narratorBegin(read(),who,gen,f,Date.now());if(!next||!save(next))return false;
 const a=next.active;busy=a.id;stats.requests++;
 // Only the bounded snapshot goes to the model, never the local who field.
 brain.submit(a.id,snapshot,a.deadline).then(()=>system.run(()=>{if(busy===a.id)busy=null})).catch(()=>system.run(()=>{if(busy===a.id)busy=null;stats.errors++}));return true;
}
export function narratorCanDeliver(who,gen,f){return narratorCanOffer(read(),who,gen,f,Date.now())}
export function narratorDeliver(who,gen,f){
 const next=narratorOffered(read(),who,gen,f,Date.now());if(!next||!save(next))return null;
 stats.offered++;console.log('[lanternmap] spring narrator offered '+next.last.beat+' '+next.last.source);return next.last.beat
}
export function narratorStatus(){
 const s=read(),a=s?.active;
 return {active:a?{id:a.id,beat:a.beat,phase:a.phase,source:a.source}:null,last:s?.last??null,records:s?.entries.length??0,health:s===null?'invalid':busy?'requesting':'idle',stats:{...stats}}
}
