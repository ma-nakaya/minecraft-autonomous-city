import {titleTicks} from './title_priority_rules.js';
import {sampleMapCell} from './map_terrain.js';
import {renderMiniRaster} from './map_raster.js';
import {world,system} from '@minecraft/server';
import {mapLayer,mapCell} from './traveler_map_rules.js';
import {principal} from './exploration_rules.js';
import {groundMode} from './ocean.js';
import {typeAt} from './navigation.js';
import {MINI_KEY,MINI_MARKER,MINI_RADIUS,miniPreference,miniCenter,miniCells,miniGrid,terrainClass,direction} from './minimap_rules.js';
const active=new Map(),titleUntil=new Map(),faults=new Set(),stats={frames:0,rays:0,reads:0,unknown:0,maxBatchMs:0,slices:0,over40:0,skipped:0};
const layer=p=>mapLayer(p.location,groundMode(p));
export function dropMinimapOwnership(p,o){active.delete(p.id);titleUntil.set(p.id,system.currentTick+titleTicks(o))}
function forget(p){const s=active.get(p.id);if(s?.owned)try{p.onScreenDisplay.setTitle('',{subtitle:'',fadeInDuration:0,stayDuration:0,fadeOutDuration:0})}catch{}active.delete(p.id)}
const prefKey=p=>{const who=principal(p.name);return who?MINI_KEY+'.'+encodeURIComponent(who):null};
export function minimapEnabled(p){try{const k=prefKey(p);return !!k&&miniPreference(world.getDynamicProperty(k))}catch{return false}}
export function setMinimapEnabled(p,on){try{const k=prefKey(p);if(typeof on!=='boolean'||!k)return false;world.setDynamicProperty(k,on);if(world.getDynamicProperty(k)!==on)return false;if(!on)forget(p);return true}catch{return false}}
const valid=p=>{try{return p.isValid&&['overworld','minecraft:overworld'].includes(p.dimension.id)&&['survival','adventure'].includes(String(p.getGameMode()).toLowerCase())&&(p.getComponent('minecraft:health')?.currentValue??0)>0}catch{return false}}
function sample(d,q,step,layer){const v=sampleMapCell(d,q,step,layer);if(layer==='under')stats.reads+=3;else{stats.reads++;stats.rays+=v?.n??5}return v?{color:v.color,height:v.height}:{color:'unknown',height:null};}
function update(s,p,snapshot,now){const c=miniCenter(p.location,layer(p));if(!c)return false;const key=c.layer+':'+c.x+','+c.z+':'+Math.floor(c.y/2);
 if(s.key!==key||now>=s.snapshotAt+40){const v=snapshot(p,c.layer);if(v.error||!v.current||!v.cells?.includes(v.current))return false;
  s.key=key;s.c=c;s.snapshotAt=now;s.cells=miniCells(c,new Set(v.cells));s.marks=v.marks.map(m=>m.cell);s.pins=v.pins.map(m=>m.cell);
  const vertical=c.layer+':'+Math.floor(c.y/2);if(s.vertical!==vertical){s.vertical=vertical;s.cache.clear()}
  s.pending=s.cells.filter(q=>q.known&&(!s.cache.has(q.id)||s.cache.get(q.id).at+240<=now)).sort((a,b)=>Math.hypot(a.dx,a.dz)-Math.hypot(b.dx,b.dz));
 }
 return true;
}
function payload(s,p,ps){const other=[];
 for(const q of ps){if(q.id===p.id||!valid(q)||layer(q)!==s.c.layer||Math.abs(q.location.y-p.location.y)>8)continue;const c=miniCenter(q.location,s.c.layer);if(c&&Math.abs(c.x-s.c.x)<=MINI_RADIUS&&Math.abs(c.z-s.c.z)<=MINI_RADIUS)other.push(c.x+','+c.z)}
 return renderMiniRaster(s.c,s.cells,s.cache,p.getRotation().y,s.marks,s.pins,other,{radius:MINI_RADIUS,circular:true})
}
export function minimapFor(p){const s=active.get(p.id);return s?{layer:s.c?.layer??null,owned:s.owned,text:s.text??null,known:s.cells?.filter(q=>q.known).length??0,colors:[...s.cache.values()].filter(q=>q.color!=='unknown').length,cache:s.cache.size,shownAt:s.shownAt}:null}
export function minimapStatus(){return {active:[...active.values()].filter(s=>s.owned).length,tracked:active.size,stats:{...stats},cacheEntries:[...active.values()].reduce((n,s)=>n+s.cache.size,0)}}
export function installMinimap({snapshot,blocked}){
 system.runInterval(()=>{const now=system.currentTick,ps=world.getAllPlayers(),ids=new Set(ps.map(p=>p.id)),start=Date.now();let budget=32;stats.slices++;
 for(const id of active.keys())if(!ids.has(id))active.delete(id);for(const [id,due] of titleUntil)if(!ids.has(id)||due<=now)titleUntil.delete(id);
 const ordered=ps.length?ps.slice(now%ps.length).concat(ps.slice(0,now%ps.length)):[];
 for(const p of ordered)try{
  if(!valid(p)||!minimapEnabled(p)||blocked(p)||titleUntil.has(p.id)){if(active.has(p.id))forget(p);continue}
  const s=active.get(p.id)??{cache:new Map(),pending:[],snapshotAt:-100,owned:false,shownAt:-100};active.set(p.id,s);
  if(!update(s,p,snapshot,now)){forget(p);continue}
  const share=Math.min(16,budget);for(let n=0;n<share&&s.pending.length&&Date.now()-start<5;n++){const q=s.pending.shift();const v=sample(p.dimension,q.point,s.c.step,s.c.layer);if(v.color==='unknown')stats.unknown++;s.cache.set(q.id,{...v,at:now});budget--;if(s.cache.size>800)s.cache.delete(s.cache.keys().next().value)}
  const text=payload(s,p,ps);if(text!==s.text&&now-s.shownAt>=10||now-s.shownAt>=40){p.onScreenDisplay.setTitle(text,{subtitle:MINI_MARKER,fadeInDuration:0,stayDuration:45,fadeOutDuration:0});s.owned=true;s.text=text;s.shownAt=now;stats.frames++}else stats.skipped++;
  faults.delete(p.id)
 }catch{if(!faults.has(p.id)){faults.add(p.id);console.warn('[lanternmap] minimap temporarily unavailable')}active.delete(p.id)}
 const ms=Date.now()-start;stats.maxBatchMs=Math.max(stats.maxBatchMs,ms);if(ms>40)stats.over40++
 },10);
}
