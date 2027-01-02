import {world} from '@minecraft/server';
import {SIGNAL_JETTY as P} from './signal_jetty_plan.js';
import {oceanReady} from './ocean.js';
import {exactSite} from './exact_site.js';
import {typeAt,bodyClear} from './navigation.js';
const KEY='lanternmap:signal.jetty.site.v1',d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]}),cells=new Set(P.edits.map(a=>a.slice(0,3).join(','))),wet=(r,t)=>['minecraft:water','minecraft:flowing_water'].includes(r[3])&&['minecraft:water','minecraft:flowing_water'].includes(t);
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:39,y:-25,z:-165},maxDistance:12}).some(e=>P.edits.some(a=>Math.abs(e.location.x-a[0]-.5)<.9&&Math.abs(e.location.z-a[2]-.5)<.9&&e.location.y<a[1]+1.2&&e.location.y+2>a[1]));
const route=dim=>P.route.filter(a=>bodyClear(dim,{x:a[0]+.5,y:a[1],z:a[2]+.5},.35)).length;
const site=exactSite(P,{key:KEY,label:'weathered watchtower jetty',prerequisite:oceanReady,occupied,acceptBefore:wet,acceptGuard:wet,validate:dim=>route(dim)===P.route.length});
export const signalJettyInstall=site.install;
export const signalJettyProtected=(p,dim)=>p&&['overworld','minecraft:overworld'].includes(dim?.id)&&(site.ready()||site.read()?.phase==='installing')&&cells.has([p.x,p.y,p.z].join(','));
export function signalJettyStatus(){const dim=d();return {...site.status(),physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,edits:P.edits.length,route:route(dim),routeTotal:P.route.length}}
