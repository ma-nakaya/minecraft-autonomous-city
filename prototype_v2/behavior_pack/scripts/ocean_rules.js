import {WATER,AIR} from './coast_rules.js';
export const SEA_BOUNDS=Object.freeze({minX:-32,maxX:48,minZ:-207,maxZ:-143});
export const HOME=Object.freeze({x:13.5,y:-35,z:-181.5});
export const ENTITY='lanternmap:abyss_glider',TAG='abyss:';
export const RISK={acquire:94,retain:105,hear:7,cruise:.24,pursuit:.70,outer:.84,wind:10,tailWind:14,cooldown:58,damage:18,reach:6.8};
const inside=(p,b)=>p.x>=b.minX&&p.x<b.maxX&&p.z>=b.minZ&&p.z<b.maxZ;
export function seaArea(p){return p&&Number.isFinite(p.y)&&p.y>=-48&&p.y<-22&&inside(p,SEA_BOUNDS)}
export function seaWet(p,type){return seaArea(p)&&WATER.has(type)}
export function huntArea(p){return seaArea(p)&&p.x>=-24&&p.x<=39&&p.z>=-198&&p.z<=-159&&p.y>=-47&&p.y<=-24}
export function pursuitArea(p){return seaArea(p)}
export function beastArea(p){return p.x>=-22&&p.x<=37&&p.z>=-196&&p.z<=-162&&p.y>=-43&&p.y<=-28.8}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function goal(p){return {x:clamp(p.x,-22,37),y:clamp(p.y-1.3,-43,-28.9),z:clamp(p.z,-196,-162)}}
export function riskSpeed(p){return p.z<-186||p.x<-15||p.x>30?RISK.outer:RISK.pursuit}
export function currentZone(p){
 if(!seaArea(p))return null;
 if(p.z<=-202.0)return {kind:'loop',side:'north',target:{x:clamp(p.x,-19,30),y:p.y,z:-152.5},fallback:{x:clamp(p.x,-19,30),y:p.y,z:-196.5}}
 if(p.x<=-28.2)return {kind:'loop',side:'west',target:{x:37.5,y:p.y,z:clamp(p.z,-195,-164)},fallback:{x:-21.5,y:p.y,z:clamp(p.z,-195,-164)}}
 if(p.x>=44.2)return {kind:'loop',side:'east',target:{x:-21.5,y:p.y,z:clamp(p.z,-195,-164)},fallback:{x:37.5,y:p.y,z:clamp(p.z,-195,-164)}}
 if(p.z<=-199||p.x<=-25||p.x>=40)return {kind:'warning'};
 return null;
}
export function spawnRecord(raw){if(raw===undefined)return {v:1,gen:1,phase:'ready',due:0};try{const s=JSON.parse(raw);return s?.v===1&&Number.isSafeInteger(s.gen)&&s.gen>=1&&['ready','pending','alive','cooldown'].includes(s.phase)&&Number.isSafeInteger(s.due)&&s.due>=0&&(s.phase==='cooldown'||s.due===0)?s:null}catch{return null}}
export function spawnAllowed(s,now,observed,clear,count){return !!s&&observed&&clear&&count===0&&(s.phase==='ready'||s.phase==='cooldown'&&now>=s.due)}
export function tagOf(s){return TAG+s.gen}
export function nextSpawn(s){return {...s,gen:s.gen+(s.phase==='cooldown'?1:0),phase:'pending',due:0}}
export function markDeath(s,tag,now){return s?.phase==='alive'&&tag===tagOf(s)?{...s,phase:'cooldown',due:now+20*60000}:null}
export function chooseTarget(pos,players,retained){
 const known=players.find(v=>v.id===retained&&v.eligible&&(v.sensed||v.retainable===true)&&distance(pos,v.pos)<=RISK.retain);
 return known||players.filter(v=>v.eligible&&v.sensed&&distance(pos,v.pos)<=RISK.acquire).sort((a,b)=>distance(pos,a.pos)-distance(pos,b.pos))[0]||null
}
// Models use local -Z for the head and +Z for the long tail. Bedrock yaw 0
// faces world +Z; positive yaw turns toward -X. Attack frame locks at windup.
export function sightSamples(a,yaw){
 const angle=(Number.isFinite(yaw)?yaw:0)*Math.PI/180,f={x:-Math.sin(angle),z:Math.cos(angle)};
 return [0,3.3,-3.8,-6.7].map(v=>({x:a.x+f.x*v,y:a.y+1.45,z:a.z+f.z*v}));
}
export function attackFrame(beast,target,kind='bite'){
 const yaw=Math.atan2(beast.x-target.x,target.z-beast.z)*180/Math.PI+(kind==='tail'?180:0);
 return {yaw:((yaw+540)%360)-180,kind};
}
export function strikeVolume(target,beast,yaw,kind){
 if(!target||!beast||!Number.isFinite(yaw))return false;
 const a=yaw*Math.PI/180,dx=target.x-beast.x,dz=target.z-beast.z;
 const forward=dx*(-Math.sin(a))+dz*Math.cos(a),side=Math.abs(dx*Math.cos(a)+dz*Math.sin(a));
 // Jaw tip ~3.7 blocks forward; lunging bite encompasses approach and jaw.
 // Tail extends ~7.7 blocks aft, wide lateral sweep through its three joints.
 if(Math.abs(target.y-(beast.y+1.45))>2.8)return false;
 if(kind==='bite')return forward>=.6&&forward<=6.8&&side<=3.0;
 if(kind==='tail')return forward<=-.6&&forward>=-9.0&&side<=4.4;
 return false;
}
export function attackAllowed(target,beast,visible,eligible){const f=target&&attackFrame(beast,target);return !!f&&eligible&&visible&&strikeVolume(target,beast,f.yaw,f.kind)}
export function attackChoice(beast,target,previous){
 // Every other close approach can use the long tail; mouth is the first attack.
 const kind=previous==='bite'?'tail':'bite',f=attackFrame(beast,target,kind);
 // Begin inside the hit volume, leaving slack for inertia/contact and a short dodge.
 const r=Math.hypot(target.x-beast.x,target.z-beast.z);
 return r<=(kind==='bite'?6.15:8.3)&&Math.abs(target.y-(beast.y+1.45))<=2.4&&strikeVolume(target,beast,f.yaw,kind)?f:null;
}
export function verifyOptions(entry,index,cursor,resume,waterStart){
 const wet=entry[6]==='minecraft:water';
 if(index<cursor)return wet?[...WATER]:[entry[6]];
 if(resume&&(index===cursor||cursor>=waterStart&&index>=waterStart&&wet))return wet?[AIR,...WATER]:[AIR,entry[6]];
 return [AIR]
}
export function channelOptions(edit,index,cursor,resume,start){const before=edit[3],after=edit[4],types=after==='minecraft:water'?[...WATER]:[after],i=start+index;if(i<cursor)return types;if(resume&&i===cursor)return [before,...types];return [before]}

