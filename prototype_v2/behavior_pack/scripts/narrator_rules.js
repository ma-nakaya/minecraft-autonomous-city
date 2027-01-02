const n=x=>Number.isSafeInteger(x)&&x>=0;
const obj=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
export const BEATS=Object.freeze(['offer-note','warn-dispatch','cache-ready']);
const identity=x=>typeof x==='string'&&x.length>0&&x.length<=128&&x===x.normalize('NFC').toLowerCase()&&!/[\u0000-\u001f]/.test(x);
const TTL=26000,FRESH=30000,COOLDOWN=120000,MAX=48;
export function eligibleBeat(f){
 if(!f||f.available!==true||f.pumpReceipt!==true||f.pumpFlow!==true||f.inspected!==true||f.day!==true||f.inSight!==true||f.inside!==true)return null;
 if(f.spring==='none')return 'offer-note';
 if(f.spring!=='read'||f.noteVerified!==true||f.dispatchAvailable!==true||f.dispatch==='read')return null;
 return f.dispatchCleared===true?'cache-ready':f.dispatchCleared===false?'warn-dispatch':null;
}
export function narratorSnapshot(f){
 const beat=eligibleBeat(f);if(!beat||!n(f.tick))return null;
 return {world:{},director:{v:1,mode:'narrator',candidate:beat,region:'springwood',worker:'io',factId:'spring-story:'+f.tick,observedTick:f.tick,progress:beat==='offer-note'?'pump_repaired':beat==='warn-dispatch'?'note_read':'dispatch_cleared',pumpFlow:true,noteVerified:beat!=='offer-note',day:true,inSight:true}};
}
export const narratorInitial=()=>({v:1,nextAt:0,active:null,entries:[],last:null});
export function narratorRead(raw){
 if(raw===undefined)return narratorInitial();
 try{const s=JSON.parse(raw);if(!obj(s,['v','nextAt','active','entries','last'])||s.v!==1||!n(s.nextAt)||!Array.isArray(s.entries)||s.entries.length>MAX)return null;
  const who=new Set();for(const e of s.entries){if(!obj(e,['who','seen','until'])||!identity(e.who)||who.has(e.who)||!n(e.until)||!Array.isArray(e.seen)||new Set(e.seen).size!==e.seen.length||!e.seen.every(b=>BEATS.includes(b)))return null;who.add(e.who)}
  const a=s.active;if(a!==null){
   if(!obj(a,['who','gen','beat','id','tick','startedAt','deadline','phase','source','validUntil'])||!who.has(a.who)||!n(a.gen)||a.gen<1||!BEATS.includes(a.beat)||!n(a.tick)||!n(a.startedAt)||a.deadline!==a.startedAt+TTL||a.id!=='narrator-io-'+a.startedAt+'-'+a.tick||s.nextAt!==a.startedAt+COOLDOWN||!n(a.validUntil))return null;
   if(a.phase==='pending'){if(a.source!==null||a.validUntil!==0)return null}
   else if(a.phase==='approved'){if(!['model','fixture','fallback'].includes(a.source)||a.validUntil<a.startedAt||a.validUntil>a.deadline+FRESH)return null}
   else return null;
  }
  if(s.last!==null&&(!obj(s.last,['beat','source','outcome','at'])||!BEATS.includes(s.last.beat)||!['model','fixture','fallback'].includes(s.last.source)||!['offered','deferred','expired'].includes(s.last.outcome)||!n(s.last.at)))return null;
  return s
 }catch{return null}
}
export function narratorBegin(s,who,gen,f,now){
 const snap=narratorSnapshot(f);if(!s||s.active||!snap||!identity(who)||!n(gen)||gen<1||!n(now)||now<s.nextAt)return null;
 const old=s.entries.find(e=>e.who===who),beat=snap.director.candidate;
 if(old&&(old.until>now||old.seen.includes(beat))||!old&&s.entries.length>=MAX)return null;
 const entries=s.entries.filter(e=>e.who!==who).concat({who,seen:old?.seen??[],until:now+COOLDOWN});
 const a={who,gen,beat,id:'narrator-io-'+now+'-'+f.tick,tick:f.tick,startedAt:now,deadline:now+TTL,phase:'pending',source:null,validUntil:0};
 return {...s,nextAt:now+COOLDOWN,active:a,entries};
}
export function narratorResolve(s,response,now){
 const a=s?.active;if(a?.phase!=='pending'||!n(now)||now<a.startedAt)return null;
 const d=response?.decision,src=response?.source;
 if(response?.status==='ready'&&obj(d,['choice'])&&['model','fixture'].includes(src)){
  if(d.choice==='defer'&&now<=a.deadline)return {...s,active:null,last:{beat:a.beat,source:src,outcome:'deferred',at:now}};
  if(d.choice===a.beat&&now<=a.deadline)return {...s,active:{...a,phase:'approved',source:src,validUntil:now+FRESH}};
 }
 if(response?.status==='failed'||now>=a.deadline)return {...s,active:{...a,phase:'approved',source:'fallback',validUntil:Math.min(now,a.deadline)+FRESH}};
 return null;
}
export function narratorCanOffer(s,who,gen,f,now){
 const a=s?.active;return !!a&&a.phase==='approved'&&a.who===who&&a.gen===gen&&n(now)&&now>=a.startedAt&&now<=a.validUntil&&eligibleBeat(f)===a.beat;
}
export function narratorOffered(s,who,gen,f,now){
 if(!narratorCanOffer(s,who,gen,f,now))return null;
 const a=s.active;return {...s,active:null,entries:s.entries.map(e=>e.who===who?{...e,seen:[...new Set([...e.seen,a.beat])]}:e),last:{beat:a.beat,source:a.source,outcome:'offered',at:now}};
}
export function narratorExpire(s,now){
 const a=s?.active;if(a?.phase!=='approved'||now<=a.validUntil)return null;
 return {...s,active:null,last:{beat:a.beat,source:a.source,outcome:'expired',at:now}};
}
