import {world,system} from '@minecraft/server';
import {EAST_WORKSHOP_PLAN as P} from './east_workshop_plan.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
import {visibleBlock} from './investigation.js';
import {sendReadable} from './display_ja.js';
const N='lanternmap:',A='minecraft:air',M=N+'metal',KEY=N+'east.workshop.gate.v1',INSTALL=N+'east.workshop.install.v1',dim=()=>world.getDimension('overworld');
const pos=q=>({x:q[0],y:q[1],z:q[2]}),same=(b,q)=>b?.location?.x===q[0]&&b.location.y===q[1]&&b.location.z===q[2],over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const cells=new Set(P.edits.map(q=>q.slice(0,3).join(','))),center=pos([455,-51,106]),type=(d,q)=>typeAt(d,pos(q));
const gate=d=>P.gate.map(q=>type(d,q));
function signals(d){try{
 const l=d.getBlock(pos(P.lever)),p=d.getBlock(pos(P.plate)),w=P.wires.map(q=>d.getBlock(pos(q)));
 if(l?.typeId!=='minecraft:lever'||p?.typeId!=='minecraft:stone_pressure_plate'||w.some(b=>b?.typeId!=='minecraft:redstone_wire'))return null;
 const lever=l.permutation.getState('open_bit'),plate=p.permutation.getState('redstone_signal'),wire=w.map(b=>b.permutation.getState('redstone_signal'));
 if(typeof lever!=='boolean'||![plate,...wire].every(v=>Number.isInteger(v)&&v>=0&&v<=15))return null;
 return {lever,plate,wire};
 }catch{return null}}
function holder(d){const q=pos(P.plate);
 return world.getAllPlayers().find(p=>over(p.dimension)&&Math.abs(p.location.x-q.x-.5)<=.32&&Math.abs(p.location.z-q.z-.5)<=.32&&p.location.y>=q.y-.08&&p.location.y<=q.y+.24&&p.isOnGround===true)??null;
}
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:center,maxDistance:20}).some(e=>[-1,0,1,2].some(i=>cells.has([Math.floor(e.location.x),Math.floor(e.location.y+i),Math.floor(e.location.z)].join(','))));
const site=exactSite(P,{key:INSTALL,label:'east workshop',occupied,validate:d=>gate(d).every(v=>v===M)&&(()=>{const v=signals(d);return v?.lever===false&&v.plate===0&&v.wire.every(x=>x===0)})()});
export const workshopInstall=site.install,workshopReady=site.ready;
function read(){const raw=world.getDynamicProperty(KEY);if(raw===undefined)return 'closed';return ['opening','open'].includes(raw)?raw:null}
function save(s){world.setDynamicProperty(KEY,s);return world.getDynamicProperty(KEY)===s}
let health='idle';
function mark(s){if(s!==health){health=s;console.log('[lanternmap] east workshop '+s)}}
function nearby(p,r=14){return over(p.dimension)&&Math.hypot(p.location.x-center.x,p.location.y-center.y,p.location.z-center.z)<r}
function update(){
 const d=dim(),s=read(),g=gate(d);if(!s)return mark('corrupt');if(g.includes(null))return mark('unloaded');if(s==='open')return mark(g.every(v=>v===A)?'open':'open geometry mismatch');
 if(!g.every(t=>t===M||s==='opening'&&t===A))return mark('gate conflict');
 if(s==='closed'){
  const ss=signals(d);if(!ss)return mark('signal unavailable');
  if(!ss.lever||ss.wire[0]<=0)return mark('waiting for power lever');
  if(!holder(d))return mark('waiting for grounded player on plate');
  if(!save('opening'))return mark('reserve failed');
 }
 // A durable opening receipt exists only after actual lever/wire power and a grounded player on the floor sensor agree.
 // Native plate signal is reported separately; simulated players may not energize it.
 // Finish this one-way operation even if the plate is released during recovery.
 for(const q of P.gate){const b=d.getBlock(pos(q));if(!b||![M,A].includes(b.typeId))return mark('block unavailable');if(b.typeId===M){b.setType(A);if(type(d,q)!==A)return mark('write not verified')}}
 if(gate(d).every(t=>t===A)&&save('open'))mark('open');
}
system.runInterval(()=>{if(site.ready()&&world.getAllPlayers().some(p=>nearby(p)))try{update()}catch(e){mark('check failed '+String(e).slice(0,60))}},8);
export function workshopLeverBlock(b){return site.ready()&&over(b?.dimension)&&b.typeId==='minecraft:lever'&&same(b,P.lever)}
export function workshopBlock(b){return workshopLeverBlock(b)||site.ready()&&over(b?.dimension)&&(b.typeId===N+'survey_tag'&&same(b,P.clue)||b.typeId===N+'cistern_intake'&&same(b,P.panel))}
export function workshopTap(p,b){if(!workshopBlock(b)||!visibleBlock(p,b.location,.35,4))return false;if(workshopLeverBlock(b)||same(b,P.panel)){const l=p.dimension.getBlock(pos(P.lever)),on=l?.permutation.getState('open_bit');if(l?.typeId!=='minecraft:lever'||typeof on!=='boolean')return false;l.setPermutation(l.permutation.withState('open_bit',!on));return l.permutation.getState('open_bit')===!on}sendReadable(p,'古い荷物工房。入口側の操作盤をタップして電気を通し、反対側の石の床スイッチに乗ると倉の扉が開く。');return true}
export function workshopProtected(b){return site.ready()&&over(b?.dimension)&&(cells.has([b.location.x,b.location.y,b.location.z].join(','))||workshopPlaceProtected(b.location,b.dimension))}
export function workshopPlaceProtected(q,d){return site.ready()&&over(d)&&q.x>=449&&q.x<=460&&q.y>=-53&&q.y<=-46&&q.z>=101&&q.z<=112}
export function workshopCue(p){if(!site.ready()||!nearby(p,11))return null;if(visibleBlock(p,pos(P.panel),.35,3))return '電源の操作盤：タップ';if(visibleBlock(p,pos(P.clue),.35,4))return '古い工房：記録をタップ';if(nearby(p,6)&&read()!=='open'){const s=signals(p.dimension);return s?.lever&&s.wire[0]>0?'倉の扉：反対側の石の床スイッチに乗る':'倉の扉：操作盤をタップ'};return null}
export function workshopStatus(){return {...site.status(),gate:gate(dim()),signals:signals(dim()),holder:holder(dim())!==null,phase:read(),gateHealth:health}}
