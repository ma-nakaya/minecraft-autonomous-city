export const OLD_SETTLEMENT_WITNESS_KEY='lanternmap:old_settlement.witness.v1';
function principal(s){return typeof s==='string'&&s.length>0&&s.length<=128&&s===s.normalize('NFC').toLowerCase()&&!/[\u0000-\u001f\u007f]/.test(s)}
export function oldSettlementReceipt(raw,who){
 if(!principal(who))return null;if(raw===undefined)return {v:1,who,phase:'new'};
 try{const r=JSON.parse(raw);return r?.v===1&&r.who===who&&['new','read','reported'].includes(r.phase)?r:null}catch{return null}
}
export function oldSettlementTransition(r,action,proof){
 if(!r||!proof)return null;if(action==='read'&&r.phase==='new')return {...r,phase:'read'};if(action==='report'&&r.phase==='read')return {...r,phase:'reported'};return null;
}
export function oldSettlementWitness(raw){try{const r=JSON.parse(raw);return r?.v===1&&principal(r.who)&&r.fact==='old-settlement-duty-book'?r:null}catch{return null}}
