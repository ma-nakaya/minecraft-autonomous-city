export const fresh=()=>({v:1,phase:'idle',due:0});
export function cisternRecord(raw){
 if(raw===undefined)return fresh();
 try{const r=JSON.parse(raw);return r?.v===1&&['idle','armed','opening','blocked','resetting','open'].includes(r.phase)&&Number.isSafeInteger(r.due)&&r.due>=0&&(['armed','resetting'].includes(r.phase)?r.due>0:r.phase==='opening'?true:r.due===0)?r:null}catch{return null}
}
// B must transition after A. Native wire and lever readbacks are both required.
export function cisternDecision(r,a,b,now,ttl){
 if(!r||!a||!b||!Number.isSafeInteger(now)||!Number.isSafeInteger(ttl)||ttl<=0)return 'refuse';
 if(r.phase==='open')return 'open';if(r.phase==='opening')return 'flow';if(r.phase==='blocked')return 'blocked';if(r.phase==='resetting')return 'resetting';
 if(r.phase==='idle')return a.on&&a.power>0?!b.on&&b.power===0?'arm':'reset':b.on?'reset':'wait';
 if(now>=r.due||!a.on||a.power<=0)return 'reset';
 return b.on&&b.power>0?'release':'wait';
}

export const FLOW_TIMEOUT_MS=20000;
export function flowDecision(r,{loaded,clear,safe,arrived},now){if(!r||r.phase!=='opening'||!loaded)return 'wait';if(!clear||!safe)return 'blocked';if(arrived)return 'finish';if(r.due===0)return 'arm_deadline';return now>=r.due?'blocked':'wait'}
