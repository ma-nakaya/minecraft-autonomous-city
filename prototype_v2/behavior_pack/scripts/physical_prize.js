import {guardianRewardReceipt as readReceipt,reserveGuardianReward as reserve,confirmGuardianReward as confirm} from './guardian_reward_rules.js';
// Generic single-prize transaction for authored equipment/supply caches.
export function claimPhysicalPrize({raw,who,gen,inv,save,make,isPrize}){try{
 let r=readReceipt(raw,who,gen);if(!r||!inv)return 'invalid';if(r.phase==='done')return 'done';
 if(r.phase==='new'){
  const slot=Array.from({length:Math.min(inv.size,36)},(_,i)=>i).find(i=>!inv.getItem(i));if(slot===undefined)return 'full';const i=make();if(!i||!isPrize(i))return 'invalid';const n=reserve(r,slot);
  if(!n||!save(n)||inv.getItem(slot))return 'uncertain';r=n;inv.setItem(slot,i);
 }
 const n=confirm(r,isPrize(inv.getItem(r.slot)));if(!n||!save(n))return 'uncertain';return 'awarded';
}catch{return 'uncertain'}}
