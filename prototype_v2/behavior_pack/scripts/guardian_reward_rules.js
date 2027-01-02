function validName(who){return typeof who==='string'&&who.length>0&&who.length<=128&&who===who.normalize('NFC').toLowerCase()&&!/[\u0000-\u001f\u007f]/.test(who)}
export function guardianRewardReceipt(raw,who,gen){
 if(!validName(who)||!Number.isSafeInteger(gen)||gen<1)return null;
 if(raw===undefined)return {v:1,who,gen,phase:'new'};try{const x=JSON.parse(raw);return x?.v===1&&x.who===who&&x.gen===gen&&['new','pending','done'].includes(x.phase)&&(x.phase==='pending'?Number.isInteger(x.slot)&&x.slot>=0&&x.slot<36:x.slot===undefined)?x:null}catch{return null}
}
export const guardianRewardProof=(trial,who)=>!trial||trial.encounter!==null?null:trial.cleared.find(x=>x.who===who)??null;
export function reserveGuardianReward(r,slot){return r?.phase==='new'&&Number.isInteger(slot)&&slot>=0&&slot<36?{...r,phase:'pending',slot}:null}
export function confirmGuardianReward(r,readback){return r?.phase==='pending'&&readback?{v:1,who:r.who,gen:r.gen,phase:'done'}:null}
