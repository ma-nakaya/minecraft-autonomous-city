import {world,system} from '@minecraft/server';
import {ORCHARD_WORK as P,ORCHARD_WORK_SITE as SITE} from './orchard_work_plan.js';
import {groundTileReady} from './ground_tile.js';
import {exactSite} from './exact_site.js';
import {freshWork,validWork,physicalState,reserveWork,pendingEdit,confirmWork} from './world_director_rules.js';
import {orchardDirectorChoice,orchardDirectorUsed,orchardDirectorStatus} from './director_gate.js';
import {typeAt,bodyClear} from './navigation.js';
const N='lanternmap:',K=N+'orchard_work.v1',dim=()=>world.getDimension('overworld'),pos=q=>({x:q[0],y:q[1],z:q[2]}),at=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const get=d=>q=>typeAt(d,pos(q)),all=[...SITE.edits,...SITE.guards].map(q=>q.slice(0,3)),floors=SITE.guards.filter(q=>q[1]===-57);
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const site=exactSite(SITE,{key:K+'.site',label:'orchard work stock',prerequisite:()=>groundTileReady('springwood_06'),occupied:d=>world.getAllPlayers().length>0||d.getEntities({location:{x:528.5,y:-56,z:120.5},maxDistance:8}).some(e=>all.some(q=>Math.floor(e.location.x)===q[0]&&Math.floor(e.location.z)===q[2]&&Math.abs(e.location.y-q[1])<2))});
export const orchardWorkInstall=site.install;
const read=()=>{const raw=world.getDynamicProperty(K);if(raw===undefined)return undefined;try{const s=JSON.parse(raw);return validWork(s,P)?s:null}catch{return null}};
function save(s){const raw=JSON.stringify(s);world.setDynamicProperty(K,raw);return world.getDynamicProperty(K)===raw}
const floorOk=d=>floors.every(q=>get(d)(q.slice(0,3))===q[3]);
let health='idle',nextCheck=0;const stats={proposals:0,pickups:0,placements:0,blocked:0,maxMs:0};
function mark(s){if(s!==health){health=s;console.log('[lanternmap] orchard work '+s)}}
export function orchardWorkProtected(q,d){return !!q&&over(d)&&(site.ready()||site.read()?.phase==='installing')&&all.some(c=>c[0]===q.x&&c[1]===q.y&&c[2]===q.z)}
function occupied(d,q){const t=at(q);return d.getEntities({location:t,maxDistance:3}).some(e=>{const a=e.location;return Math.abs(a.x-t.x)<.8&&Math.abs(a.z-t.z)<.8&&a.y<q[1]+1&&a.y+1.9>q[1]})}
function confirm(d,s){const n=confirmWork(s,P,get(d));if(!n||!save(n))return null;if(s.carry)stats.placements++;else stats.pickups++;mark(n.cursor===P.units.length?'complete':'ready');return n}
export function orchardWorkTask({worker,stock,visitor,day}){
 if(!site.ready()||!day||worker?.typeId!==N+'orchard_keeper'||stock.carry||stock.pending)return null;
 const d=worker.dimension,t=system.currentTick;let s=read();
 if(s===null){mark('invalid');return null}
 if(s===undefined){
  if(!visitor||stock.stock<4||stock.harvested<4||t<nextCheck)return null;nextCheck=t+40;
  const clear=floorOk(d)&&P.units.every(u=>get(d)(u.target)==='minecraft:air'),supplies=P.units.every(u=>get(d)(u.source)===u.type);
  const facts={id:'orchard-demand:'+t,region:P.region,project:P.id,demand:true,siteClear:clear,stockVerified:supplies,localWorker:'haru',tick:t,day:true};
  const choice=orchardDirectorChoice(facts,stock);if(!choice){mark(clear&&supplies?'waiting director':'proposal blocked');return null}
  s=freshWork(P,{kind:'construction',project:P.id,factId:facts.id},facts,t);if(!s||!save(s)){mark('proposal blocked');return null}
  orchardDirectorUsed(choice);stats.proposals++;mark('accepted '+choice.source+' proposal');
 }
 if(s.cursor>=P.units.length)return null;
 // Do not interrupt fruit work unless a construction material is already in transit.
 if(!s.carry&&!s.pending&&stock.stock<4)return null;
 if(t<nextCheck&&health==='conflict')return null;
 const u=P.units[s.cursor],kind=s.carry?'place':'pickup',stance=s.carry?u.work:u.pickup;
 return {kind,index:s.cursor,target:at(stance),look:at(s.carry?u.target:u.source),carry:s.carry};
}
export function orchardWorkCarry(){const s=read();return s?.carry?1:0}
export function orchardWorkPerform(e,task){
 const now=Date.now();try{
  if(!site.ready()||e?.typeId!==N+'orchard_keeper'||!over(e.dimension)||dist(e.location,task.target)>.17||!bodyClear(e.dimension,task.target))return false;
  const d=e.dimension;let s=read();if(!validWork(s,P)||s.cursor!==task.index||task.kind!==(s.carry?'place':'pickup'))return false;
  const physical=physicalState(s,P,get(d));
  if(!floorOk(d)||physical==='conflict'||physical==='invalid'){stats.blocked++;mark('conflict');nextCheck=system.currentTick+100;return false}
  if(s.pending&&physical==='recoverable')return !!confirm(d,s);
  if(!s.pending){const n=reserveWork(s,P,'haru',task.kind,get(d));if(!n||!save(n))return false;s=n}
  const op=pendingEdit(s,P);if(!op||occupied(d,op.q)){stats.blocked++;mark('occupied');return false}
  const b=d.getBlock(pos(op.q));if(!b||b.typeId!==op.before)return false;
  b.setType(op.after);if(get(d)(op.q)!==op.after)return false;
  try{d.spawnParticle(N+'work_fitting_chip',at(op.q))}catch{}
  return !!confirm(d,s);
 }catch{mark('unavailable');return false}finally{stats.maxMs=Math.max(stats.maxMs,Date.now()-now)}
}
export function orchardWorkRest(){const s=read();if(!s||s.cursor!==P.units.length||!site.ready())return [];try{return physicalState(s,P,get(dim()))==='complete'?[pos(P.units.at(-1).target)]:[]}catch{return []}}
export function orchardWorkStatus(){const s=read();let physical='absent';try{if(s)physical=physicalState(s,P,get(dim()))}catch{physical='unavailable'}return {site:site.status(),state:s??null,physical,health,stats:{...stats},total:P.units.length,director:orchardDirectorStatus()}}

export function orchardWorkDialogue(){const s=read();if(!site.ready())return '';if(!s)return ' あとで南の資材を使って、旅人が休める場所を作りたいな。';return s.cursor===P.units.length?' 南に休憩所を作ったよ。イスで休んでね。':' 今は南の休憩所を作っているよ。資材をひとつずつ運ぶんだ。'}
