import {world,system} from '@minecraft/server';
import {typeAt} from './navigation.js';
import {MERCHANT_BUILD_PLAN as MARKET_FACILITY_PLAN,MERCHANT_BUILD_DIGEST as MARKET_FACILITY_DIGEST} from './merchant_build_plan.js';
const MARKET_FACILITY_KEY='lanternmap:merchant.build.v1',MARKET_FACILITY_EDITS=Object.freeze(MARKET_FACILITY_PLAN.filter(c=>c.before!==c.after));
function marketFacilityRecord(raw){if(raw===undefined)return null;try{const s=JSON.parse(raw);if(s.v!==1||s.digest!==MARKET_FACILITY_DIGEST||!['survey','build','verify','ready'].includes(s.phase)||!Number.isInteger(s.cursor)||s.cursor<0||typeof s.pending!=='boolean')return undefined;const max=s.phase==='build'?MARKET_FACILITY_EDITS.length:MARKET_FACILITY_PLAN.length;if(s.cursor>max||s.pending&&(s.phase!=='build'||s.cursor===max)||s.phase==='ready'&&s.cursor!==max)return undefined;return s}catch{return undefined}}
const freshMarketFacility=()=>({v:1,digest:MARKET_FACILITY_DIGEST,phase:'survey',cursor:0,pending:false});
function marketCellResult(s,c,t){if(t===null||t===undefined)return 'unloaded';if(s.phase==='survey')return t===c.before?'ok':'conflict';if(s.phase==='verify'||s.phase==='ready')return t===c.after?'ok':'conflict';return t===c.before||s.pending&&t===c.after?'ok':'conflict'}
const init='lanternmap:initialized_v2',dim=()=>world.getDimension('overworld');
let requested=false,health='idle',writes=0,maxBatchMs=0;
const state=()=>marketFacilityRecord(world.getDynamicProperty(MARKET_FACILITY_KEY));
const save=s=>{let raw=JSON.stringify(s);world.setDynamicProperty(MARKET_FACILITY_KEY,raw);return world.getDynamicProperty(MARKET_FACILITY_KEY)===raw};
const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] merchant build '+s)}};
const columns=new Map(),indices=new Map(MARKET_FACILITY_EDITS.map((c,i)=>[c,i]));
for(const c of MARKET_FACILITY_PLAN){const key=c.x+','+c.z;if(!columns.has(key))columns.set(key,[]);columns.get(key).push(c)}
const col=c=>columns.get(c.x+','+c.z);
function occupants(d){
 try{
  const spots=[{x:-5.5,y:71,z:-19.5},{x:.5,y:71,z:-19.5}],found=new Map();
  for(const location of spots)for(const e of d.getEntities({location,maxDistance:13})){
   const p=e.location,c=MARKET_FACILITY_EDITS.find(c=>Math.abs(p.x-(c.x+.5))<.9&&Math.abs(p.z-(c.z+.5))<.9&&p.y<c.y+1.3&&p.y+2.0>c.y);
   if(p.y>=69.5&&p.y<77&&c)found.set(e.id,{type:e.typeId,pos:p,cell:{x:c.x,y:c.y,z:c.z}})
  }return [...found.values()]
 }catch(e){return [{error:String(e).slice(0,100)}]}
}
function occupied(d){return occupants(d).length!==0}


export function merchantBuildStatus(){const s=state();return {state:s===undefined?{corrupt:true}:s,health,requested,writes,maxBatchMs,occupants:health==='occupied'?occupants(dim()):[],edits:MARKET_FACILITY_EDITS.length,cells:MARKET_FACILITY_PLAN.length,digest:MARKET_FACILITY_DIGEST}}
export function merchantBuildInstall(){if(world.getDynamicProperty(init)!==true)return 'uninitialized';const s=state();if(s===undefined)return 'corrupt';if(s?.phase==='ready')return 'ready';requested=true;return 'requested'}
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

export function merchantBuildReady(){return state()?.phase==='ready'}
