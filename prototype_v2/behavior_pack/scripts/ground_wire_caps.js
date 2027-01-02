import {world} from '@minecraft/server';
import {GROUND_WIRE_CAPS as P} from './ground_wire_caps_plan.js';
import {exactSite} from './exact_site.js';
import {cisternReady,cisternStatus} from './cistern_site.js';
import {workshopReady,workshopStatus} from './east_workshop.js';
import {springPumpStatus} from './spring_pump.js';
import {cartStatus} from './west_cart.js';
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
 const c=cisternStatus(),w=workshopStatus(),s=springPumpStatus(),k=cartStatus(),dim=d();
 return {cistern:{signals:c.signals,dam:c.dam,target:c.target,gate:c.gate,leak:c.leak},workshop:{signals:w.signals,gate:w.gate},pump:s.physical,cart:k.physical,wires:P.guards.filter(a=>a[3]==='minecraft:redstone_wire').map(a=>{try{const b=dim.getBlock(pos(a));return {p:a.slice(0,3),type:b?.typeId??null,power:b?.permutation.getState('redstone_signal')??null}}catch{return {p:a.slice(0,3),type:null,power:null}}})}
}
const power=v=>Number.isInteger(v)&&v>=0&&v<=15;
function compatible(){try{const p=physical();return p.cistern.signals?.length===2&&p.cistern.signals.every(v=>v&&typeof v.on==='boolean'&&power(v.power))&&p.workshop.signals&&p.workshop.signals.wire.every(power)&&p.pump?.piston==='minecraft:piston'&&p.pump.sealed&&p.pump.wires.every(power)&&p.cart?.piston==='minecraft:piston'&&power(p.cart.signal)&&power(p.cart.signal2)&&p.wires.length===12&&p.wires.every(w=>w.type==='minecraft:redstone_wire'&&power(w.power))}catch{return false}}
const site=exactSite(P,{key:N+'ground.wire.caps.v1',label:'ground wire caps',prerequisite:()=>cisternReady()&&workshopReady()&&springPumpStatus().install?.phase==='complete'&&cartStatus().install?.phase==='complete',occupied,validate:compatible,batch:16,acceptGuard:(q,t)=>dynamic.has(key(q))&&['minecraft:stone_bricks','minecraft:redstone_block'].includes(t)});
export function groundWireCapsInstall(){return compatible()&&site.install()}
export const groundWireCapsProtected=(q,dim)=>!!q&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function groundWireCapsStatus(){const dim=d();return {...site.status(),covers:P.edits.map(a=>({p:a.slice(0,3),expected:a[4],actual:typeAt(dim,pos(a))})),compatible:compatible(),circuits:physical()}}
