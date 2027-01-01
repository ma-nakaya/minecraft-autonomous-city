import {world,system,BlockPermutation} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {exactRecord,startExact,allowedBefore} from './exact_site_rules.js';
export function exactSite(plan,{key,label,prerequisite=()=>true,occupied,validate=()=>true,batch=22,acceptBefore=()=>false,acceptGuard=()=>false}){
 const coords=q=>({x:q[0],y:q[1],z:q[2]}),id=q=>q.slice(0,3).join(','),dim=()=>world.getDimension('overworld');
 const read=()=>exactRecord(world.getDynamicProperty(key),plan),ready=()=>read()?.phase==='complete';
 const save=s=>{const raw=JSON.stringify(s);world.setDynamicProperty(key,raw);return world.getDynamicProperty(key)===raw};
 const type=(d,q)=>typeAt(d,coords(q));
 const before=(d,q)=>{const t=type(d,q);return acceptBefore(q,t)?q[3]:t};
 const guardOk=(d,q)=>{const t=type(d,q);return t===q[3]||acceptGuard(q,t)};

 function after(d,q){const b=d.getBlock(coords(q));return !!b&&b.typeId===q[4]&&(!q[5]||Object.entries(q[5]).every(([k,v])=>b.permutation.getState(k)===v))}
 function write(d,q){const b=d.getBlock(coords(q));if(!b)return false;if(q[5])b.setPermutation(BlockPermutation.resolve(q[4],q[5]));else b.setType(q[4]);return after(d,q)}
 let task=null,health='idle',writes=0,maxMs=0;
 const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] '+label+' '+s)}};
 function install(){if(!prerequisite()||task||occupied(dim()))return false;const s=read();if(s===undefined){mark('corrupt');return false}if(s?.phase==='complete')return true;task={phase:'survey',i:0,record:s};mark('survey');return true}
 system.runInterval(()=>{if(!task)return;const d=dim(),start=Date.now();try{
  if(occupied(d)){task=null;mark('occupied');return}
  for(let n=0;n<batch&&task&&Date.now()-start<7;n++){
   const i=task.i;
   if(task.phase==='survey'){
    if(i<plan.guards.length){const q=plan.guards[i];if(!guardOk(d,q))throw Error('guard conflict '+id(q));task.i++;continue}
    const j=i-plan.guards.length;if(j>=plan.edits.length){const s=task.record??startExact(plan);if(!task.record&&!save(s))throw Error('reserve');task={phase:'write',i:s.cursor,record:s};mark('write');continue}
    const q=plan.edits[j];if(!allowedBefore(task.record,j,q,before(d,q))||task.record&&j<task.record.cursor&&!after(d,q))throw Error('survey conflict '+id(q));task.i++;continue
   }
   if(task.phase==='write'){
    const s=read();if(!s||s.phase!=='installing'||s.cursor!==i)throw Error('ledger cursor');
    if(i>=plan.edits.length){task={phase:'verify',i:0,record:s};mark('verify');continue}
    const q=plan.edits[i];if(!allowedBefore(s,i,q,before(d,q)))throw Error('write conflict '+id(q));
    if(!after(d,q)){if(!write(d,q))throw Error('write readback '+id(q));writes++}
    if(!save({...s,cursor:i+1}))throw Error('cursor save');task.i++;continue
   }
   if(i<plan.edits.length){if(!after(d,plan.edits[i]))throw Error('verify edit '+i);task.i++;continue}
   const guard=plan.guards[i-plan.edits.length];if(guard){if(!guardOk(d,guard))throw Error('verify guard '+id(guard));task.i++;continue}
   if(!validate(d))throw Error('site validation');const s=read();if(!save({...s,phase:'complete'}))throw Error('complete save');task=null;mark('complete');return
  }
 }catch(e){task=null;mark('blocked '+String(e).slice(0,90))}finally{maxMs=Math.max(maxMs,Date.now()-start)}},4);
 return {install,ready,read,status:()=>({install:read()===undefined?'corrupt':read(),health,writes,maxMs,digest:plan.digest})};
}
