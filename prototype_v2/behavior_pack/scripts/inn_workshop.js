import {world,system} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {INN_WORKSHOP_KEY,INN_WORKSHOP_DIGEST,INN_WORKSHOP_PLAN,INN_WORKSHOP_EDITS,innWorkshopRecord,freshInnWorkshop,innWorkshopCellResult} from './inn_workshop_plan.js';
const init='lanternmap:initialized_v2',dim=()=>world.getDimension('overworld');
let requested=false,health='idle',writes=0,maxBatchMs=0;
const state=()=>innWorkshopRecord(world.getDynamicProperty(INN_WORKSHOP_KEY));
const save=s=>{let raw=JSON.stringify(s);world.setDynamicProperty(INN_WORKSHOP_KEY,raw);return world.getDynamicProperty(INN_WORKSHOP_KEY)===raw};
const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] inn workshop '+s)}};
const columns=new Map(),indices=new Map(INN_WORKSHOP_EDITS.map((c,i)=>[c,i]));
for(const c of INN_WORKSHOP_PLAN){const key=c.x+','+c.z;if(!columns.has(key))columns.set(key,[]);columns.get(key).push(c)}
const col=c=>columns.get(c.x+','+c.z);
function occupied(d){try{const spots=[{x:-12.5,y:71,z:-3.5},{x:12.5,y:71,z:-3.5}];return spots.some(location=>d.getEntities({location,maxDistance:13}).some(e=>e.location.y>=69.5&&e.location.y<77&&INN_WORKSHOP_EDITS.some(c=>Math.abs(e.location.x-(c.x+.5))<.9&&Math.abs(e.location.z-(c.z+.5))<.9&&e.location.y<c.y+1.3&&e.location.y+2.0>c.y)))}catch{return true}}

export function innWorkshopStatus(){const s=state();return {state:s===undefined?{corrupt:true}:s,health,requested,writes,maxBatchMs,edits:INN_WORKSHOP_EDITS.length,cells:INN_WORKSHOP_PLAN.length,digest:INN_WORKSHOP_DIGEST}}
export function innWorkshopInstall(){if(world.getDynamicProperty(init)!==true)return 'uninitialized';const s=state();if(s===undefined)return 'corrupt';if(s?.phase==='ready')return 'ready';requested=true;return 'requested'}
function stop(reason){mark(reason);requested=false}
function work(){if(!requested)return;const started=Date.now();try{let s=state();if(s===undefined){stop('corrupt');return}if(s===null){s=freshInnWorkshop();if(!save(s)){stop('uncertain');return}}const d=dim();if(occupied(d)){stop('occupied');return}
 if(s.phase==='ready'){stop('ready');return}
 if(s.phase==='survey'||s.phase==='verify'){
  const end=Math.min(INN_WORKSHOP_PLAN.length,s.cursor+48);for(let i=s.cursor;i<end;i++){const c=INN_WORKSHOP_PLAN[i],v=innWorkshopCellResult(s,c,typeAt(d,c));if(v!=='ok'){stop(v+' '+s.phase+' '+i);return}}
  const next=end===INN_WORKSHOP_PLAN.length?(s.phase==='survey'?{...s,phase:'build',cursor:0,pending:false}:{...s,phase:'ready',cursor:end,pending:false}):{...s,cursor:end};if(!save(next)){stop('uncertain');return}mark(next.phase);if(next.phase==='ready')requested=false;return
 }
 for(let k=0;k<8;k++){
  if(s.cursor===INN_WORKSHOP_EDITS.length){if(!save({...s,phase:'verify',cursor:0,pending:false})){stop('uncertain');return}mark('verify');return}
  const c=INN_WORKSHOP_EDITS[s.cursor];for(const guard of col(c)){const t=typeAt(d,guard),idx=indices.get(guard);if(t===null){stop('unloaded build '+s.cursor);return}if(guard===c){if(innWorkshopCellResult(s,c,t)!=='ok'){stop('conflict build '+s.cursor);return}}else if(t!==(idx!==undefined&&idx<s.cursor?guard.after:guard.before)){stop('conflict guard '+s.cursor);return}}
  if(!s.pending){s={...s,pending:true};if(!save(s)){stop('uncertain');return}}
  const b=d.getBlock(c);if(!b){stop('unloaded');return}if(b.typeId!==c.after){if(b.typeId!==c.before){stop('conflict write');return}b.setType(c.after);writes++}if(typeAt(d,c)!==c.after){stop('uncertain readback');return}
  s={...s,cursor:s.cursor+1,pending:false};if(!save(s)){stop('uncertain');return}
 }
 }catch(e){stop('fault '+String(e).slice(0,80))}finally{maxBatchMs=Math.max(maxBatchMs,Date.now()-started)}}
system.runInterval(work,4);
