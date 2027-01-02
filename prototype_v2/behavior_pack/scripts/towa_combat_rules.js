// Towa chapter only. Explicit sanctuaries are independent of the old ecology
// slot/generation ledger; no terrain edits, fake encounters or teleport motion.
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const inRect=(p,x0,x1,z0,z1)=>p.x>=x0&&p.x<=x1&&p.z>=z0&&p.z<=z1;
export const TOWA_RETURN_PADS=Object.freeze([
 Object.freeze({x:14.5,y:71,z:21.5}),Object.freeze({x:9.5,y:71,z:21.5}),
 Object.freeze({x:19.5,y:71,z:21.5}),Object.freeze({x:17.5,y:71,z:19.5})
]);
export const TOWA_LEGACY_RETURN_PADS=Object.freeze([
 {x:14.5,y:71,z:25.5},{x:10.5,y:71,z:24.5},{x:18.5,y:71,z:24.5}
]);
// The old pads remain safe along their *northward exit corridor*, even if
// someone last logged out there. A sanctuary is not merely an aggro mask.
const SANCTUARY_RECTS=Object.freeze([
 [-23,28.5,-23.6,24.25], // public town, inn, shop, respawn
 [-21,1,23,28.5],       // novice capture grove
 [23.0,36,24.0,29.0],   // ridge trail approach
 // Old exit pads and their northward corridors, including both sides of the
 // solid gate block. Wide enough for a player to walk around the gate.
 [13.1,15.9,23.8,26.10],[9.65,11.35,23.8,25.15],[17.65,19.35,23.8,25.15],
]);
export function towaSanctuary(p){
 return !!finite(p)&&p.y>=70.5&&p.y<=74.4&&SANCTUARY_RECTS.some(a=>inRect(p,...a));
}
export function towaSanctuaryFootprint(p,r=.68){
 if(!finite(p))return true;
 return p.y>=70.5&&p.y<=74.4&&SANCTUARY_RECTS.some(([x0,x1,z0,z1])=>p.x+r>=x0&&p.x-r<=x1&&p.z+r>=z0&&p.z-r<=z1);
}
export const towaPredator=slot=>slot?.species==='rekkyu'&&['westSouth','westNorth'].includes(slot.zone);
export const TOWA_FIELD_RISK=Object.freeze({
 boundary:Object.freeze({level:1,name:'boundary',acquire:8,retain:12,hear:2.3,memory:3600,speed:.34,windup:800,grace:1000,cooldown:2150,damage:2}),
 fringe:Object.freeze({level:2,name:'fringe',acquire:12,retain:18,hear:3.4,memory:6000,speed:.45,windup:650,grace:850,cooldown:1850,damage:3}),
 outer:Object.freeze({level:3,name:'outer',acquire:16,retain:22,hear:4.5,memory:8500,speed:.55,windup:550,grace:650,cooldown:1600,damage:3}),
});
export const TOWA_TUTORIAL=Object.freeze({reach:2.0,windup:16,cooldown:32,damage:2,speed:.27});
export const TOWA_COMPANION=Object.freeze({fight:.35,catchUp:.26});
// City streets, actual underground stairs and rooms. Owner breadcrumbs are
// bounded to this local region, not cross-world teleportation.
export const towaFollowArea=p=>!!finite(p)&&p.y>=65.5&&p.y<=74.4&&inRect(p,-25,30,-30,31);
export function towaCombatPosition(p){
 if(!finite(p))return false;
 return p.y>=70.5&&p.y<=73.3&&inRect(p,-24,28.5,-29,29)
  ||Math.abs(p.y-66)<.65&&inRect(p,-23.8,-18.0,12.75,18)
  ||Math.abs(p.y-57)<.65&&inRect(p,4.5,26.5,14.5,29.5);
}
export function towaCombatTarget(type,p){return towaCombatPosition(p)&&['lanternmap:rekkyu','lanternmap:pipe_shell','lanternmap:trial_guardian'].includes(type)}
const brake=e=>{try{const v=e.getVelocity();e.applyImpulse({x:-v.x,y:0,z:-v.z})}catch{}};
// Region-local horizontal impulse. A full 4-tick projected sweep is freshly
// checked at <=.22m steps before an impulse, not only its first .3m. Never
// jump, teleport, or enter an unloaded cell. Slow at obstacles and corners.
export function combatPulse(entity,goal,{speed,clear,period=4,detour=false}={}){
 try{
  const a=entity.location;if(!finite(a)||!finite(goal)||Math.abs(a.y-goal.y)>.35||!Number.isFinite(speed)||speed<=0||speed>.65||!Number.isFinite(period)||period<1||period>5||!clear(a)){brake(entity);return false}
  const dx=goal.x-a.x,dz=goal.z-a.z,n=Math.hypot(dx,dz);
  if(n<.095){brake(entity);return true}
  const angles=detour&&n>.65?[0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3]:[0];
  for(const scale of [1,.65,.40])for(const angle of angles){
   const ux=(dx*Math.cos(angle)-dz*Math.sin(angle))/n,uz=(dx*Math.sin(angle)+dz*Math.cos(angle))/n;
   const s=Math.min(speed*scale,n/period),stride=s*period,steps=Math.max(1,Math.ceil(stride/.22));
   let ok=true;for(let k=1;k<=steps;k++){const f=k/steps;if(!clear({x:a.x+ux*stride*f,y:a.y,z:a.z+uz*stride*f})){ok=false;break}}
   if(!ok)continue;
   const v=entity.getVelocity();entity.applyImpulse({x:ux*s-v.x,y:0,z:uz*s-v.z});
   try{entity.setRotation({x:0,y:Math.atan2(-ux,uz)*180/Math.PI})}catch{}
   return true;
  }
 }catch{}
 brake(entity);return false;
}
