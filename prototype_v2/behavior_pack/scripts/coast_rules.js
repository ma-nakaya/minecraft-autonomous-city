export const WATER=new Set(['minecraft:water','minecraft:flowing_water']);
export const AIR='minecraft:air';
export function journal(raw,sha,count){
 if(raw===undefined)return null;
 try{const s=JSON.parse(raw);return s.v===1&&s.digest===sha&&['installing','complete'].includes(s.phase)&&Number.isInteger(s.cursor)&&s.cursor>=0&&s.cursor<=count&&(s.phase!=='complete'||s.cursor===count)?s:undefined}catch{return undefined}
}
export function insideWater(p,bounds,t){
 return Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&Number.isFinite(p?.z)&&p.x>=bounds[0]+1&&p.x<bounds[3]&&p.z>=bounds[2]+1&&p.z<bounds[5]&&p.y>=36&&p.y<=48&&WATER.has(t);
}
export function expectedTypes(a,i,cursor,existing,waterStart){
 if(i<cursor)return a[6]==='minecraft:water'?[...WATER]:[a[6]];
 if(existing&&i===cursor)return a[6]==='minecraft:water'?[AIR,...WATER]:[AIR,a[6]];
 if(existing&&cursor>=waterStart&&i>=waterStart)return [AIR,...WATER];
 return [AIR];
}

// Authenticated BDS player name, not transient entity ID or client nameTag.
// Per-person small world records survive rejoin; verify the principal against hash collisions.
const FOUND='lanternmap:coast.discoveries.v1.',MARKS=new Set(['shore','reef']);
function principal(p){const s=p?.name;if(typeof s!=='string'||s.length<1||s.length>128||!s.trim()||/[\u0000-\u001f\u007f|]/.test(s))throw Error('invalid player identity');return s.normalize('NFC').toLowerCase()}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(16).padStart(8,'0')}
export function coastRecordKey(p){const who=principal(p);return FOUND+hash('coast:'+who)+hash(who+':journal')}
function validRecord(r,who){return r?.v===1&&r.principal===who&&Array.isArray(r.found)&&r.found.every(n=>MARKS.has(n))&&new Set(r.found).size===r.found.length}
export function coastDiscoveries(w,p){try{const who=principal(p),raw=w.getDynamicProperty(coastRecordKey(p));if(raw===undefined)return [];const r=JSON.parse(raw);return validRecord(r,who)?r.found:undefined}catch{return undefined}}
export function saveCoastDiscovery(w,p,id){try{if(!MARKS.has(id))return false;const f=coastDiscoveries(w,p);if(!f)return false;if(f.includes(id))return true;const raw=JSON.stringify({v:1,principal:principal(p),found:[...f,id]}),key=coastRecordKey(p);w.setDynamicProperty(key,raw);return w.getDynamicProperty(key)===raw}catch{return false}}
