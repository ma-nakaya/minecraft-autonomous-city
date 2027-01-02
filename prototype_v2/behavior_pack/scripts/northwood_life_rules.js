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

// Slot-stable game roles. Same creature identity and persistent generation.
export const campRole=s=>s?.id==='camp_0_1'?'thrower':'club';
export const CAMP_THROW=Object.freeze({reach:6.5,tellTicks:15,cooldownTicks:36});
export const campRoleCode=s=>campRole(s)==='thrower'?1:0;
export const campRangedEligible=(role,range)=>role==='thrower'&&Number.isFinite(range)&&range>=1.8&&range<=CAMP_THROW.reach;

// Game voxel check for the next short native movement step; unloaded cells block it.
export function campPebbleBlocked(from,delta,read){
 if(!from||!delta||![from.x,from.y,from.z,delta.x,delta.y,delta.z].every(Number.isFinite))return true;
 const len=Math.hypot(delta.x,delta.y,delta.z);if(len>3)return true;
 const n=Math.max(1,Math.ceil(len*8));
 for(let i=0;i<=n;i++){const t=i/n,q={x:from.x+delta.x*t,y:from.y+delta.y*t,z:from.z+delta.z*t};if(!['minecraft:air','minecraft:water','minecraft:flowing_water'].includes(read(q)))return true}
 return false;
}

// Camp is a home/rest location, not an aggro boundary. Actual ground-world
// eligibility, range, orientation and voxel sight govern detection.
export const CAMP_VISION=Object.freeze({acquire:16,retain:25,hear:0,memory:120,halfAngle:80});
export function campWorldTarget(q){return !!q&&[q.x,q.y,q.z].every(Number.isFinite)&&q.y< -12}
export function campSightCone(from,target,yaw,halfAngle=CAMP_VISION.halfAngle){
 if(!campWorldTarget(from)||!campWorldTarget(target)||!Number.isFinite(yaw))return false;
 const dx=target.x-from.x,dz=target.z-from.z,n=Math.hypot(dx,dz);if(n<.05)return true;
 const a=yaw*Math.PI/180;return (-Math.sin(a)*dx+Math.cos(a)*dz)/n>=Math.cos(halfAngle*Math.PI/180);
}
export function campFieldApproach(from,target){
 if(!campWorldTarget(from)||!campWorldTarget(target))return [];
 const x=Math.floor(target.x),z=Math.floor(target.z),y=Math.floor(target.y+.06),out=[];
 for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(const dy of [0,-1,1]){
  const q={x:x+dx+.5,y:y+dy,z:z+dz+.5},d=distance(q,target);
  if(d>=1.1&&d<=2.7&&distance(q,from)>.22)out.push({q,score:distance(q,from)+Math.abs(d-1.75)*.8+Math.abs(dy)*.8});
 }
 return out.sort((a,b)=>a.score-b.score).slice(0,18).map(v=>v.q);
}

// A guard can share only a verified observation. Receivers examine the last seen
// position, not the target's current unseen location; no permanent group aggro.
export function campAlarmLock({recipient,from,alarm,now,targets,range=12,seenUntil=null}){
 if(!alarm||alarm.source===recipient||alarm.until<=now||alarm.until===seenUntil||!campWorldTarget(from)||!campWorldTarget(alarm.origin)||!campWorldTarget(alarm.last)||distance(from,alarm.origin)>range||!targets.some(t=>t.id===alarm.id))return null;
 return {id:alarm.id,last:{...alarm.last},until:Math.min(alarm.until,now+80)};
}
