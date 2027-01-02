import {world} from '@minecraft/server';
import {SKY_WIRE_CASING as P} from './sky_wire_casing_plan.js';
import {exactSite} from './exact_site.js';
import {annexReady,annexStatus} from './basin_annex.js';
import {valleyWindStatus} from './valley_wind.js';
import {typeAt} from './navigation.js';
const N='lanternmap:',KEY=N+'sky.wire.casing.v1',pos=a=>({x:a[0],y:a[1],z:a[2]});
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
function occupied(d){
 if(world.getAllPlayers().length)return true;
 for(const a of P.edits){
  const p=pos(a);
  if(d.getEntities({location:{x:p.x+.5,y:p.y+.5,z:p.z+.5},maxDistance:2}).some(e=>{const q=e.location;return q.x+.45>p.x&&q.x-.45<p.x+1&&q.z+.45>p.z&&q.z-.45<p.z+1&&q.y+1.9>p.y&&q.y<p.y+1}))return true;
 }
 return false;
}
const compatible=()=>{
 const a=annexStatus(),w=valleyWindStatus();
 return a.signals?.length===2&&a.signals.every(v=>v&&(v.on?v.power>0:v.power===0))&&w.physical?.length===2&&w.physical.every(v=>v?.piston==='minecraft:piston'&&v.face===4&&v.power===0&&v.source==='minecraft:stone_bricks'&&v.head==='minecraft:air');
};
const site=exactSite(P,{key:KEY,label:'sky wire casing',prerequisite:()=>annexReady()&&valleyWindStatus().site.install?.phase==='complete',occupied,validate:compatible,batch:14});
export function skyWireCasingInstall(){return compatible()&&site.install()}
export const skyWireCasingProtected=(q,d)=>!!q&&['overworld','minecraft:overworld'].includes(d?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function skyWireCasingStatus(){const d=world.getDimension('overworld');return {...site.status(),covers:P.edits.map(a=>({p:a.slice(0,3),expected:a[4],actual:typeAt(d,pos(a))})),compatible:compatible()}}
