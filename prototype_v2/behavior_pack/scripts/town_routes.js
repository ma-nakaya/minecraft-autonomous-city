import {world,system} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {TOWN_ROUTE_KEY,TOWN_ROUTE_DIGEST,TOWN_ROUTE_PLAN,TOWN_ROUTE_EDITS,townRouteRecord,freshTownRoute,townCellResult} from './town_route_plan.js';
const init='lanternmap:initialized_v2',dim=()=>world.getDimension('overworld');
let requested=false,health='idle',writes=0,maxBatchMs=0;
const state=()=>townRouteRecord(world.getDynamicProperty(TOWN_ROUTE_KEY));
const save=s=>{let raw=JSON.stringify(s);world.setDynamicProperty(TOWN_ROUTE_KEY,raw);return world.getDynamicProperty(TOWN_ROUTE_KEY)===raw};
const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] town routes '+s)}};
const columns=new Map(),indices=new Map(TOWN_ROUTE_EDITS.map((c,i)=>[c,i]));
for(const c of TOWN_ROUTE_PLAN){const key=c.x+','+c.z;if(!columns.has(key))columns.set(key,[]);columns.get(key).push(c)}
const col=c=>columns.get(c.x+','+c.z);
function occupied(d){try{const actors=d.getEntities({location:{x:4.5,y:71,z:13.5},maxDistance:28});return actors.some(e=>e.location.y>=69.5&&e.location.y<=75&&TOWN_ROUTE_EDITS.some(c=>Math.abs(e.location.x-(c.x+.5))<1.0&&Math.abs(e.location.z-(c.z+.5))<1.0))}catch{return true}}
export function townRouteStatus(){const s=state();return {state:s===undefined?{corrupt:true}:s,health,requested,writes,maxBatchMs,edits:TOWN_ROUTE_EDITS.length,cells:TOWN_ROUTE_PLAN.length,digest:TOWN_ROUTE_DIGEST}}
export function townRouteInstall(){if(world.getDynamicProperty(init)!==true)return 'uninitialized';const s=state();if(s===undefined)return 'corrupt';if(s?.phase==='ready')return 'ready';requested=true;return 'requested'}
function stop(reason){mark(reason);requested=false}
function work(){if(!requested)return;const started=Date.now();try{let s=state();if(s===undefined){stop('corrupt');return}if(s===null){s=freshTownRoute();if(!save(s)){stop('uncertain');return}}const d=dim();if(occupied(d)){stop('occupied');return}
 if(s.phase==='ready'){stop('ready');return}
 if(s.phase==='survey'||s.phase==='verify'){
  const end=Math.min(TOWN_ROUTE_PLAN.length,s.cursor+48);for(let i=s.cursor;i<end;i++){const c=TOWN_ROUTE_PLAN[i],v=townCellResult(s,c,typeAt(d,c));if(v!=='ok'){stop(v+' '+s.phase+' '+i);return}}
  const next=end===TOWN_ROUTE_PLAN.length?(s.phase==='survey'?{...s,phase:'build',cursor:0,pending:false}:{...s,phase:'ready',cursor:end,pending:false}):{...s,cursor:end};if(!save(next)){stop('uncertain');return}mark(next.phase);if(next.phase==='ready')requested=false;return
 }
 for(let k=0;k<8;k++){
  if(s.cursor===TOWN_ROUTE_EDITS.length){if(!save({...s,phase:'verify',cursor:0,pending:false})){stop('uncertain');return}mark('verify');return}
  const c=TOWN_ROUTE_EDITS[s.cursor];for(const guard of col(c)){const t=typeAt(d,guard),idx=indices.get(guard);if(t===null){stop('unloaded build '+s.cursor);return}if(guard===c){if(townCellResult(s,c,t)!=='ok'){stop('conflict build '+s.cursor);return}}else if(t!==(idx!==undefined&&idx<s.cursor?guard.after:guard.before)){stop('conflict guard '+s.cursor);return}}
  if(!s.pending){s={...s,pending:true};if(!save(s)){stop('uncertain');return}}
  const b=d.getBlock(c);if(!b){stop('unloaded');return}if(b.typeId!==c.after){if(b.typeId!==c.before){stop('conflict write');return}b.setType(c.after);writes++}if(typeAt(d,c)!==c.after){stop('uncertain readback');return}
  s={...s,cursor:s.cursor+1,pending:false};if(!save(s)){stop('uncertain');return}
 }
 }catch(e){stop('fault '+String(e).slice(0,80))}finally{maxBatchMs=Math.max(maxBatchMs,Date.now()-started)}}
system.runInterval(work,4);
