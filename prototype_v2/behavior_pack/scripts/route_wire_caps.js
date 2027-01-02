import {world} from '@minecraft/server';
import {ROUTE_WIRE_CAPS as P} from './route_wire_caps_plan.js';
import {exactSite} from './exact_site.js';
import {ridgeKeeperStatus} from './ridge_keeper.js';
import {archiveStatus} from './northwood_archive.js';
import {kayeriStatus} from './kayeri.js';
import {typeAt} from './navigation.js';
import {walkoverExpected,WALKOVER_KEY,CAPS_KEY} from './northwood_walkover_rules.js';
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
 const r=ridgeKeeperStatus(),a=archiveStatus(),k=kayeriStatus(),dim=d();
 return {ridge:r.signal,archive:{physical:a.physical,gate:a.gate,wires:a.wirePower},kayeri:{gate:k.gate,signal:k.signal},wires:P.guards.filter(a=>a[3]==='minecraft:redstone_wire').map(a=>{try{const b=dim.getBlock(pos(a));return {p:a.slice(0,3),type:b?.typeId??null,power:b?.permutation.getState('redstone_signal')??null}}catch{return {p:a.slice(0,3),type:null,power:null}}})}
}
const power=v=>Number.isInteger(v)&&v>=0&&v<=15;
function compatible(){try{const p=physical();return p.ridge?.ready&&power(p.ridge.wire)&&p.archive.physical&&['minecraft:redstone_block','minecraft:stone_bricks'].includes(p.archive.physical.source)&&p.archive.wires.length===7&&p.archive.wires.every(power)&&power(p.kayeri.signal)&&p.wires.length===9&&p.wires.every(w=>w.type==='minecraft:redstone_wire'&&power(w.power))}catch{return false}}
const site=exactSite(P,{key:N+'route.wire.caps.v1',label:'route wire caps',prerequisite:()=>ridgeKeeperStatus().install?.phase==='complete'&&archiveStatus().install?.phase==='complete'&&kayeriStatus().ready,occupied,validate:compatible,batch:16,acceptGuard:(q,t)=>dynamic.has(key(q))&&['minecraft:stone_bricks','minecraft:redstone_block'].includes(t)});
export function routeWireCapsInstall(){return compatible()&&site.install()}
export const routeWireCapsProtected=(q,dim)=>!!q&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function routeWireCapsStatus(){const dim=d();return {...site.status(),covers:P.edits.map(a=>({p:a.slice(0,3),expected:walkoverExpected(world.getDynamicProperty(CAPS_KEY),world.getDynamicProperty(WALKOVER_KEY),a),actual:typeAt(dim,pos(a))})),compatible:compatible(),circuits:physical()}}
