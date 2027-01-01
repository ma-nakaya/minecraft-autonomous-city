export function springViewCandidate(head,view,target,max=8,radius=.55){
 if(!head||!view||!target||![head,view,target].every(p=>[p.x,p.y,p.z].every(Number.isFinite)))return null;
 const n=Math.hypot(view.x,view.y,view.z);if(n<.01)return null;
 const v={x:target.x-head.x,y:target.y-head.y,z:target.z-head.z},distance=Math.hypot(v.x,v.y,v.z),along=(v.x*view.x+v.y*view.y+v.z*view.z)/n;
 if(along<=0||distance>max||Math.sqrt(Math.max(0,distance*distance-along*along))>radius)return null;
 return distance;
}
export function springViewClear(head,target,read,fish){
 const d=Math.hypot(head.x-target.x,head.y-target.y,head.z-target.z),n=Math.ceil(d*6);for(let i=1;i<=n;i++){
  const t=i/n,q={x:head.x+(target.x-head.x)*t,y:head.y+(target.y-head.y)*t,z:head.z+(target.z-head.z)*t},v=read(q);
  if(v!=='minecraft:air'&&!(fish&&['minecraft:water','minecraft:flowing_water'].includes(v)))return false;
 }return true
}

// Hares remain on a surveyed same-height patch; center + four body corners must
// all remain in its actual habitat. Sampling the swept path prevents diagonal
// corner cutting and the velocity overshoot observed in the southeast forest.
export function hareFootprint(area,p,r=.26){if(!p||![p.x,p.y,p.z].every(Number.isFinite))return false;return [[0,0],[-r,-r],[-r,r],[r,-r],[r,r]].every(([x,z])=>{const y=area.get(Math.floor(p.x+x)+','+Math.floor(p.z+z));return Number.isFinite(y)&&Math.abs(p.y-y)<.45})}
export function hareSweep(area,from,to,r=.26){if(Math.abs(from.y-to.y)>.3)return false;const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.z-from.z)*8));for(let i=0;i<=n;i++){const f=i/n;if(!hareFootprint(area,{x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f,z:from.z+(to.z-from.z)*f},r))return false}return true}
export function hareRecoveryCandidates(area,from,max=2.6){const x=Math.floor(from.x),z=Math.floor(from.z),rows=[];for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const y=area.get((x+dx)+','+(z+dz));if(!Number.isFinite(y)||Math.abs(y-from.y)>.3)continue;const q={x:x+dx+.5,y,z:z+dz+.5},d=Math.hypot(q.x-from.x,q.z-from.z);if(d>.08&&d<=max&&hareFootprint(area,q))rows.push({q,d})}return rows.sort((a,b)=>a.d-b.d).map(v=>v.q)}
export function hareVelocity(from,to,max=.06,horizon=8){const dx=to.x-from.x,dz=to.z-from.z,n=Math.hypot(dx,dz);if(n<.08)return {x:0,z:0};const speed=Math.min(max,n/horizon);return {x:dx/n*speed,z:dz/n*speed}}
