import {world} from '@minecraft/server';
import {TOWA_WIRE_CAPS as P} from './towa_wire_caps_plan.js';
import {exactSite} from './exact_site.js';
import {stationReady,stationStatus} from './opening_station.js';
import {erasureReady,erasureStatus} from './erasure_scene.js';
import {towaWaterworkReady,towaWaterworkStatus} from './towa_waterwork.js';
import {typeAt} from './navigation.js';
const N='lanternmap:',pos=a=>({x:a[0],y:a[1],z:a[2]}),cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
function occupied(d){
 if(world.getAllPlayers().length)return true;
 for(const a of P.edits){
  const p=pos(a);
  if(d.getEntities({location:{x:p.x+.5,y:p.y-.5,z:p.z+.5},maxDistance:2}).some(e=>{const q=e.location;return q.x+.45>p.x&&q.x-.45<p.x+1&&q.z+.45>p.z&&q.z-.45<p.z+1&&q.y+1.9>p.y-1&&q.y<p.y+1}))return true;
 }
 return false;
}
const lamp=(n,l)=>Number.isInteger(n)&&n>=0&&n<=15&&(n===0?l==='minecraft:redstone_lamp':l==='minecraft:lit_redstone_lamp');
function physical(){const station=stationStatus().signal,erasure=erasureStatus().signal,water=towaWaterworkStatus().physical;return {station,erasure,water}}
function compatible(){const {station,erasure,water}=physical();return !!station&&station.on===(station.power>0)&&lamp(station.power,station.lamp)&&!!erasure&&['off','on'].includes(erasure.mode)&&water.targetType==='minecraft:target'&&water.plateType==='minecraft:light_weighted_pressure_plate'&&lamp(water.targetWire,water.targetLamp)&&lamp(water.plateWire,water.plateLamp)}
const site=exactSite(P,{key:N+'towa.wire.caps.v1',label:'towa wire caps',prerequisite:()=>stationReady()&&erasureReady()&&towaWaterworkReady(),occupied,validate:compatible,batch:12});
export function towaWireCapsInstall(){return compatible()&&site.install()}
export const towaWireCapsProtected=(q,d)=>!!q&&['overworld','minecraft:overworld'].includes(d?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function towaWireCapsStatus(){const d=world.getDimension('overworld');return {...site.status(),covers:P.edits.map(a=>({p:a.slice(0,3),expected:a[4],actual:typeAt(d,pos(a))})),compatible:compatible(),signals:physical()}}
