export const lifeTag=(s,r)=>'northlife:'+s.id+':'+r.gen;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const coord=q=>Math.floor(q.x)+','+Math.floor(q.z);
export const allowed=(area,q,tol=.9)=>{const y=area.get(coord(q));return Number.isFinite(y)&&Math.abs(q.y-y)<=tol};
export const center=q=>({x:q[0]+.5,y:q[1],z:q[2]+.5});
export function escapeGoal(area,from,threat,neighbors=[]){
 const rows=[];for(const [code,y] of area){const [x,z]=code.split(',').map(Number),q={x:x+.5,y,z:z+.5},d=distance(q,from);if(d>=1.2&&d<=4.5&&distance(q,threat)>distance(from,threat)+.5&&neighbors.every(v=>distance(q,v)>=1.15))rows.push({q,score:distance(q,threat)-d*.3-Math.abs(q.y-from.y)*.15})}
 return rows.sort((a,b)=>b.score-a.score)[0]?.q??null;
}
export const hungry=(r,now)=>r.lastMeal===0||now-r.lastMeal>60000;
export const initialStrike=()=>({target:null,until:0,cooldown:0});
export function strike(m,now,target,range,visible,inside,{reach=2.4,tellTicks=12,cooldownTicks=28}={}){
 if(m.until>0){if(now<m.until)return {kind:'warn',m};return {kind:target===m.target&&inside&&visible&&range<=reach?'hit':'miss',m:{target:null,until:0,cooldown:now+cooldownTicks}}}
 if(!target||!inside)return {kind:'idle',m};
 if(now<m.cooldown)return {kind:'cooldown',m};
 return range<=reach&&visible?{kind:'tell',m:{target,until:now+tellTicks,cooldown:0}}:{kind:'pursue',m};
}
export const CAMP_STRIKE=Object.freeze({reach:2.7,tellTicks:10,cooldownTicks:22});
export function campTargetAllowed(area,q){
 if(!q||!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.z))return false;
 const x=Math.floor(q.x),z=Math.floor(q.z);
 // The camp is bounded independently from the adjoining safe approach road.
 if(x<231||x>243||z< -285||z> -274)return false;
 return [[0,0],[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dz])=>{
  const y=area.get((x+dx)+','+(z+dz));return Number.isFinite(y)&&Math.abs(q.y-y)<=1.4
 });
}
export function campApproachCandidates(area,from,target){
 if(!target)return [];
 const x=Math.floor(target.x),z=Math.floor(target.z),out=[];
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
  const y=area.get((x+dx)+','+(z+dz));if(!Number.isFinite(y))continue;
  const q={x:x+dx+.5,y,z:z+dz+.5},d=distance(q,target);
  if(d>=.85&&d<=2.55&&distance(q,from)>.22)out.push({q,score:distance(q,from)+Math.abs(d-1.75)*.6});
 }
 return out.sort((a,b)=>a.score-b.score).slice(0,8).map(v=>v.q);
}
