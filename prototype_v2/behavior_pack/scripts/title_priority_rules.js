export function titleTicks(o){
 const n=[o?.fadeInDuration,o?.stayDuration,o?.fadeOutDuration].reduce((s,v)=>s+(Number.isFinite(v)?Math.max(0,v):0),0);
 return Math.max(10,n||60);
}
export const leaseUntil=(now,o)=>now+titleTicks(o);
export const leaseActive=(until,now)=>Number.isFinite(until)&&now<until;
export const activeStoryTitle=(p,leases,now)=>{
 const until=leases.get(p.id);
 if(!leaseActive(until,now)){leases.delete(p.id);return false}
 return true;
};
