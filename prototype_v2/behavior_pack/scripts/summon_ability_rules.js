// Limited, read-only species ability. No harvest, XP, or progression writes.
import {validNode,support} from './forage_rules.js';
export const FORAGE_LEVEL=3,FORAGE_RANGE=16,FORAGE_COOLDOWN_MS=20000;
export function canForage(c){return c?.species==='mete'&&Number.isSafeInteger(c.level)&&c.level>=FORAGE_LEVEL}
export function abilityText(c){if(c?.species==='mine_claw')return c.level>=3?'固有能力：ひびの入った岩を砕く（笛で岩をタップ）':'次の能力：Lv3 岩くだき';if(c?.species==='cinderling')return canGlow(c)?'固有能力：暗がりの灯（召喚の笛から指示、30秒暗視・空腹2・60秒待ち）':'次の能力：Lv3 暗がりの灯（暗い場所での探索支援）';return c?.species==='mete'?(canForage(c)?'固有能力：落ち枝さがし・風麦の里の収穫手伝い（笛で指示）':'次の能力：Lv3 落ち枝さがし（落ち枝の気配を探す）'):''}
export function locateReadyWood(nodes,origin,read,typeAt){let unknown=false;const ready=[];
 for(const n of nodes){if(n.item!=='lanternmap:material_wood')continue;const q={x:n.pos.x+.5,y:n.pos.y+.5,z:n.pos.z+.5},dx=q.x-origin.x,dz=q.z-origin.z,dist=Math.hypot(dx,dz);if(dist>FORAGE_RANGE||Math.abs(q.y-origin.y)>3)continue;
 let s,t,f;try{s=read(n.id);t=typeAt(n.pos);f=typeAt({...n.pos,y:n.pos.y-1})}catch{unknown=true;continue}
 if(!t||!f||s===undefined){unknown=true;continue}if(!validNode(s)){if(t===n.block)unknown=true;continue}if(s.phase!=='ready')continue;if(t!==n.block||!support(f)){unknown=true;continue}
 ready.push({id:n.id,pos:q,dist,dx,dz});}
 ready.sort((a,b)=>a.dist-b.dist||a.id.localeCompare(b.id));const found=ready[0];if(!found)return {status:unknown?'unknown':'none'};
 const directions=['北','北東','東','南東','南','南西','西','北西'],direction=found.dist<2?'すぐ近く':directions[(Math.round(Math.atan2(found.dx,-found.dz)*4/Math.PI)+8)%8];return {status:'found',...found,direction,meters:Math.max(1,Math.round(found.dist))};
}

// A lead is a bounded movement intention, never a resource reservation or award.
export function readyWood(node,read,typeAt){try{const st=read(node.id);return node.item==='lanternmap:material_wood'&&validNode(st)&&st.phase==='ready'&&typeAt(node.pos)===node.block&&support(typeAt({...node.pos,y:node.pos.y-1}))}catch{return false}}
export function woodApproach(node,origin,clear){const q=node.pos,y=q.y,choices=[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([x,z])=>[0,1,-1].map(h=>({x:q.x+.5+x,y:y+h,z:q.z+.5+z})));return choices.filter(clear).sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y,a.z-origin.z)-Math.hypot(b.x-origin.x,b.y-origin.y,b.z-origin.z))[0]??null}
export function leadPhase({valid,remaining,ownerDistance,atTarget,ownerNear,shown}){if(!valid||remaining<=0||ownerDistance>14)return 'cancel';if(atTarget)return ownerNear?(shown?'hold':'arrive'):'wait';return ownerDistance>7?'wait':'walk'}

// Cinderling skill: owner-only, no world/quest/XP or inventory writes.
export const GLOW_DURATION=600,GLOW_COOLDOWN_MS=60000,GLOW_COST=2,GLOW_KEY='lanternmap:summon.glow.v1';
export function canGlow(c){return c?.species==='cinderling'&&Number.isSafeInteger(c.level)&&c.level>=3}
export function glowDecision({creature,blocked,existingEffect,cooldown,now,hunger}){
 if(!canGlow(creature))return 'locked';
 if(blocked)return 'busy';
 if(!Number.isSafeInteger(now)||now<0||cooldown!==undefined&&(!Number.isSafeInteger(cooldown)||cooldown<0))return 'unknown';
 if(cooldown>now)return 'cooldown';
 if(existingEffect)return 'effect';
 if(!Number.isFinite(hunger)||hunger<GLOW_COST+2)return 'hungry';
 return 'ready'
}

export function glowKey(name){if(typeof name!=='string'||!name.trim()||name.length>128||/[\u0000-\u001f\u007f|]/.test(name))return null;return GLOW_KEY+'.'+encodeURIComponent(name.normalize('NFC').toLowerCase())}

export const HARVEST_PARTNER_MS=60000,HARVEST_PARTNER_COOLDOWN_MS=60000,HARVEST_PARTNER_MIN_HUNGER=6;
export function harvestPartnerDecision({creature,hunger,busy,now,cooldown}){
 if(creature?.species!=='mete'||!Number.isSafeInteger(creature.level)||creature.level<3)return 'locked';
 if(busy)return 'busy';if(!Number.isSafeInteger(now)||now<0||cooldown!==undefined&&(!Number.isSafeInteger(cooldown)||cooldown<0))return 'unknown';
 if(cooldown>now)return 'cooldown';if(!Number.isFinite(hunger)||hunger<HARVEST_PARTNER_MIN_HUNGER)return 'hungry';return 'ready';
}
export function harvestPartnerKey(name){if(typeof name!=='string'||!name.trim()||name.length>128)return null;return 'lanternmap:summon.harvest.v1.'+encodeURIComponent(name.normalize('NFC').toLowerCase())}
