// Semantic sensory observations are short-lived, never a hidden combat lock.
// No simulated noise for an idle pose or a discontinuous relocation.
const finite=q=>!!q&&[q.x,q.y,q.z].every(Number.isFinite)&&q.y< -12;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const CAMP_SENSES=Object.freeze({normalVision:16,sneakVision:7,walkNoise:4,sprintNoise:9,sneakNoise:1.4,noiseTicks:24,investigateTicks:80});
export function campVisualRange(kind,sneaking){return kind==='player'&&sneaking===true?CAMP_SENSES.sneakVision:CAMP_SENSES.normalVision}
export function campMovementNoise(before,current,now){
 if(!before||!current||!finite(before.pos)||!finite(current.pos)||before.id!==current.id||!Number.isSafeInteger(now)||!Number.isSafeInteger(before.tick))return null;
 const elapsed=now-before.tick;if(elapsed<1||elapsed>12)return null;
 const dx=current.pos.x-before.pos.x,dz=current.pos.z-before.pos.z,dy=current.pos.y-before.pos.y,n=Math.hypot(dx,dz),v=n/elapsed;
 // A teleport or a lift is not a footstep. Native movement is sampled, not a sprint flag alone.
 if(n>Math.min(3.2,elapsed*.55)||Math.abs(dy)>1.5||v<.025||!current.grounded)return null;
 const radius=current.sneaking?CAMP_SENSES.sneakNoise:current.sprinting?CAMP_SENSES.sprintNoise:CAMP_SENSES.walkNoise;
 return {id:'step:'+current.id+':'+now,source:current.id,at:{...current.pos},radius,until:now+CAMP_SENSES.noiseTicks};
}
export function campHearNoise(from,events,now,occluded=()=>false){
 if(!finite(from)||!Number.isSafeInteger(now))return null;
 let best=null,score=Infinity;
 for(const e of events){if(!e||!finite(e.at)||!Number.isFinite(e.radius)||e.radius<=0||e.radius>9||!Number.isSafeInteger(e.until)||e.until<=now||typeof e.id!=='string')continue;
  const d=dist(from,e.at);if(d>e.radius)continue;
  const effective=e.radius*(occluded(e.at)?.6:1);if(d>effective)continue;
  const s=d/effective;if(s<score){best={id:e.id,at:{...e.at},until:now+CAMP_SENSES.investigateTicks};score=s}
 }
 return best;
}
