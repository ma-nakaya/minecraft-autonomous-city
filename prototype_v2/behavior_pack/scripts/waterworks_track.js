import {world} from '@minecraft/server';
import {WATERWORKS_TRACK as P} from './waterworks_track_plan.js';
import {sluiceReady} from './sluice.js';
import {exactSite} from './exact_site.js';
import {typeAt,bodyClear} from './navigation.js';
const KEY='lanternmap:waterworks.track.site.v1',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:187,y:-54,z:-171},maxDistance:32}).some(e=>P.edits.some(a=>Math.abs(e.location.x-a[0]-.5)<.9&&Math.abs(e.location.z-a[2]-.5)<.9&&e.location.y<a[1]+1.2&&e.location.y+2>a[1]));
const route=dim=>P.route.filter(a=>bodyClear(dim,{x:a[0]+.5,y:a[1],z:a[2]+.5},.35)).length;
const site=exactSite(P,{key:KEY,label:'waterworks meadow track',prerequisite:sluiceReady,occupied,validate:dim=>route(dim)===P.route.length});
export const waterworksTrackInstall=site.install;
export const waterworksTrackProtected=(p,dim)=>p&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function waterworksTrackStatus(){const dim=d();return {...site.status(),physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,edits:P.edits.length,route:route(dim),routeTotal:P.route.length}}
