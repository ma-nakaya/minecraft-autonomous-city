import {world} from '@minecraft/server';
import {TOWA_INN_ROOMS as P} from './towa_inn_rooms_plan.js';
import {exactSite} from './exact_site.js';
import {homeInteriorStatus} from './home_interior.js';
import {innWorkshopStatus} from './inn_workshop.js';
import {typeAt} from './navigation.js';

const key='lanternmap:towa.inn.rooms.v1';
const coord=q=>({x:q[0],y:q[1],z:q[2]});
const intersects=p=>P.edits.some(q=>Math.abs(p.x-(q[0]+.5))<.9&&Math.abs(p.z-(q[2]+.5))<.9&&p.y<q[1]+1.3&&p.y+2>q[1]);
const occupied=d=>world.getAllPlayers().length>0||
 d.getEntities({location:{x:-12.5,y:73,z:-9.5},maxDistance:20}).some(e=>intersects(e.location));
const cells=new Set(P.edits.map(q=>q.slice(0,3).join(',')));
const site=exactSite(P,{key,label:'Towa Nagi inn rooms',prerequisite:()=>homeInteriorStatus(world).status==='complete'&&innWorkshopStatus().state?.phase==='ready',occupied});
export const towaInnRoomsInstall=site.install;
export const towaInnRoomsProtected=(p,d)=>!!p&&['overworld','minecraft:overworld'].includes(d?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function towaInnRoomsStatus(){
 const d=world.getDimension('overworld');
 return {...site.status(),edits:P.edits.length,guards:P.guards.length,
  walkable:P.walk.filter(q=>typeAt(d,coord(q))==='minecraft:air'&&typeAt(d,{x:q[0],y:q[1]+1,z:q[2]})==='minecraft:air').length,totalWalk:P.walk.length};
}
