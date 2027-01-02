import {world} from '@minecraft/server';
import {TOWA_WORKSHOP_DISPATCH as P} from './towa_workshop_dispatch_plan.js';
import {exactSite} from './exact_site.js';
import {homeInteriorStatus} from './home_interior.js';
import {innWorkshopStatus} from './inn_workshop.js';
import {typeAt} from './navigation.js';
const key='lanternmap:towa.workshop_dispatch.rooms.v1',q=a=>({x:a[0],y:a[1],z:a[2]});
const intersects=p=>P.edits.some(a=>Math.abs(p.x-(a[0]+.5))<.9&&Math.abs(p.z-(a[2]+.5))<.9&&p.y<a[1]+1.3&&p.y+2>a[1]);
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:{x:12.5,y:73,z:0},maxDistance:30}).some(e=>intersects(e.location));
const site=exactSite(P,{key,label:'Towa workshop and dispatch rooms',prerequisite:()=>homeInteriorStatus(world).status==='complete'&&innWorkshopStatus().state?.phase==='ready',occupied});
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
export const towaTownRoomsInstall=site.install;
export const towaTownRoomsProtected=(p,d)=>p&&['overworld','minecraft:overworld'].includes(d?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function towaTownRoomsStatus(){const d=world.getDimension('overworld');return {...site.status(),edits:P.edits.length,guards:P.guards.length,walkable:P.walk.filter(a=>typeAt(d,q(a))==='minecraft:air'&&typeAt(d,{x:a[0],y:a[1]+1,z:a[2]})==='minecraft:air').length,totalWalk:P.walk.length}}
