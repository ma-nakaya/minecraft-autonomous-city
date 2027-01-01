export const mineTag=(id,s)=>'mine:'+id+':'+s.gen;
export const zoneContains=(q,z)=>q.x>=z[0]+.35&&q.x<=z[1]+.65&&q.z>=z[2]+.35&&q.z<=z[3]+.65&&Math.abs(q.y-51)<1.1;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const initialAttack=()=>({target:null,until:0,cooldown:0});
export function mineAttack(m,now,target,range,visible,inside){
 if(m.until>0){
  if(now<m.until)return {kind:'warn',m};
  return {kind:target&&target===m.target&&inside&&visible&&range<=2.2?'hit':'miss',m:{target:null,until:0,cooldown:now+32}}
 }
 if(!target||!inside)return {kind:'idle',m};
 if(now<m.cooldown)return {kind:'cooldown',m};
 return visible&&range<=2.2?{kind:'tell',m:{target,until:now+14,cooldown:0}}:{kind:'pursue',m}
}
export function fleePoint(q,threat,zone){
 const dx=q.x-threat.x,dz=q.z-threat.z,d=Math.hypot(dx,dz);if(d<.01)return null;
 return {x:Math.max(zone[0]+.5,Math.min(zone[1]+.5,q.x+dx/d*1.5)),y:51,z:Math.max(zone[2]+.5,Math.min(zone[3]+.5,q.z+dz/d*1.5))}
}
