import {shrineInside,shrineArena,SHRINE_FLOOR} from './shrine_plan.js';
const N='lanternmap:',AIR='minecraft:air';
export const SEAL_TYPE=N+'trial_shrine_seal';
export const SEAL_CELLS=Object.freeze(Array.from({length:7*4},(_,i)=>({x:12+i%7,y:57+Math.floor(i/7),z:18})));
export const shrineCenter=p=>shrineArena(p)&&p.x>=12.8&&p.x<=18.2&&p.z>=21.5&&p.z<=24.5&&Math.abs(p.y-SHRINE_FLOOR)<=1.2;
export const shrineFront=p=>shrineInside(p)&&p.z<19.05;
export const shrineReentry=p=>shrineFront(p)&&p.x>=12.5&&p.x<=18.5&&p.z>=16.8&&p.z<=18.6;
export const REENTRY_PADS=Object.freeze([{x:13.5,y:57,z:20.5},{x:17.5,y:57,z:20.5},{x:11.5,y:57,z:21.5},{x:19.5,y:57,z:21.5}]);
export function activeShrineFight(enc,guardian){return !!guardian&&enc?.arena==='shrine'&&enc.phase==='active'}
export function sealOccupied(actors){return actors.some(e=>{const p=e?.location??e;return !p||![p.x,p.y,p.z].every(Number.isFinite)||p.x>11.25&&p.x<19.75&&p.z>17.25&&p.z<19.75&&p.y<61.2&&p.y+2.8>57})}
const isAir=t=>t===AIR||t==='minecraft:cave_air';
// Fail closed on a foreign block and never place a seal in an occupied cell.
// Crash recovery derives the desired state from the existing verified encounter.
export function reconcileSeal(dim,close,actors=[]){
 try{
  const entries=SEAL_CELLS.map(p=>({p,b:dim.getBlock(p)}));
  if(entries.some(v=>!v.b))return 'unloaded';
  if(close&&entries.some(v=>v.b.typeId!==SEAL_TYPE&&!isAir(v.b.typeId)))return 'conflict';
  if(close&&entries.some(v=>v.b.typeId!==SEAL_TYPE)&&sealOccupied(actors))return 'occupied';
  for(const {b} of entries){
   if(close&&isAir(b.typeId))b.setType(SEAL_TYPE);
   else if(!close&&b.typeId===SEAL_TYPE)b.setType(AIR);
  }
  return entries.every(({p})=>close?dim.getBlock(p)?.typeId===SEAL_TYPE:dim.getBlock(p)?.typeId!==SEAL_TYPE)?(close?'sealed':'open'):'uncertain';
 }catch{return 'unloaded'}
}

