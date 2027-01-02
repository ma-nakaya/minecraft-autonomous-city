// Footprint clearance on a one-block, actually supported stair transition.
// A level-floor test on an interpolated point rejects mixed heights even though
// there is a continuous staircase underneath the animal. Never allow a gap, wall
// or unsupported footprint, nor a diagonal or jump of more than one block.
export function stairSweep(typeAt,from,to,r,h,floor,air){
 const y0=Math.floor(from.y+.06),y1=Math.floor(to.y+.06),top=Math.max(y0,y1);
 const dx=Math.abs(to.x-from.x),dz=Math.abs(to.z-from.z),n=Math.hypot(dx,dz);
 if(![1].includes(Math.abs(y1-y0))||n<.04||n>1.65||Math.min(dx,dz)>.38||!Number.isFinite(r)||!Number.isInteger(h))return false;
 const sampled=new Set();
 const sample=(x,z)=>{
  const key=x+','+z;if(sampled.has(key))return true;
  // Every column supports feet at one of the two adjoining levels. At the
  // upper level the entire animal body must have clearance for the hop.
  const hi=typeAt({x,y:top-1,z}),lo=typeAt({x,y:top-2,z});
  if(!floor.has(hi)&&!(air.has(hi)&&floor.has(lo)))return false;
  for(let i=0;i<h;i++)if(!air.has(typeAt({x,y:top+i,z})))return false;
  sampled.add(key);return true;
 };
 for(let i=0;i<=Math.max(4,Math.ceil(n*8));i++){const t=i/Math.max(4,Math.ceil(n*8)),x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
  for(const a of [-r,0,r])for(const b of [-r,0,r])if(!sample(Math.floor(x+a),Math.floor(z+b)))return false;
 }
 return true;
}

// A native collision can leave a small animal at a corner with the safety
// footprint fractionally touching the wall. Walk toward a verified center,
// sweeping the same floor. Never allow new obstruction, missing data or a fall.
export function companionEgressTarget(typeAt,from,r,h,floor,air){
 const y=Math.floor(from.y+.06);if(Math.abs(from.y-y)>.16||!Number.isFinite(r)||!Number.isInteger(h))return null;
 function contacts(p){
  const blocked=new Set(),seen=new Set();
  for(const dx of [-r,r])for(const dz of [-r,r]){
   const x=Math.floor(p.x+dx),z=Math.floor(p.z+dz),k=x+','+z;if(seen.has(k))continue;seen.add(k);
   if(!floor.has(typeAt({x,y:y-1,z})))return null;
   for(let j=0;j<h;j++){const t=typeAt({x,y:y+j,z});if(!t)return null;if(!air.has(t)&&!(j===0&&t==='minecraft:redstone_wire'))blocked.add(x+','+(y+j)+','+z)}
  }
  return blocked;
 }
 const start=contacts(from);if(!start?.size)return null;
 const x=Math.floor(from.x),z=Math.floor(from.z),targets=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dz])=>({x:x+dx+.5,y,z:z+dz+.5})).sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z));
 for(const q of targets){
  const d=Math.hypot(q.x-from.x,q.z-from.z),end=contacts(q);if(d<.03||d>1.1||!end||end.size)continue;
  const steps=Math.max(5,Math.ceil(d*12));let okay=true;
  for(let i=1;i<=steps;i++){const t=i/steps,v=contacts({x:from.x+(q.x-from.x)*t,y,z:from.z+(q.z-from.z)*t});if(!v||[...v].some(k=>!start.has(k))){okay=false;break}}
  if(okay)return q
 }
 return null
}

// Only a verified downward step while catching up can use the faster pulse.
// The caller still rechecks support, clearance, the active corridor and timeout.
export function stairMotionSpeed(distance,fastDown=false){
 if(distance<=.06)return 0;
 return fastDown?Math.min(.20,Math.max(.045,distance*.30)):Math.min(.14,Math.max(.035,distance*.20));
}
