import {world} from '@minecraft/server';
import {NORTHWOOD_WALKOVER as P} from './northwood_walkover_plan.js';
import {ROUTE_WIRE_CAPS as RWC} from './route_wire_caps_plan.js';
import {exactRecord} from './exact_site_rules.js';
import {exactSite} from './exact_site.js';
import {WALKOVER_KEY,CAPS_KEY} from './northwood_walkover_rules.js';
import {typeAt,bodyClear} from './navigation.js';
const d=()=>world.getDimension('overworld'),q=a=>({x:a[0],y:a[1],z:a[2]});
const occupied=dim=>world.getAllPlayers().length>0||dim.getEntities({location:{x:273.5,y:-54,z:-322.5},maxDistance:4}).some(e=>Math.abs(e.location.x-273.5)<.9&&Math.abs(e.location.z+322.5)<.9&&e.location.y<-52&&e.location.y+2>-54);
const route=dim=>P.route.filter(a=>bodyClear(dim,{x:a[0]+.5,y:a[1],z:a[2]+.5},.35)).length;
const site=exactSite(P,{key:WALKOVER_KEY,label:'northwood walkover',prerequisite:()=>exactRecord(world.getDynamicProperty(CAPS_KEY),RWC)?.phase==='complete',occupied,validate:dim=>route(dim)===1});
export const northwoodWalkoverInstall=site.install;
export function northwoodWalkoverStatus(){const dim=d();return {...site.status(),physical:P.edits.filter(a=>typeAt(dim,q(a))===a[4]).length,edits:P.edits.length,route:route(dim),routeTotal:P.route.length}}
