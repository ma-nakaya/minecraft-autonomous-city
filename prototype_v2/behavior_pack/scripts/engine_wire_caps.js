import {world} from '@minecraft/server';
import {ENGINE_WIRE_CAPS as P} from './engine_wire_caps_plan.js';
import {exactSite} from './exact_site.js';
import {hollowRelayStatus} from './hollow_relay.js';
import {hollowEncounterStatus} from './hollow_encounter.js';
import {finalStatus} from './final_encounter.js';
import {typeAt} from './navigation.js';
const N='lanternmap:',pos=a=>({x:a[0],y:a[1],z:a[2]}),key=a=>a.slice(0,3).join(','),cells=new Set(P.edits.map(key)),dynamic=new Set(P.dynamicSources.map(key)),d=()=>world.getDimension('overworld');
function occupied(dim){
 if(world.getAllPlayers().length)return true;
 for(const a of P.edits){
  const p=pos(a);
  if(dim.getEntities({location:{x:p.x+.5,y:p.y-.5,z:p.z+.5},maxDistance:2}).some(e=>{const q=e.location;return q.x+.45>p.x&&q.x-.45<p.x+1&&q.z+.45>p.z&&q.z-.45<p.z+1&&q.y+1.9>p.y-1&&q.y<p.y+1}))return true;
 }
 return false;
}
function physical(){
 const h=hollowRelayStatus(),e=hollowEncounterStatus(),f=finalStatus(),dim=d();
 return {hollow:{physical:h.physical,gate:h.gate,encounter:e.physical},final:{physical:f.physical,gate:f.gate},wires:P.guards.filter(a=>a[3]==='minecraft:redstone_wire').map(a=>{try{const b=dim.getBlock(pos(a));return {p:a.slice(0,3),type:b?.typeId??null,power:b?.permutation.getState('redstone_signal')??null}}catch{return {p:a.slice(0,3),type:null,power:null}}})}
}
const power=v=>Number.isInteger(v)&&v>=0&&v<=15;
function compatible(){try{const p=physical(),h=p.hollow.physical,f=p.final.physical;return h&&p.hollow.encounter?.device&&power(h.wire)&&power(h.plateWire)&&f&&power(f.plate.plateWire)&&f.signals.length===5&&f.signals.every(v=>power(v.wire))&&p.wires.length===8&&p.wires.every(w=>w.type==='minecraft:redstone_wire'&&power(w.power))}catch{return false}}
const site=exactSite(P,{key:N+'engine.wire.caps.v1',label:'engine wire caps',prerequisite:()=>hollowRelayStatus().ready&&hollowEncounterStatus().ready&&finalStatus().ready,occupied,validate:compatible,batch:16,acceptGuard:(q,t)=>dynamic.has(key(q))&&t==='minecraft:redstone_block'});
export function engineWireCapsInstall(){return compatible()&&site.install()}
export const engineWireCapsProtected=(q,dim)=>!!q&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function engineWireCapsStatus(){const dim=d();return {...site.status(),covers:P.edits.map(a=>({p:a.slice(0,3),expected:a[4],actual:typeAt(dim,pos(a))})),compatible:compatible(),circuits:physical()}}
