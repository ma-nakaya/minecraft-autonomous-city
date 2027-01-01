export const INTRO_SHOTS=Object.freeze([
 {at:0,location:{x:0.5,y:83,z:13.5},target:{x:0.5,y:72,z:0.5},title:'灯のない地図',subtitle:'ここは空に浮かぶ、小さな町。'},
 {at:120,location:{x:9.5,y:81,z:5.5},target:{x:16.5,y:72,z:16.5},title:'消えていく記憶',subtitle:'町で人が姿を消し、家族さえ思い出せなくなっていく。'},
 {at:240,location:{x:28.5,y:84,z:-7.5},target:{x:92.5,y:81,z:-15.5},title:'失われた道を探そう',subtitle:'誰かが起こした異変なら、止められるかもしれない。'},
 {at:360,location:{x:3.5,y:78,z:14.5},target:{x:16.5,y:72,z:16.5},title:'最初の一歩',subtitle:'光をたどって、なくなった人への荷札をしらべよう。'}
]);
export const INTRO_TICKS=440;
export const introIdentity=p=>typeof p?.name==='string'&&p.name.trim().length>0?p.name.normalize('NFC').toLowerCase():null;
export function introRead(raw,who){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.who===who&&['started','done','skipped'].includes(s.phase)&&(s.permissions===undefined||typeof s.permissions.move==='boolean'&&typeof s.permissions.look==='boolean')?s:undefined}catch{return undefined}}
export function introDecision({valid,current,initial,health,initialHealth,age,dimension,initialDimension}){if(!valid||dimension!==initialDimension||!Number.isFinite(health)||health<=0||health<initialHealth)return 'skip';if(!current||!initial||Math.hypot(current.x-initial.x,current.y-initial.y,current.z-initial.z)>3)return 'skip';if(age>=INTRO_TICKS)return 'done';return 'play'}
export function introShot(age){return INTRO_SHOTS.findLast?INTRO_SHOTS.findLast(s=>s.at<=age):[...INTRO_SHOTS].reverse().find(s=>s.at<=age)}
