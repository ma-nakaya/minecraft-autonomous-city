// One bounded generation ledger. Facts are issued exclusively by server hurt/death events.
export const TUTORIAL_COOP_KEY='lanternmap:tutorial.coop.v1',HIT_TTL_MS=90000,MAX_PARTICIPANTS=48;
const time=n=>Number.isSafeInteger(n)&&n>=0,goodGen=n=>time(n)&&n>=1;
const owner=n=>typeof n==='string'&&n.length>0&&n.length<=128&&n===n.normalize('NFC').toLowerCase()&&n.trim().length>0&&!/[\u0000-\u001f\u007f|]/.test(n);
const creature=v=>v===null||typeof v==='string'&&/^s[1-9]\d*$/.test(v)&&Number.isSafeInteger(Number(v.slice(1)));
const row=r=>r&&owner(r.who)&&time(r.at)&&creature(r.cid)&&(r.cid===null?r.cidAt===null:time(r.cidAt)&&r.cidAt<=r.at);
export function coopRead(raw){
 if(raw===undefined)return null;
 try{const s=JSON.parse(raw);if(!s||s.v!==1||!goodGen(s.gen)||!['live','sealed','settled'].includes(s.phase)||!Array.isArray(s.rows)||s.rows.length>MAX_PARTICIPANTS||!s.rows.every(row)||new Set(s.rows.map(r=>r.who)).size!==s.rows.length)return undefined;
  if(s.phase==='live')return s.deathAt===null?s:undefined;
  return time(s.deathAt)&&s.rows.every(r=>r.at<=s.deathAt&&typeof r.award==='boolean'&&typeof r.done==='boolean'&&(s.phase!=='settled'||r.done))?s:undefined
 }catch{return undefined}
}
const fresh=gen=>({v:1,gen,phase:'live',deathAt:null,rows:[]});
const recent=(at,now)=>time(now)&&at<=now&&now-at<=HIT_TTL_MS;
export function coopHit(s,gen,who,cid,now,verified){
 if(!verified||!goodGen(gen)||!owner(who)||!creature(cid)||!time(now)||s===undefined||s&&(s.gen>gen||s.phase==='sealed'||s.gen===gen&&s.phase!=='live'))return null;
 if(s===null||s.gen<gen)s=fresh(gen);
 const rows=s.rows.filter(r=>recent(r.at,now));let old=rows.find(r=>r.who===who);
 if(!old&&rows.length>=MAX_PARTICIPANTS)return null;
 const next={who,at:now,cid:cid??(old&&recent(old.cidAt??0,now)?old.cid:null),cidAt:cid!==null?now:(old?.cid&&recent(old.cidAt,now)?old.cidAt:null)};
 return {...s,rows:[...rows.filter(r=>r.who!==who),next]};
}
export function coopSeal(s,gen,now,killer,eligible){
 if(!goodGen(gen)||!time(now)||s===undefined||s&&(s.gen>gen||s.phase==='sealed'||s.gen===gen&&s.phase!=='live'))return null;
 if(!s||s.gen<gen)s=fresh(gen);
 if(killer){s=coopHit(s,gen,killer.who,killer.cid,now,true);if(!s)return null}
 const rows=killer?s.rows.filter(r=>recent(r.at,now)).map(r=>({...r,cid:r.cid&&recent(r.cidAt,now)?r.cid:null,cidAt:r.cid&&recent(r.cidAt,now)?r.cidAt:null,award:eligible(r.who)===true,done:false})):[]; // no verified fatal source: no credits
 return {...s,phase:'sealed',deathAt:now,rows};
}
export function coopDone(s,who){if(s?.phase!=='sealed'||!s.rows.some(r=>r.who===who&&!r.done))return null;const rows=s.rows.map(r=>r.who===who?{...r,done:true}:r);return {...s,rows,phase:rows.every(r=>r.done)?'settled':'sealed'}}
export function coopEmptyDone(s){return s?.phase==='sealed'&&s.rows.every(r=>r.done)?{...s,phase:'settled'}:null}
export const coopEvidence=(gen,cid)=>'battle:tutorial:pipe:'+gen+':'+cid;
export function resetCoopRaw(raw,who){const s=coopRead(raw);if(s===undefined)throw Error('tutorial cooperative record corrupt');if(!s||!s.rows.some(r=>r.who===who))return raw;if(s.phase==='sealed')throw Error('tutorial settlement pending');return JSON.stringify({...s,rows:s.rows.filter(r=>r.who!==who)})}
