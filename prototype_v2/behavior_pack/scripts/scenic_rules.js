export const SKY_ZONES=Object.freeze([
 {id:"west",type:"lanternmap:cloud_swift",name:"雲燕",center:{x:0,y:89,z:8},rx:13,rz:11,dy:2,start:0,end:12000,count:3,speed:.24},
 {id:"east",type:"lanternmap:sailfin",name:"夕帆魚",center:{x:65,y:83,z:16},rx:12,rz:9,dy:2,start:10000,end:18000,count:1,speed:.16}
]);
export const SKY_CAP=SKY_ZONES.reduce((s,z)=>s+z.count,0),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const activeAt=(zone,t)=>Number.isFinite(t)&&t>=zone.start&&t<zone.end;
export const slotTag=(z,i)=>"sky:"+z.id+":"+i;
export const inFlight=(z,p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x-z.center.x)<=z.rx+5&&Math.abs(p.z-z.center.z)<=z.rz+5&&Math.abs(p.y-z.center.y)<=z.dy+4;
export function course(z,i,tick){
 // a small, spaced formation follows a common orbit; not player-relative
 const a=tick*(z.count>1?.008:.0055)-i*.23;
 return {x:z.center.x+(z.rx-i*.65)*Math.cos(a),y:z.center.y+z.dy*Math.sin(a*1.3)+i*.5,z:z.center.z+(z.rz-i*.65)*Math.sin(a)};
}
export function steer(p,target,speed){
 const n=distance(p,target);if(!Number.isFinite(n)||n<.06)return {x:0,y:0,z:0};
 const k=Math.min(speed,n*.22)/n;return {x:(target.x-p.x)*k,y:(target.y-p.y)*k,z:(target.z-p.z)*k}
}
export function chunkSamples(z){
 const a=[];for(let x=Math.floor((z.center.x-z.rx-5)/16);x<=Math.floor((z.center.x+z.rx+5)/16);x++)for(let q=Math.floor((z.center.z-z.rz-5)/16);q<=Math.floor((z.center.z+z.rz+5)/16);q++)a.push({x:x*16+8,y:z.center.y,z:q*16+8});return a
}

// One synchronous motion slice only: never reuse block or unloaded evidence across ticks.
export function flightProbe(read,metrics={probeRequests:0,probeReads:0}){
 const cache=new Map();
 return p=>{
  const q={x:Math.floor(p.x),y:Math.floor(p.y+1e-4),z:Math.floor(p.z)},key=q.x+','+q.y+','+q.z;
  metrics.probeRequests++;
  if(!cache.has(key)){metrics.probeReads++;cache.set(key,read(q))}
  return cache.get(key)
 }
}
const AIR=new Set(['minecraft:air','minecraft:cave_air','minecraft:void_air']);
export function clearFlight(p,z,probe){
 if(!inFlight(z,p))return false;
 const r=z.count===1?1.4:.8;
 return [[0,0],[-r,0],[r,0],[0,-r],[0,r],[-r,-r],[r,r],[-r,r],[r,-r]].every(([x,w])=>[0,.8,-.4].every(y=>AIR.has(probe({x:p.x+x,y:p.y+y,z:p.z+w}))))
}
