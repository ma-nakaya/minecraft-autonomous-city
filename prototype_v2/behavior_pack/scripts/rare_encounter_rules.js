export const ZONE={x0:322.42,x1:325.58,z0:-249.58,z1:-243.42,y:-57};
export const SPAWN={x:324.5,y:-57,z:-244.5};
export const ROLL_MS=30000,COOLDOWN_MS=600000,LIFE_MS=120000,GRACE_MS=3200;
export const inRareZone=q=>!!q&&q.x>=ZONE.x0&&q.x<=ZONE.x1&&q.z>=ZONE.z0&&q.z<=ZONE.z1&&Math.abs(q.y-ZONE.y)<.7;
export const roadEscape=q=>!!q&&q.x>=322&&q.x<326&&q.z>=-253&&q.z<-250&&Math.abs(q.y-ZONE.y)<.7;
export const night=t=>Number.isFinite(t)&&t>=13000&&t<=22500;
const num=x=>Number.isSafeInteger(x)&&x>=0;
export function rareState(raw){if(raw===undefined)return {v:1,gen:0,phase:'idle',nextAt:0,expires:0,started:0};try{const s=JSON.parse(raw);return s?.v===1&&num(s.gen)&&['idle','reserved','active','retiring','cooldown'].includes(s.phase)&&num(s.nextAt)&&num(s.expires)&&num(s.started)?s:null}catch{return null}}
export const canRoll=(s,now,time,eligible)=>!!s&&['idle','cooldown'].includes(s.phase)&&now>=s.nextAt&&night(time)&&eligible;
export const rollHit=r=>Number.isFinite(r)&&r>=0&&r<.12;
export const reserveRare=(s,now)=>({...s,gen:s.gen+1,phase:'reserved',started:now,expires:now+LIFE_MS,nextAt:now+COOLDOWN_MS});
export const coolRare=(s,now)=>({...s,phase:'cooldown',nextAt:Math.max(s.nextAt,now+COOLDOWN_MS)});
export const rareTag=g=>'rare:northwood:'+g;
const who=n=>typeof n==='string'&&n.trim()&&n.length<=80?n.normalize('NFC').toLowerCase():null;
export const rareKey=n=>who(n)?'lanternmap:rare.northwood.player.v1.'+encodeURIComponent(who(n)):null;
export function rareReceipt(raw,n){const w=who(n);if(!w)return null;if(raw===undefined)return {v:1,who:w,gen:0,warnedAt:0,seen:false,escaped:false,defeated:false,seenCount:0,escapeCount:0,defeatCount:0};try{const s=JSON.parse(raw);return s?.v===1&&s.who===w&&['gen','warnedAt','seenCount','escapeCount','defeatCount'].every(k=>num(s[k]))&&['seen','escaped','defeated'].every(k=>typeof s[k]==='boolean')?s:null}catch{return null}}
export function warnRare(s,gen,now){return s&&s.gen<gen?{...s,gen,warnedAt:now,seen:false,escaped:false,defeated:false}:s?.gen===gen?s:null}
export function markRare(s,gen,kind){if(!s||s.gen!==gen||!['seen','escaped','defeated'].includes(kind)||kind==='escaped'&&!s.seen)return null;if(s[kind])return s;const count={seen:'seenCount',escaped:'escapeCount',defeated:'defeatCount'}[kind];return {...s,[kind]:true,[count]:s[count]+1}}
