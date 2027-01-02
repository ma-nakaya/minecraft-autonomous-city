import {world} from '@minecraft/server';
import {VALLEY_GROVE as P} from './valley_grove_plan.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
import {basinReady} from './sky_basin.js';
const key='lanternmap:valley.grove.v1',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]});
const touches=p=>P.edits.some(a=>Math.abs(p.x-(a[0]+.5))<.8&&Math.abs(p.z-(a[2]+.5))<.8&&p.y<a[1]+1.1&&p.y+2>a[1]);
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:66,y:63,z:0},maxDistance:62}).some(e=>touches(e.location));
const site=exactSite(P,{key,label:'valley and old settlement natural grove',prerequisite:basinReady,occupied});
const cells=new Set(P.edits.map(a=>a.slice(0,3).join(',')));
export const valleyGroveInstall=site.install;
export const valleyGroveReady=site.ready;
export const valleyGroveProtected=(p,dim)=>p&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function valleyGroveStatus(){return {...site.status(),features:P.features.length,edits:P.edits.length,guards:P.guards.length,physical:P.edits.filter(a=>typeAt(d(),q(a))===a[4]).length}}
