import {world,system,BlockPermutation} from '@minecraft/server';
import {BASIN_PLAN as P,BASIN_SHA as SHA} from './sky_basin_plan.js';
import {basinRecord,initialBasin,canEdit,basinDiscovery,wet} from './sky_basin_rules.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
import {tradeOwner as owner} from './trade_inventory.js';
const N='lanternmap:',KEY=N+'sky.basin.install.v1',DISC=N+'sky.basin.discovery.v1.',dim=()=>world.getDimension('overworld');
const pos=a=>({x:a[0],y:a[1],z:a[2]}),key=a=>a.slice(0,3).join(','),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2];
const read=()=>basinRecord(world.getDynamicProperty(KEY)),ready=()=>read()?.phase==='complete';
const save=(k,s)=>{const raw=JSON.stringify(s);world.setDynamicProperty(k,raw);return world.getDynamicProperty(k)===raw};
export const basinReady=ready;
const cells=new Set(P.edits.map(key)),water=new Set(P.water.map(key)),guardmap=new Map(P.guards.map(q=>[key(q),q[3]]));
let task=null,health='idle',writes=0,maxMs=0;
const mark=s=>{if(s!==health){health=s;console.log('[lanternmap] sky basin '+s)}};
function occupied(d){if(world.getAllPlayers().length)return true;return d.getEntities({location:{x:42,y:61,z:10},maxDistance:32}).some(e=>{const p=e.location;for(let dy of [-1,0,1,2])if(cells.has([Math.floor(p.x),Math.floor(p.y+dy),Math.floor(p.z)].join(',')))return true;return false})}
function after(d,q){const b=d.getBlock(pos(q));if(!b||b.typeId!==q[4])return false;return !q[5]||Object.entries(q[5]).every(([k,v])=>b.permutation.getState(k)===v)}
function type(d,q){return typeAt(d,pos(q))}
function write(d,q){const b=d.getBlock(pos(q));if(!b)return false;if(q[5])b.setPermutation(BlockPermutation.resolve(q[4],q[5]));else if(q[4]==='minecraft:water')b.setPermutation(BlockPermutation.resolve('minecraft:water',{liquid_depth:0}));else b.setType(q[4]);return after(d,q)}
function dry(d){for(let x=45;x<=50;x++)for(let z=-3;z<=3;z++)for(let y=51;y<=53;y++){const q=[x,y,z];const t=type(d,q);if(t===null||!water.has(key(q))&&wet(t))return false}return true}
export function basinInstall(){if(task||occupied(dim()))return false;const s=read();if(s===undefined){mark('corrupt');return false}if(s?.phase==='complete')return true;task={phase:'survey',i:0,record:s};mark('survey');return true}
system.runInterval(()=>{if(!task)return;const d=dim(),start=Date.now();try{
 if(occupied(d)){task=null;mark('occupied');return}
 for(let k=0;k<22&&task&&Date.now()-start<7;k++){
  const i=task.i;
  if(task.phase==='survey'){
   if(i<P.guards.length){const q=P.guards[i],t=type(d,q);if(t!==q[3])throw Error(t===null?'unloaded':'guard conflict '+key(q));task.i++;continue}
   const n=i-P.guards.length;
   if(n>=P.edits.length){const s=task.record??initialBasin();if(!task.record&&!save(KEY,s))throw Error('reserve');task={phase:'write',i:s.cursor,record:s};mark('write');continue}
   const q=P.edits[n],t=type(d,q);if(!canEdit(task.record,n,t)||task.record&&n<task.record.cursor&&!after(d,q))throw Error(t===null?'unloaded':'edit conflict '+key(q));task.i++;continue
  }
  if(task.phase==='write'){
   const s=read();if(!s||s.phase!=='installing'||s.cursor!==i)throw Error('cursor');
   if(i>=P.edits.length){task={phase:'verify',i:0,record:s};mark('verify');continue}
   const q=P.edits[i],t=type(d,q);if(!canEdit(s,i,t))throw Error('write conflict '+key(q));
   if(!after(d,q)){if(!write(d,q))throw Error('readback '+key(q));writes++}
   if(!save(KEY,{...s,cursor:i+1}))throw Error('cursor save');task.i++;continue
  }
  if(i<P.edits.length){if(!after(d,P.edits[i]))throw Error('verify edit '+i);task.i++;continue}
  const q=P.guards[i-P.edits.length];if(q){if(type(d,q)!==q[3])throw Error('verify guard '+key(q));task.i++;continue}
  if(!dry(d))throw Error('water leak');const s=read();if(!save(KEY,{...s,phase:'complete'}))throw Error('save complete');task=null;mark('complete');return
 }
}catch(e){task=null;mark('blocked '+String(e).slice(0,90))}finally{maxMs=Math.max(maxMs,Date.now()-start)}},4);
export function basinBlock(b){return !!b&&ready()&&b.dimension.id===dim().id&&((same(b,P.clue)&&b.typeId===N+'survey_tag')||(same(b,P.console)&&b.typeId===N+'utility_valve'))}
export function basinProtected(b){return !!b&&ready()&&b.dimension.id===dim().id&&cells.has(key([b.location.x,b.location.y,b.location.z]))}
export function basinTap(p,b){if(!basinBlock(b)||!visibleBlock(p,b.location,.35,4))return false;
 if(same(b,P.console)){sendReadable(p,'集水場：屋根や街道から集めた水を貯める場所。奥の坑道への配管は止まっている。');return true}
 const who=owner(p),k=DISC+encodeURIComponent(who);const s=basinDiscovery(world.getDynamicProperty(k),who);if(!s){sendReadable(p,'調査記録を確認できない。');return true}
 if(!s.found&&!save(k,{...s,found:true})){sendReadable(p,'記録を保存できない。');return true}
 sendReadable(p,'【旧集水場】雨水を集める設備の記録。岩壁の奥にも作業場が続いていたようだ。');return true
}
export function basinCue(p){if(!ready()||p.location.y>72||p.location.y<49)return null;for(const [q,label] of [[P.clue,'集水場の記録'],[P.console,'集水場の設備']]){const pt=pos(q);if(Math.hypot(p.location.x-pt.x-.5,p.location.y-pt.y-.5,p.location.z-pt.z-.5)<4&&visibleBlock(p,pt,.35,4))return label+'：タップ'}return null}
export function basinSummary(p){try{if(!ready())return '';const who=owner(p),s=basinDiscovery(world.getDynamicProperty(DISC+encodeURIComponent(who)),who);return s?.found?'\n天空の谷：旧集水場の記録を発見。':'\n天空の谷：南の橋から石段を降り、古い集水場を探せる。'}catch{return ''}}
export function basinStatus(){const d=dim();return {install:read()===undefined?'corrupt':read(),health,writes,maxMs,digest:SHA,stairs:P.steps.filter(q=>{try{return type(d,q)==='minecraft:stone_brick_stairs'&&d.getBlock(pos(q)).permutation.getState('weirdo_direction')===2}catch{return false}}).length,water:P.water.filter(q=>wet(type(d,q))).length,dry:ready()?dry(d):null}}
