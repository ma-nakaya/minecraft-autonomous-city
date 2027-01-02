export const TIDAL_SPECIES='namine',TIDAL_RADIUS=.36,TIDAL_HEIGHT=.50;
const WATER=new Set(['minecraft:water','minecraft:flowing_water']),finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function tidalClear(read,p){
 if(!finite(p))return false;
 for(const dx of [-TIDAL_RADIUS,TIDAL_RADIUS])for(const dz of [-TIDAL_RADIUS,TIDAL_RADIUS])for(let y=Math.floor(p.y);y<=Math.floor(p.y+TIDAL_HEIGHT-.001);y++)if(!WATER.has(read({x:Math.floor(p.x+dx),y,z:Math.floor(p.z+dz)})))return false;
 return true;
}
export const tidalDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function tidalLine(read,a,b){if(!finite(a)||!finite(b))return false;const n=Math.max(1,Math.ceil(tidalDistance(a,b)*4));for(let i=0;i<=n;i++){const t=i/n;if(!tidalClear(read,{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}))return false}return true}
export function tidalSpawn(read,p,occupied){
 if(!finite(p)||!WATER.has(read(p)))return null;
 for(const dy of [0,-.5,.5,-1,1])for(const [x,z] of [[2.5,0],[-2.5,0],[0,2.5],[0,-2.5],[2,2],[-2,-2],[2,-2],[-2,2]]){const q={x:Math.floor(p.x+x)+.5,y:Math.floor(p.y+dy)+.15,z:Math.floor(p.z+z)+.5};if(tidalClear(read,q)&&!occupied(q))return q}return null;
}
export function tidalFollowGoal(read,owner,from){
 if(!finite(owner)||!finite(from)||!WATER.has(read(owner)))return null;
 const q={x:owner.x,y:owner.y+.45,z:owner.z};if(tidalClear(read,q))return q;
 return [{...q,y:q.y-1},{...q,y:q.y-.5},{...q,y:q.y-1.5}].find(v=>tidalClear(read,v))??null;
}
// Bounded collision-safe local step; never traverse a dry or obstructed cell.
export function tidalNext(read,from,to){
 if(!finite(from)||!finite(to)||!tidalClear(read,from))return null;
 const n=tidalDistance(from,to);if(n<.15)return null;
 const d=Math.min(.55,n),x=(to.x-from.x)/n,y=(to.y-from.y)/n,z=(to.z-from.z)/n;
 const options=[[x,y,z],[-z,y,x],[z,y,-x],[x,0,z],[x,.65,z],[x,-.65,z],[0,1,0],[0,-1,0]];
 for(const [dx,dy,dz] of options){const m=Math.hypot(dx,dy,dz);if(!m)continue;const q={x:from.x+dx*d/m,y:from.y+dy*d/m,z:from.z+dz*d/m};if(tidalLine(read,from,q))return q}
 return null;
}
export function tidalMissionProof(who,hasWreck,found,held,already){
 if(typeof who!=='string'||!who||!hasWreck||!found||held!=='lanternmap:binding_whistle'||already)return null;
 const h=seed=>{let v=seed;for(const c of who.normalize('NFC').toLowerCase()){v^=c.codePointAt(0);v=Math.imul(v,16777619)}return (v>>>0).toString(16).padStart(8,'0')};
 const wildId='mission:namine:'+h(2166136261)+h(1234567);return {species:TIDAL_SPECIES,kind:'mission',wildId,evidenceId:'contract:'+wildId};
}
