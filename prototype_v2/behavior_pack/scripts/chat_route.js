export function selectChatTarget(message,near,focused,otherPlayers){
 const text=String(message??"").trim();if(!text||text.startsWith("/")||text.length>240)return null;
 const ordered=[...near].sort((a,b)=>a.distance-b.distance);
 for(const a of ordered){for(const prefix of [a.name+":",a.name+"：","@"+a.name+" ","＠"+a.name+" "])if(text.startsWith(prefix)){const body=text.slice(prefix.length).trim();return body?{id:a.id,text:body}:null}}
 const selected=near.find(a=>a.id===focused);
 if(selected)return {id:selected.id,text};
 if(otherPlayers||ordered.length!==1||ordered[0].distance>3.5)return null;
 return {id:ordered[0].id,text}
}
