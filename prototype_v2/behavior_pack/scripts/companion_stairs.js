// Footprint clearance on a one-block, actually supported stair transition.
// A level-floor test on an interpolated point rejects mixed heights even though
// there is a continuous staircase underneath the animal. Never allow a gap, wall
// or unsupported footprint, nor a diagonal or jump of more than one block.
export function stairSweep(typeAt,from,to,r,h,floor,air){
 const y0=Math.floor(from.y+.06),y1=Math.floor(to.y+.06),top=Math.max(y0,y1);
 const dx=Math.abs(to.x-from.x),dz=Math.abs(to.z-from.z),n=Math.hypot(dx,dz);
 if(![1].includes(Math.abs(y1-y0))||n<.04||n>1.65||Math.min(dx,dz)>.38||!Number.isFinite(r)||!Number.isInteger(h))return false;
 const sample=(x,z)=>{
  // Every column supports feet at one of the two adjoining levels. At the
  // upper level the entire animal body must have clearance for the hop.
  const hi=typeAt({x,y:top-1,z}),lo=typeAt({x,y:top-2,z});
  if(!floor.has(hi)&&!(air.has(hi)&&floor.has(lo)))return false;
  for(let i=0;i<h;i++)if(!air.has(typeAt({x,y:top+i,z})))return false;
  return true;
 };
 for(let i=0;i<=Math.max(4,Math.ceil(n*8));i++){const t=i/Math.max(4,Math.ceil(n*8)),x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
  for(const a of [-r,0,r])for(const b of [-r,0,r])if(!sample(Math.floor(x+a),Math.floor(z+b)))return false;
 }
 return true;
}
