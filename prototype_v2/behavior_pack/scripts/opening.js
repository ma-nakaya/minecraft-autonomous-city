import {sendReadable} from './display_ja.js';
// First steps are a personal presentation layer over actual story evidence.
// No teleport, AI call, global quest reset or fabricated discovery.
import {LAYOUT} from './layout.js';
import {OPENING_SHORT_POINTS,townRoutesReady} from './town_route_plan.js';
import {MARKERS,STORY_KEY,readStory,inspectStoryMarker} from './story_chapter.js';
import {typeAt,clearAt,clearLine,canSee,horizontal} from './navigation.js';
const INIT='lanternmap:initialized_v2';
export const TAG_KEY='lanternmap:opening.tag.v1',TAG_TYPE='lanternmap:dispatch_tag';
export const TAG_POS=Object.freeze({x:17,y:72,z:16});
const marker=MARKERS.find(m=>m.id==='label');
const over=d=>['overworld','minecraft:overworld'].includes(d?.id);
const air=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<=r;
const exact=(a,b)=>a?.x===b.x&&a?.y===b.y&&a?.z===b.z;
const proof=d=>marker.proof.every(([p,t])=>typeAt(d,p)===t);
export function openingPhase(world,p){
 try{
  const s=readStory(world.getDynamicProperty(STORY_KEY)),r=s.players.find(x=>x.principal===p.name.normalize('NFC').toLowerCase());
  if(r?.reported)return 'complete';
  if(!r?.observed.includes('label'))return 'label';
  if(r.observed.includes('east')&&r.heard.includes('yuno'))return 'report';
  if(!r.heard.some(x=>['nagi','mitsu','oru'].includes(x)))return 'witness';
  return 'travel';
 }catch{return null}
}
// Existing empty cell above the actual verified original load platform, never overwrite.
// Pending marks uncertain write; never automatically repair a player modification.
export function installOpeningTag(world,dim,players){
 try{
  if(world.getDynamicProperty(INIT)!==true||!over(dim))return 'inactive';
  const old=world.getDynamicProperty(TAG_KEY);
  if(old!==undefined)return old==='installed'?(typeAt(dim,TAG_POS)===TAG_TYPE?'installed':'removed'):old;
  if(!players.some(p=>p.dimension.id===dim.id&&near(p.location,marker.anchor,18)))return 'unobserved';
  if(!proof(dim))return 'unverified';
  const b=dim.getBlock(TAG_POS);if(!b||!air.has(b.typeId))return 'occupied';
  if(dim.getEntities({location:{x:17.5,y:72.4,z:16.5},maxDistance:1.1}).length)return 'occupied';
  world.setDynamicProperty(TAG_KEY,'pending');if(world.getDynamicProperty(TAG_KEY)!=='pending'||!air.has(b.typeId))return 'uncertain';
  b.setType(TAG_TYPE);if(typeAt(dim,TAG_POS)!==TAG_TYPE)return 'uncertain';
  world.setDynamicProperty(TAG_KEY,'installed');
  return world.getDynamicProperty(TAG_KEY)==='installed'?'installed':'uncertain';
 }catch{return 'uncertain'}
}
const routes=['arrival','west_cross','mitsu_street','oru_gate','oru_hall','oru_work'].map(k=>LAYOUT.waypoints[k]).concat({x:16.5,y:71,z:12.5}); // verified interaction position before the platform, not inside furniture
const subdivide=points=>Object.freeze(points.flatMap((a,i)=>{
 if(i===points.length-1)return [a];const b=points[i+1],n=Math.max(1,Math.ceil(horizontal(a,b)/4));
 return Array.from({length:n},(_,j)=>({x:a.x+(b.x-a.x)*j/n,y:a.y,z:a.z+(b.z-a.z)*j/n}));
}));
export const OPENING_ROUTE=subdivide(routes);
export const OPENING_SHORT_ROUTE=subdivide(OPENING_SHORT_POINTS);
function nextVisible(p,w){
 const d=p.dimension,from=p.location;
 if(Math.abs(from.y-71)>0.3)return null;
 // At most two candidate line checks, and only a short segment, no A* per player.
 const possible=(townRoutesReady(w)?OPENING_SHORT_ROUTE:OPENING_ROUTE).map((q,i)=>({q,i,d:horizontal(from,q)})).filter(x=>x.d>1.4&&x.d<=5.7).sort((a,b)=>b.i-a.i).slice(0,2);
 return possible.find(({q})=>clearAt(d,q)&&canSee(d,from,q)&&clearLine(d,from,q))?.q??null;
}
function direction(p,to){
 try{const view=p.getRotation().y*Math.PI/180,dx=to.x-p.location.x,dz=to.z-p.location.z,relative=Math.atan2(-dx,dz)-view;
  const n=((relative+Math.PI*2.25)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
  return ['前方','右側','後方','左側'][Math.floor(n/(Math.PI/2))%4];
 }catch{return '光の方'}
}
const glint=(p,q)=>{try{p.spawnParticle('lanternmap:opening_glint',q)}catch{}};
export function openingCue(world,p){
 try{
  if(world.getDynamicProperty(INIT)!==true||!over(p.dimension))return null;
  const phase=openingPhase(world,p),loc=p.location,d=p.dimension;
  if(phase==='label'&&near(loc,LAYOUT.arrival,43)&&Math.abs(loc.y-71)<4){
   if(near(loc,marker.anchor,3.5)&&proof(d)&&clearAt(d,marker.anchor)&&canSee(d,loc,marker.anchor)){
    const installed=typeAt(d,TAG_POS)===TAG_TYPE;
    glint(p,{x:installed?17.5:16.5,y:73.05,z:16.5});
    return installed?'白い荷札をタップ！':'光る荷台をタップ！';
   }
   const q=nextVisible(p,world);if(q){glint(p,{...q,y:q.y+0.8});return '光の方へ歩こう（'+direction(p,q)+'）'}
   return '荷運び拠点：中央通りの南側、オルの建物 | 手帳で目標を見る';
  }
  if(phase==='witness'&&near(loc,marker.anchor,25)){const e=d.getEntities({type:'lanternmap:resident',location:loc,maxDistance:18}).filter(e=>e.getTags().some(t=>['lanternmap:npc.nagi','lanternmap:npc.oru','lanternmap:npc.mitsu'].includes(t))&&e.getProperty('lanternmap:lying')===false&&canSee(d,loc,e.location)).sort((a,b)=>horizontal(loc,a.location)-horizontal(loc,b.location))[0];if(e){glint(p,{...e.location,y:e.location.y+2.4});return '光の住民をタップして「手がかり」を聞こう'}return '近くの住民をタップ→「手がかり」を聞こう'}
  return null;
 }catch{return null}
}
// The new tangible label or the original exact lamp (fallback) is the only opening tap.
// Re-read the block and physical marker after the before-event; unrelated blocks untouched.
export function openingTap(world,p,block){
 try{
  if(world.getDynamicProperty(INIT)!==true||!over(p.dimension))return false;
  const b=block.location,type=block.typeId;
  if(!(exact(b,TAG_POS)&&type===TAG_TYPE||exact(b,marker.proof[2][0])&&type===marker.proof[2][1]))return false;
  if(typeAt(p.dimension,b)!==type||!proof(p.dimension)||!near(p.location,marker.anchor,3.5)||!clearAt(p.dimension,marker.anchor)||!canSee(p.dimension,p.location,marker.anchor))return false;
  if(openingPhase(world,p)!=='label'){sendReadable(p,'[灯のない地図] 荷札は手帳に記録済み。住民に話を聞ける。');return true}
  return inspectStoryMarker(world,p,'label');
 }catch{return false}
}
export function openingBlock(b){return !!(b&&(exact(b.location,TAG_POS)&&b.typeId===TAG_TYPE||exact(b.location,marker.proof[2][0])&&b.typeId===marker.proof[2][1]))}
