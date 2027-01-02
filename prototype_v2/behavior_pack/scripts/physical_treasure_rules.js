// A physical reward is separate from the existing durable journal/keys/shards.
// Only an explicit configured chest can pay out. Pending ambiguity fails closed.
export const PHYSICAL_TREASURE=Object.freeze({east_workshop:Object.freeze({type:'lanternmap:roadguard_spear',amount:1,label:'道守りのやり'})});
export const physicalReward=id=>Object.hasOwn(PHYSICAL_TREASURE,id)?PHYSICAL_TREASURE[id]:null;
const matches=(v,w)=>!!v&&v.type===w.type&&v.amount===w.amount;
export function physicalReceipt(raw,who,id){const reward=physicalReward(id);if(!reward||typeof who!=='string'||!who)return null;if(raw===undefined)return {v:1,who,id,phase:'new'};try{const r=JSON.parse(raw);if(r?.v!==1||r.who!==who||r.id!==id)return null;if(r.phase==='done')return r;if(r.phase==='pending'&&Number.isInteger(r.slot)&&r.slot>=0&&r.slot<100&&matches(r.item,reward))return r;return null}catch{return null}}
export function claimPhysical({raw,who,id,size,read,write,save}){
 const reward=physicalReward(id),r=physicalReceipt(raw,who,id);if(!r||!reward||!Number.isInteger(size)||size<1||size>100)return 'uncertain';
 const done={v:1,who,id,phase:'done'};if(r.phase==='done')return 'already';
 if(r.phase==='pending'){if(r.slot>=size||!matches(read(r.slot),reward))return 'uncertain';return save(done)?'recovered':'pending'}
 let slot=-1;for(let i=0;i<size;i++)if(read(i)===null){slot=i;break}if(slot<0)return 'full';
 const item={type:reward.type,amount:reward.amount},pending={v:1,who,id,phase:'pending',slot,item};
 if(!save(pending))return 'pending';if(read(slot)!==null)return 'uncertain';
 if(!write(slot,item)||!matches(read(slot),item))return 'pending';
 return save(done)?'granted':'pending';
}
