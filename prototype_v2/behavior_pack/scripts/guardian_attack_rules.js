// Native shrine guardian: no automatic hits, fixed telegraph geometry and actual actor positions.
export const GUARDIAN_ATTACKS=Object.freeze({
 bite:Object.freeze({reach:3.25,wind:20,recovery:38,damage:4,arc:.28,height:1.8}),
 wave:Object.freeze({reach:4.8,wind:28,recovery:46,damage:4,height:.86}),
 furyBite:Object.freeze({reach:3.45,wind:16,recovery:31,damage:5,arc:.25,height:1.8}),
 furyWave:Object.freeze({reach:5.4,wind:24,recovery:42,damage:5,height:.86})
});
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite),wave=k=>k==='wave'||k==='furyWave';
export function guardianPattern(attempt,hp,max){
 if(!Number.isSafeInteger(attempt)||attempt<0||!Number.isFinite(hp)||!Number.isFinite(max)||max<=0)return null;
 const fury=hp/max<=.5;return fury?(attempt%2===0?'furyWave':'furyBite'):(attempt%3===2?'wave':'bite');
}
export function reserveGuardianAttack(key,origin,target,tick){
 if(!Object.hasOwn(GUARDIAN_ATTACKS,key)||!finite(origin)||!finite(target)||!Number.isSafeInteger(tick))return null;
 const c=GUARDIAN_ATTACKS[key],dx=target.x-origin.x,dz=target.z-origin.z,h=Math.hypot(dx,dz);
 if(h<.05&&!wave(key))return null;
 return {key,origin:{x:origin.x,y:origin.y,z:origin.z},direction:{x:h<.05?0:dx/h,z:h<.05?1:dz/h},due:tick+c.wind,started:tick};
}
export function guardianAttackHits(attack,p,actualOrigin,clear){
 if(!attack||!finite(p)||!finite(actualOrigin)||!finite(attack.origin)||!clear)return false;
 const c=GUARDIAN_ATTACKS[attack.key];if(!c||Math.hypot(actualOrigin.x-attack.origin.x,actualOrigin.y-attack.origin.y,actualOrigin.z-attack.origin.z)>.85)return false;
 const a=attack.origin,dx=p.x-a.x,dz=p.z-a.z,dy=p.y-a.y,dist=Math.hypot(dx,dz);
 if(dist>c.reach||dy<-.45||dy>c.height)return false;
 if(wave(attack.key))return true;
 // An actor crossing behind the fixed direction after the warning can evade the bite.
 return dist<.2||(dx*attack.direction.x+dz*attack.direction.z)/dist>=c.arc;
}
export function guardianAttackMarkers(attack){
 if(!attack||!finite(attack.origin)||!GUARDIAN_ATTACKS[attack.key])return [];
 const a=attack.origin,c=GUARDIAN_ATTACKS[attack.key],n=wave(attack.key)?16:7,theta=Math.atan2(attack.direction.z,attack.direction.x),half=Math.acos(c.arc??0);
 return Array.from({length:n},(_,i)=>{const t=wave(attack.key)?i*2*Math.PI/n:theta-half+2*half*i/(n-1);return {x:a.x+Math.cos(t)*c.reach,y:a.y+.10,z:a.z+Math.sin(t)*c.reach}});
}
export const guardianWave=wave;
