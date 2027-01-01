export const initialRush=()=>({phase:'idle',until:0,id:null,aim:null,origin:null,hit:[]});
const finite=p=>p&&['x','y','z'].every(k=>Number.isFinite(p[k]));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function beginRush(now,origin,target){
 if(!finite(origin)||!finite(target?.pos)||!target.id)return null;
 const dx=target.pos.x-origin.x,dz=target.pos.z-origin.z,n=Math.hypot(dx,dz);
 if(n<.15||n>6.5||Math.abs(target.pos.y-origin.y)>1.2)return null;
 return {phase:'tell',until:now+24,id:target.id,aim:{x:dx/n,z:dz/n},origin:{...origin},hit:[]};
}
export function rushStep(r,now,actual,clear,interrupted=false){
 if(r.phase==='idle')return {kind:'idle',r};
 if(r.phase==='recover')return now>=r.until?{kind:'idle',r:initialRush()}:{kind:'recover',r};
 const recover=()=>({kind:'recover',r:{...r,phase:'recover',until:now+34}});
 if(interrupted||!finite(actual))return recover();
 if(r.phase==='tell'){if(now<r.until)return {kind:'tell',r};return clear?{kind:'rush',r:{...r,phase:'rush',origin:{...actual},until:now+18}}:recover()}
 if(!clear)return recover();
 if(now>=r.until||dist(actual,r.origin)>6)return recover();
 return {kind:'rush',r};
}
export function rushContact(from,to,p,radius=1.15){
 if(!finite(from)||!finite(to)||!finite(p)||Math.abs(p.y-to.y)>1.05)return false;
 const dx=to.x-from.x,dz=to.z-from.z,l=dx*dx+dz*dz;
 const t=l>0?Math.max(0,Math.min(1,((p.x-from.x)*dx+(p.z-from.z)*dz)/l)):0;
 return Math.hypot(p.x-from.x-t*dx,p.z-from.z-t*dz)<=radius;
}

export function closeFront(a,aim,p){if(!finite(a)||!finite(p)||!aim||Math.abs(a.y-p.y)>.9)return false;const x=p.x-a.x,z=p.z-a.z,d=Math.hypot(x,z);return d<=1.45&&d>.08&&(x*aim.x+z*aim.z)/d>=.65}
