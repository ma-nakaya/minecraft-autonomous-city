export const fresh=()=>({v:1,phase:'idle',due:0});
export function cisternRecord(raw){
 if(raw===undefined)return fresh();
 try{const r=JSON.parse(raw);return r?.v===1&&['idle','armed','opening','open'].includes(r.phase)&&Number.isSafeInteger(r.due)&&r.due>=0&&(r.phase==='armed'?r.due>0:r.due===0)?r:null}catch{return null}
}
// B must transition after A. Native wire and lever readbacks are both required.
export function cisternDecision(r,a,b,now,ttl){
 if(!r||!a||!b||!Number.isSafeInteger(now)||!Number.isSafeInteger(ttl)||ttl<=0)return 'refuse';
 if(r.phase==='open')return 'open';if(r.phase==='opening')return 'flow';
 if(r.phase==='idle')return a.on&&a.power>0?!b.on&&b.power===0?'arm':'reset':b.on?'reset':'wait';
 if(now>=r.due||!a.on||a.power<=0)return 'reset';
 return b.on&&b.power>0?'release':'wait';
}
