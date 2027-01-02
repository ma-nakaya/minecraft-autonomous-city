import {walkedTrail} from './outpost_navigation.js';
// The owner's physically walked cells remain useful across biome/region boundaries.
// The trail stays bounded and only accepts cells the actual companion can occupy.
export const followPoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x)<=30000000&&Math.abs(p.z)<=30000000&&p.y>=-64&&p.y<=320;
export function continuousFollowTrail(points,owner,companion,clear,visible,{local=false,outpost=false}={}){return walkedTrail(points,owner,companion,clear,visible,followPoint,128,local?.85:1.2,local?.18:outpost?2.25:.55)}
export function followTooFar(distance,{local=false,outpost=false,trailTarget=null}={}){return distance>128||(!trailTarget&&distance>(outpost?64:local?48:28))}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
// Follow a further actually walked point only if the full same-level body
// corridor is clear now. No shortcut across a stair, gap, wall, or unloaded cell.
export function followLookAhead(trail,at,clear,visible,maxDistance=5){
 if(!trail?.target||!followPoint(at)||Math.abs(trail.target.y-at.y)>.20)return trail?.target??null;
 const options=[];for(const q of trail.points.slice(0,8)){if(Math.abs(q.y-at.y)>.20)break;if(dist(at,q)<=maxDistance)options.push(q)}
 for(const q of options.reverse()){const steps=Math.max(1,Math.ceil(dist(at,q)/.30));if(!visible(at,q))continue;let ok=true;for(let i=1;i<=steps;i++){const t=i/steps;if(!clear({x:at.x+(q.x-at.x)*t,y:at.y,z:at.z+(q.z-at.z)*t})){ok=false;break}}if(ok)return q}
 return trail.target;
}
export const followCatchSpeed=distance=>distance>8?.35:distance>4?.28:0;

// Record the owner's walked safe cells even while the companion is busy fighting
// or holding a plate. Otherwise the route disappears exactly when players retreat.
export function rememberWalkedOwner(points,owner,clear,{local=false}={}){
 let trail=points.filter(followPoint).slice(-128);if(!followPoint(owner))return trail;
 const cell={x:Math.floor(owner.x)+.5,y:Math.floor(owner.y+.06),z:Math.floor(owner.z)+.5};
 if((!trail.length||dist(cell,trail.at(-1))>=(local?.85:1.2))&&clear(cell))trail.push(cell);
 return trail.slice(-128);
}
