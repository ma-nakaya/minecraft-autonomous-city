import {world,system} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {MARKET_FACILITY_KEY,MARKET_FACILITY_DIGEST,MARKET_FACILITY_PLAN,MARKET_FACILITY_EDITS,marketFacilityRecord,freshMarketFacility,marketCellResult} from './market_facility_plan.js';
const init='lanternmap:initialized_v2',dim=()=>world.getDimension('overworld');
let requested=false,health='idle',writes=0,maxBatchMs=0;
const state=()=>marketFacilityRecord(world.getDynamicProperty(MARKET_FACILITY_KEY));
const save=s=>{let raw=JSON.stringify(s);world.setDynamicProperty(MARKET_FACILITY_KEY,raw);return world.getDynamicProperty(MARKET_FACILITY_KEY)===raw};
const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] market facility '+s)}};
const columns=new Map(),indices=new Map(MARKET_FACILITY_EDITS.map((c,i)=>[c,i]));
for(const c of MARKET_FACILITY_PLAN){const key=c.x+','+c.z;if(!columns.has(key))columns.set(key,[]);columns.get(key).push(c)}
const col=c=>columns.get(c.x+','+c.z);
function occupied(d){try{const spots=[{x:-14.5,y:71,z:3.5},{x:93.5,y:71,z:22.5}];return spots.some(location=>d.getEntities({location,maxDistance:13}).some(e=>e.location.y>=69.5&&e.location.y<77&&MARKET_FACILITY_EDITS.some(c=>Math.abs(e.location.x-(c.x+.5))<.9&&Math.abs(e.location.z-(c.z+.5))<.9&&e.location.y<c.y+1.3&&e.location.y+2.0>c.y)))}catch{return true}}

export function marketFacilityStatus(){const s=state();return {state:s===undefined?{corrupt:true}:s,health,requested,writes,maxBatchMs,edits:MARKET_FACILITY_EDITS.length,cells:MARKET_FACILITY_PLAN.length,digest:MARKET_FACILITY_DIGEST}}
export function marketFacilityInstall(){if(world.getDynamicProperty(init)!==true)return 'uninitialized';const s=state();if(s===undefined)return 'corrupt';if(s?.phase==='ready')return 'ready';requested=true;return 'requested'}
function stop(reason){mark(reason);requested=false}
function work(){if(!requested)return;const started=Date.now();try{let s=state();if(s===undefined){stop('corrupt');return}if(s===null){s=freshMarketFacility();if(!save(s)){stop('uncertain');return}}const d=dim();if(occupied(d)){stop('occupied');return}
 if(s.phase==='ready'){stop('ready');return}
 if(s.phase==='survey'||s.phase==='verify'){
  const end=Math.min(MARKET_FACILITY_PLAN.length,s.cursor+48);for(let i=s.cursor;i<end;i++){const c=MARKET_FACILITY_PLAN[i],v=marketCellResult(s,c,typeAt(d,c));if(v!=='ok'){stop(v+' '+s.phase+' '+i);return}}
  const next=end===MARKET_FACILITY_PLAN.length?(s.phase==='survey'?{...s,phase:'build',cursor:0,pending:false}:{...s,phase:'ready',cursor:end,pending:false}):{...s,cursor:end};if(!save(next)){stop('uncertain');return}mark(next.phase);if(next.phase==='ready')requested=false;return
 }
 for(let k=0;k<8;k++){
  if(s.cursor===MARKET_FACILITY_EDITS.length){if(!save({...s,phase:'verify',cursor:0,pending:false})){stop('uncertain');return}mark('verify');return}
  const c=MARKET_FACILITY_EDITS[s.cursor];for(const guard of col(c)){const t=typeAt(d,guard),idx=indices.get(guard);if(t===null){stop('unloaded build '+s.cursor);return}if(guard===c){if(marketCellResult(s,c,t)!=='ok'){stop('conflict build '+s.cursor);return}}else if(t!==(idx!==undefined&&idx<s.cursor?guard.after:guard.before)){stop('conflict guard '+s.cursor);return}}
  if(!s.pending){s={...s,pending:true};if(!save(s)){stop('uncertain');return}}
  const b=d.getBlock(c);if(!b){stop('unloaded');return}if(b.typeId!==c.after){if(b.typeId!==c.before){stop('conflict write');return}b.setType(c.after);writes++}if(typeAt(d,c)!==c.after){stop('uncertain readback');return}
  s={...s,cursor:s.cursor+1,pending:false};if(!save(s)){stop('uncertain');return}
 }
 }catch(e){stop('fault '+String(e).slice(0,80))}finally{maxBatchMs=Math.max(maxBatchMs,Date.now()-started)}}
system.runInterval(work,4);
