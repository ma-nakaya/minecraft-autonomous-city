// Each shot moves only inside its own surveyed, short continuous corridor.
// Hard cuts between corridors are intentional; never interpolate between shots.
const vec=(x,y,z)=>({x,y,z});
export const INTRO_TICKS=260;
export const FIRST_SWITCH=vec(-2.5,72.6,13.5);
export const FIRST_TAG=vec(-3.5,72.75,13.5);
export const introGuide=goal=>goal==='inspect'?{target:FIRST_TAG,subtitle:'光の下の札をしらべよう',action:'灯の下の荷札をタップ'}:goal==='report'?{target:FIRST_TAG,subtitle:'ナギに知らせよう',action:'ナギに荷札のことを知らせよう'}:goal==='light'?{target:FIRST_SWITCH,subtitle:'配達台の灯をつけよう',action:'配達台のスイッチをタップ'}:{target:FIRST_SWITCH,subtitle:'最初の手がかりを探そう',action:'近くの光をしらべよう'};
export const INTRO_SHOTS=Object.freeze([
 {at:0,end:70,location:vec(.5,83,20.5),to:vec(-.5,80,18.5),target:vec(.5,72.5,10.5),title:'メモリア',subtitle:'失われた世界'},
 {at:70,end:180,location:vec(-2.5,73.6,12.5),to:vec(-2.5,73.6,14.5),target:vec(-3.5,72.75,13.5),title:'消えゆく名前',subtitle:'この札に何が？'},
 {at:180,end:260,location:vec(1.55,73.25,13.5),to:vec(.65,72.65,13.5),target:FIRST_SWITCH,title:'最初の一歩',subtitle:'配達台の灯をつけよう'}
]);
const lerp=(a,b,t)=>vec(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
export function cameraVolume(location){const points=[];for(const x of [-.45,0,.45])for(const y of [-.45,0,.45])for(const z of [-.45,0,.45])points.push(vec(location.x+x,location.y+y,location.z+z));return points}
export function cameraRay(location,target){const dist=Math.hypot(location.x-target.x,location.y-target.y,location.z-target.z),n=Math.max(1,Math.ceil(dist*8)),points=[];for(let i=0;i<n;i++){const t=i/n;if((1-t)*dist<.6)break;points.push(lerp(location,target,t))}return points}
export function introCameraSafe(shot,air){return [...cameraVolume(shot.location),...cameraRay(shot.location,shot.target)].every(air)}
export function introSweepSafe(from,to,target,air){const n=Math.max(1,Math.ceil(Math.hypot(from.x-to.x,from.y-to.y,from.z-to.z)*8));for(let i=0;i<=n;i++)if(!introCameraSafe({location:lerp(from,to,i/n),target},air))return false;return true}
export function introFrame(shot,age){const t=Math.max(0,Math.min(1,(age-shot.at)/(shot.end-shot.at)));return {...shot,location:lerp(shot.location,shot.to,t)}}
export function finalIntroShot(p,goal='light'){const g=introGuide(goal),dx=g.target.x-p.x,dz=g.target.z-p.z,n=Math.hypot(dx,dz);if(n<.4)return null;return {...INTRO_SHOTS[2],target:g.target,subtitle:g.subtitle,location:vec(p.x-dx/n*1.05,p.y+2.25,p.z-dz/n*1.05),to:vec(p.x-dx/n*.15,p.y+1.65,p.z-dz/n*.15)}}
export function finalRotation(p,goal='light'){const t=introGuide(goal).target,dx=t.x-p.x,dz=t.z-p.z,dy=t.y-(p.y+1.65);return {x:-Math.atan2(dy,Math.hypot(dx,dz))*180/Math.PI,y:Math.atan2(-dx,dz)*180/Math.PI}}
export const introIdentity=p=>typeof p?.name==='string'&&p.name.trim().length>0?p.name.normalize('NFC').toLowerCase():null;
const hotbar=i=>Number.isInteger(i)&&i>=0&&i<=8;
export function introRead(raw,who){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['started','done','skipped'].includes(s.phase)&&(s.permissions===undefined||typeof s.permissions.move==='boolean'&&typeof s.permissions.look==='boolean')&&(s.skip===undefined||hotbar(s.skip.slot)&&hotbar(s.skip.selected))?s:undefined}catch{return undefined}}
export function introDecision({valid,current,initial,health,initialHealth,age,dimension,initialDimension}){if(!valid||dimension!==initialDimension||!Number.isFinite(health)||health<=0||health<initialHealth)return 'skip';if(!current||!initial||Math.hypot(current.x-initial.x,current.y-initial.y,current.z-initial.z)>3)return 'skip';if(age>=INTRO_TICKS)return 'done';return 'play'}
export function introShot(age){return [...INTRO_SHOTS].reverse().find(s=>s.at<=age)}
export const INTRO_SKIP='lanternmap:intro_skip',SKIP_OWNER='lanternmap:intro.skip.owner';
export function skipSlot(inv,selected){if(!inv||!hotbar(selected))return null;for(let i=0;i<9;i++)if(!inv.getItem(i))return {slot:i,selected};return null}
export const ownedSkip=(it,who)=>it?.typeId===INTRO_SKIP&&it.amount===1&&it.getDynamicProperty(SKIP_OWNER)===who;
