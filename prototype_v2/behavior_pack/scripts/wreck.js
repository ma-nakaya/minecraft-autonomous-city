import {world} from '@minecraft/server';
import {WRECK_PLAN as P,WRECK_KEY} from './wreck_plan.js';
import {exactSite} from './exact_site.js';
import {oceanReady} from './ocean.js';
import {typeAt} from './navigation.js';
const N='lanternmap:',q=a=>({x:a[0],y:a[1],z:a[2]}),d=()=>world.getDimension('overworld'),water=new Set(['minecraft:water','minecraft:flowing_water']),over=v=>['overworld','minecraft:overworld'].includes(v?.id);
function physical(dim=d()){return {cache:typeAt(dim,q(P.cache)),wet:P.route.map(x=>typeAt(dim,q(x))),marker:typeAt(dim,{x:-9,y:-36,z:-175})}}
const site=exactSite(P,{key:WRECK_KEY,label:'wreck cabin',prerequisite:oceanReady,occupied:dim=>world.getAllPlayers().length>0||dim.getEntities({location:q(P.cache),maxDistance:8}).length>0,validate:dim=>{const v=physical(dim);return v.cache===N+'cache'&&v.wet.every(t=>water.has(t))&&v.marker===N+'survey_tag'}});
export const wreckInstall=site.install;
export function wreckStatus(){return {...site.status(),physical:physical(),markerReady:world.getDynamicProperty(N+'treasure.v1.installed.wreck_cabin')===true}}
const protectedCells=new Set([...P.edits.map(a=>a.slice(0,3).join(',')),...P.route.map(a=>a.join(','))]);
export function wreckPlaceProtected(x,dim){return site.ready()&&over(dim)&&protectedCells.has([x.x,x.y,x.z].join(','))}
export const wreckProtected=b=>!!b&&wreckPlaceProtected(b.location,b.dimension);
