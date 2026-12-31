// One shared correspondence, independent of the order in which players join.
export const letterInitial=()=>({version:1,id:"nagi-letter-01",revision:0,status:"available",holder:null,until:0,events:[]});
export function letterRead(raw){if(raw===undefined)return letterInitial();const s=typeof raw==="string"?JSON.parse(raw):raw;if(s?.version!==1||s.id!=="nagi-letter-01"||!["available","offered","carrying","delivered"].includes(s.status)||!Number.isSafeInteger(s.revision)||!Array.isArray(s.events))throw Error("invalid letter record");return s}
export function usable(s,at){return s.status==="available"||(["offered","carrying"].includes(s.status)&&at>=s.until)}
export function letterActions(s,player,npc,at){
 if(npc==="nagi"&&s.holder===player&&at<s.until){if(s.status==="offered")return ["accept","decline"];if(s.status==="carrying")return ["return"]}
 if(npc==="yuno"&&s.holder===player&&s.status==="carrying"&&at<s.until)return ["deliver"];return []
}
export function letterTransition(s,request,at){
 const {operation,player,npc,revision}=request;
 if(revision!==s.revision||typeof player!=="string"||!player.startsWith("player:"))return {ok:false,error:"状態が変わりました"};
 let status,holder=null,until=0;
 if(operation==="offer"){if(npc!=="nagi"||!usable(s,at))return {ok:false,error:"手紙の依頼は現在出せません"};status="offered";holder=player;until=at+2400}
 else{
   if(!letterActions(s,player,npc,at).includes(operation))return {ok:false,error:"依頼者・期限・状態が一致しません"};
   if(operation==="accept"){status="carrying";holder=player;until=at+24000}
   else if(operation==="deliver"){status="delivered";holder=player}
   else status="available";
 }
 const revisionNext=s.revision+1,event={id:s.id+":"+revisionNext,operation,player,npc,at};
 return {ok:true,state:{...s,revision:revisionNext,status,holder,until,events:[...s.events,event].slice(-20)},event};
}
