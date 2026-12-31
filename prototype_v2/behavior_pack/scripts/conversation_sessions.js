export const isPlayer=id=>typeof id==="string"&&id.startsWith("player:");
export const partnerOf=(s,id)=>s.a===id?s.b:s.a;
export const PLAYER_LEASE=20*30,NPC_LEASE=20*35,NPC_TURNS=4;
export class ConversationSessions {
 constructor(){this.byNpc=new Map();this.seq=0}
 get(id){return this.byNpc.get(id)}
 release(id){const s=this.get(id);if(!s)return null;for(const k of [s.a,s.b])if(this.byNpc.get(k)===s)this.byNpc.delete(k);return s}
 available(id,partner){const s=this.get(id);return !s||partnerOf(s,id)===partner}
 open(id,partner,tick,{replace=false}={}){
  if(!id||!partner||id===partner||isPlayer(id))return null;
  const human=isPlayer(partner),a=this.get(id),b=human?null:this.get(partner);
  if(a&&partnerOf(a,id)===partner){if(a.endingAt!==null)return null;a.until=tick+(human?PLAYER_LEASE:NPC_LEASE);return a}
  if(b)return null; // never steal a different conversation partner
  if(a){if(!human||!replace)return null;this.release(id)}
  const s={id:++this.seq,a:id,b:partner,human,until:tick+(human?PLAYER_LEASE:NPC_LEASE),turns:0,endingAt:null,lostAt:null};
  this.byNpc.set(id,s);if(!human)this.byNpc.set(partner,s);return s
 }
 noteSpeech(id,partner,tick){const s=this.get(id);if(!s||partnerOf(s,id)!==partner||s.endingAt!==null)return null;
  s.turns++;s.lostAt=null;s.until=tick+(s.human?PLAYER_LEASE:NPC_LEASE);
  if(!s.human&&s.turns>=NPC_TURNS)s.endingAt=tick+20*3;
  return s
 }
 unique(){return [...new Set(this.byNpc.values())]}
 // canTalk is the actual loaded, same dimension, nearby field of sight. No teleport, no magic tether.
 expire(tick,canTalk){
  const ended=[];
  for(const s of this.unique()){
   let reason=null;
   if(s.endingAt!==null&&tick>=s.endingAt)reason="completed";
   else if(tick>=s.until)reason="idle";
   else if(!canTalk(s.a,s.b)){s.lostAt??=tick;if(tick-s.lostAt>=40)reason="separated"}
   else s.lostAt=null;
   if(reason){this.release(s.a);ended.push({session:s,reason})}
  }
  return ended
 }
}
