// Limited, read-only species ability. No harvest, XP, or progression writes.
import {validNode,support} from './forage_rules.js';
export const FORAGE_LEVEL=3,FORAGE_RANGE=16,FORAGE_COOLDOWN_MS=20000;
export function canForage(c){return c?.species==='mete'&&Number.isSafeInteger(c.level)&&c.level>=FORAGE_LEVEL}
export function abilityText(c){return c?.species==='mete'?(canForage(c)?'固有能力：落ち枝さがし（結び笛で指示）':'次の能力：Lv3 落ち枝さがし（落ち枝の気配を探す）'):''}
export function locateReadyWood(nodes,origin,read,typeAt){let unknown=false;const ready=[];
 for(const n of nodes){if(n.item!=='lanternmap:material_wood')continue;const q={x:n.pos.x+.5,y:n.pos.y+.5,z:n.pos.z+.5},dx=q.x-origin.x,dz=q.z-origin.z,dist=Math.hypot(dx,dz);if(dist>FORAGE_RANGE||Math.abs(q.y-origin.y)>3)continue;
 let s,t,f;try{s=read(n.id);t=typeAt(n.pos);f=typeAt({...n.pos,y:n.pos.y-1})}catch{unknown=true;continue}
 if(!t||!f||s===undefined){unknown=true;continue}if(!validNode(s)){if(t===n.block)unknown=true;continue}if(s.phase!=='ready')continue;if(t!==n.block||!support(f)){unknown=true;continue}
 ready.push({id:n.id,pos:q,dist,dx,dz});}
 ready.sort((a,b)=>a.dist-b.dist||a.id.localeCompare(b.id));const found=ready[0];if(!found)return {status:unknown?'unknown':'none'};
 const directions=['北','北東','東','南東','南','南西','西','北西'],direction=found.dist<2?'すぐ近く':directions[(Math.round(Math.atan2(found.dx,-found.dz)*4/Math.PI)+8)%8];return {status:'found',...found,direction,meters:Math.max(1,Math.round(found.dist))};
}
