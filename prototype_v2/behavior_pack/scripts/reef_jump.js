import {world} from '@minecraft/server';
import {REEF_JUMP as P} from './reef_jump_plan.js';
import {coastReady} from './coast.js';
import {exactSite} from './exact_site.js';
import {typeAt} from './navigation.js';
const KEY='lanternmap:reef.jump.site.v1',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),cells=new Set(P.edits.map(a=>a.slice(0,3).join(','))),water=new Set(['minecraft:water','minecraft:flowing_water']);
const wet=(r,t)=>water.has(r[3])&&water.has(t);
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:19,y:47,z:-81},maxDistance:12}).some(e=>P.edits.some(a=>Math.abs(e.location.x-a[0]-.5)<.9&&Math.abs(e.location.z-a[2]-.5)<.9&&e.location.y<a[1]+1.2&&e.location.y+2>a[1]));
const site=exactSite(P,{key:KEY,label:'natural reef stepping rocks',prerequisite:coastReady,occupied,acceptBefore:wet,acceptGuard:wet});
export const reefJumpInstall=site.install;
export const reefJumpReady=site.ready;
export const reefJumpProtected=(p,dim)=>p&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function reefJumpStatus(){const dim=d();return {...site.status(),physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,edits:P.edits.length,gaps:[19].map(x=>[typeAt(dim,{x,y:47,z:-81}),typeAt(dim,{x,y:48,z:-81})])}}
