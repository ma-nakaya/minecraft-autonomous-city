// Display-only public resident speech. The authoritative resident name and memories never use this string.
export const BUBBLE_TTL=100, BUBBLE_PREFIX='§r\n§f「', WAITING_TTL=600;
export function bubbleText(base,text){if(typeof base!=='string'||!base||typeof text!=='string')return null;
 const clean=text.replace(/§./gu,'').replace(/§/gu,'').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim();
 if(!clean)return null;const a=Array.from(clean),lines=[];if(a.length>36)a.splice(35,a.length-35,'…');for(let i=0;i<a.length;i+=18)lines.push(a.slice(i,i+18).join(''));return base+BUBBLE_PREFIX+lines.join('\n')+'」§r'
}
const near=(a,b,r)=>{try{return a.dimension.id===b.dimension.id&&Math.hypot(a.location.x-b.location.x,a.location.y-b.location.y,a.location.z-b.location.z)<=r}catch{return false}};
export class SpeechBubbles{
 constructor(){this.rows=new Map();this.seen=new Map();this.stats={shown:0,expired:0,cleared:0,recovered:0,failed:0,duplicates:0,waiting:0}}
 clear(id){const r=this.rows.get(id);if(!r)return;this.rows.delete(id);try{if(r.e.isValid&&r.e.nameTag===r.tag){r.e.nameTag=r.base;if(r.e.nameTag!==r.base)this.stats.failed++}this.stats.cleared++}catch{this.stats.failed++}}
 clearSession(session){if(!session)return;for(const [id,r] of this.rows)if(r.session===session.id)this.clear(id)}
 show({id,listenerId,e,target,base,text,event,session,tick,committed,publicSpeech,observed}){
  if(!committed||!publicSpeech||!observed||!session||session.human||!id||id===listenerId||!((session.a===id&&session.b===listenerId)||(session.b===id&&session.a===listenerId))||typeof event!=='string'||!event||!Number.isSafeInteger(tick)||!near(e,target,3.5)||!e.isValid||!target.isValid)return false;
  const key=id+'|'+event;if(this.seen.has(key)){this.stats.duplicates++;return false}
  const tag=bubbleText(base,text);if(!tag)return false;
  this.clearSession(session);this.clear(id);
  try{if(e.nameTag!==base)return false;e.nameTag=tag;if(e.nameTag!==tag){if(e.nameTag.startsWith(base+BUBBLE_PREFIX))e.nameTag=base;this.stats.failed++;return false}this.rows.set(id,{e,entityId:e.id,listenerId,listenerEntityId:target.id,base,tag,session:session.id,until:tick+BUBBLE_TTL});this.seen.set(key,tick+BUBBLE_TTL*4);if(this.seen.size>128)this.seen.delete(this.seen.keys().next().value);this.stats.shown++;return true}catch{this.stats.failed++;return false}
 }
 showWaiting({id,e,base,tick}){
  if(!id||!e?.isValid||typeof base!=='string'||!base||!Number.isSafeInteger(tick))return false;
  const existing=this.rows.get(id);if(existing&&!existing.waiting)return false;
  this.clear(id);const tag=base+'\n…';
  try{if(e.nameTag!==base&&e.nameTag!==tag)return false;e.nameTag=tag;if(e.nameTag!==tag){this.stats.failed++;return false}this.rows.set(id,{e,entityId:e.id,listenerId:null,listenerEntityId:null,base,tag,session:null,waiting:true,until:tick+WAITING_TTL});this.stats.waiting++;return true}catch{this.stats.failed++;return false}
 }
 reconcile(actors,profiles,sessions,tick){
  for(const [id,r] of this.rows){const e=actors.get(id);
   if(r.waiting){if(tick>=r.until||!e||e.id!==r.entityId){if(tick>=r.until)this.stats.expired++;this.clear(id)}continue}
   const target=actors.get(r.listenerId),lease=sessions.get(id);
   if(tick>=r.until||!e||!target||e.id!==r.entityId||target.id!==r.listenerEntityId||!lease||lease.human||lease.id!==r.session||!near(e,target,4.5)){if(tick>=r.until)this.stats.expired++;this.clear(id)}
  }
  for(const [id,e] of actors){const base=profiles[id]?.name;if(!base||this.rows.has(id))continue;try{if(e.nameTag===base+'\n…'||e.nameTag.startsWith(base+BUBBLE_PREFIX)){e.nameTag=base;if(e.nameTag===base)this.stats.recovered++;else this.stats.failed++}}catch{}}
  for(const [key,until] of this.seen)if(until<=tick)this.seen.delete(key)
 }
 status(){return {active:this.rows.size,stats:{...this.stats},rows:[...this.rows].map(([id,r])=>({id,listener:r.listenerId,until:r.until,waiting:!!r.waiting,verified:r.e.isValid&&r.e.nameTag===r.tag}))}}
}
