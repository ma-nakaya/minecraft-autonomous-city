// Hard cuts between surveyed viewpoints. Never interpolate across structures.
export const INTRO_SHOTS=Object.freeze([
 {at:0,location:{x:0.5,y:94,z:20.5},target:{x:0.5,y:72,z:0.5},title:'灯のない地図',subtitle:'空に浮かぶ街'},
 {at:120,location:{x:9.5,y:94,z:0.5},target:{x:12.5,y:72,z:4.5},title:'消えた人々',subtitle:'家族も記憶を失う'},
 {at:240,location:{x:28.5,y:98,z:-7.5},target:{x:42.5,y:74,z:-13.5},title:'異変のなぞ',subtitle:'何者かが動き出した'},
 {at:360,location:{x:0.5,y:77.5,z:13.5},target:{x:-4.5,y:73,z:12.5},title:'最初の一歩',subtitle:'配達台の灯をつけよう'}
]);
export function cameraVolume(location){
 const points=[];for(let x=-2;x<=2;x++)for(const y of [-1.5,-1,0,1,1.5])for(let z=-2;z<=2;z++)points.push({x:location.x+x,y:location.y+y,z:location.z+z});return points;
}
export function cameraRay(location,target){
 const n=Math.ceil(Math.hypot(location.x-target.x,location.y-target.y,location.z-target.z)*4),points=[];
 for(let i=0;i<n;i++){const t=i/n,remaining=(1-t)*Math.hypot(location.x-target.x,location.y-target.y,location.z-target.z);if(remaining<1)break;points.push({x:location.x+(target.x-location.x)*t,y:location.y+(target.y-location.y)*t,z:location.z+(target.z-location.z)*t})}return points;
}
export function introCameraSafe(shot,air){return [...cameraVolume(shot.location),...cameraRay(shot.location,shot.target)].every(air)}
export const INTRO_TICKS=440;
export const introIdentity=p=>typeof p?.name==='string'&&p.name.trim().length>0?p.name.normalize('NFC').toLowerCase():null;
export function introRead(raw,who){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['started','done','skipped'].includes(s.phase)&&(s.permissions===undefined||typeof s.permissions.move==='boolean'&&typeof s.permissions.look==='boolean')?s:undefined}catch{return undefined}}
export function introDecision({valid,current,initial,health,initialHealth,age,dimension,initialDimension}){if(!valid||dimension!==initialDimension||!Number.isFinite(health)||health<=0||health<initialHealth)return 'skip';if(!current||!initial||Math.hypot(current.x-initial.x,current.y-initial.y,current.z-initial.z)>3)return 'skip';if(age>=INTRO_TICKS)return 'done';return 'play'}
export function introShot(age){return INTRO_SHOTS.findLast?INTRO_SHOTS.findLast(s=>s.at<=age):[...INTRO_SHOTS].reverse().find(s=>s.at<=age)}