// Engine scales mob attack damage by difficulty. Easy was measured at 10 HP for raw 18.
export function damageForDifficulty(d){const k=String(d).toLowerCase();return k==='easy'?34:k==='hard'?12:k==='peaceful'?0:RISK.damage}

// Heading in world coordinates: server yaw 0 -> +Z. Geometry front is local -Z.
export const pursuitYaw=(a,b)=>Math.atan2(a.x-b.x,b.z-a.z)*180/Math.PI;
export function headingAlignment(yaw,dx,dz){const n=Math.hypot(dx,dz);if(!Number.isFinite(yaw)||!(n>.05))return null;const z=yaw*Math.PI/180;return (dx*-Math.sin(z)+dz*Math.cos(z))/n}
export function detourGoals(a,wanted){
 const dx=wanted.x-a.x,dz=wanted.z-a.z,n=Math.hypot(dx,dz);if(n<.1)return [];
 const f={x:dx/n,z:dz/n},dy=Math.max(-1.6,Math.min(1.6,wanted.y-a.y));
 // Direct step already failed; try short vertical/diagonal alternatives first.
 const out=[];
 for(const y of [1.2,-1.2])out.push({x:a.x+f.x*1.6,y:a.y+y,z:a.z+f.z*1.6});
 for(const angle of [45,-45,85,-85]){const t=angle*Math.PI/180;out.push({x:a.x+(f.x*Math.cos(t)-f.z*Math.sin(t))*2,y:a.y+dy*.35,z:a.z+(f.x*Math.sin(t)+f.z*Math.cos(t))*2})}
 return out;
}
