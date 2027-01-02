import {world} from '@minecraft/server';
import {MEADOW_CAVE as P,MEADOW_CAVE_KEY as K} from './meadow_cave_plan.js';
import {groundTileReady} from './ground_tile.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
const coord=q=>({x:q[0],y:q[1],z:q[2]}),over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const cells=new Set([...P.edits,...P.guards].map(q=>q.slice(0,3).join(','))),c=coord(P.cache);
const occupied=d=>world.getAllPlayers().length>0||d.getEntities({location:{x:236.5,y:-53,z:-184.5},maxDistance:25}).some(e=>e.location.x>=225&&e.location.x<249&&e.location.z>=-195&&e.location.z<-174);
const site=exactSite(P,{key:K,label:'meadow wayfarer cave',prerequisite:()=>groundTileReady('east_meadow_01'),occupied,validate:d=>typeAt(d,c)==='lanternmap:cache'});
export const meadowCaveInstall=site.install;
export const meadowCaveProtected=(q,d)=>!!q&&over(d)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([q.x,q.y,q.z].join(','));
export function meadowCaveStatus(){const d=world.getDimension('overworld');return {...site.status(),cache:typeAt(d,c),walkable:P.walk.filter(q=>typeAt(d,coord(q))==='minecraft:air'&&typeAt(d,{x:q[0],y:q[1]+1,z:q[2]})==='minecraft:air').length,totalWalk:P.walk.length}}
