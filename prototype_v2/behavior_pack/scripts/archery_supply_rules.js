// Local practice equipment; missing items only, not a repeatable unrestricted reward.
export const ARCHERY_COOLDOWN=120000;
const BOW='minecraft:bow',ARROW='minecraft:arrow',integer=n=>Number.isSafeInteger(n)&&n>=0,eq=(a,b)=>a?.type===b.type&&a?.amount===b.amount;
export function archeryReceipt(raw,who){
 if(typeof who!=='string'||!who)return null;
 if(raw===undefined)return {v:1,who,phase:'new',seq:0,next:0};
 try{const r=JSON.parse(raw);if(r?.v!==1||r.who!==who||!integer(r.seq)||r.seq<1||!integer(r.next))return null;
 if(r.phase==='done')return r;
 if(r.phase!=='pending'||!Array.isArray(r.items)||r.items.length<1||r.items.length>2||new Set(r.items.map(i=>i.slot)).size!==r.items.length||new Set(r.items.map(i=>i.type)).size!==r.items.length||!r.items.every(i=>integer(i.slot)&&i.slot<100&&(i.type===BOW&&i.amount===1||i.type===ARROW&&i.amount===(r.seq===1?8:4))))return null;return r;
 }catch{return null}
}
export function claimArchery({raw,who,now,size,read,write,save}){
 const r=archeryReceipt(raw,who);if(!r||!integer(now)||!integer(size)||size<1||size>100)return 'uncertain';
 if(r.phase==='pending'){if(!r.items.every(i=>i.slot<size&&eq(read(i.slot),i)))return 'uncertain';return save({v:1,who,phase:'done',seq:r.seq,next:r.next})?'recovered':'pending'}
 const all=Array.from({length:size},(_,i)=>read(i)),missing=[{type:BOW,amount:1},{type:ARROW,amount:r.seq===0?8:4}].filter(i=>!all.some(v=>v?.type===i.type));
 if(!missing.length)return 'equipped';
 if(now<r.next)return 'cooldown';
 const empty=all.map((v,i)=>v===null?i:-1).filter(i=>i>=0);if(empty.length<missing.length)return 'full';
 const items=missing.map((v,i)=>({...v,slot:empty[i]})),next=now+ARCHERY_COOLDOWN,seq=r.seq+1;
 if(!integer(next)||!integer(seq))return 'uncertain';
 if(!save({v:1,who,phase:'pending',seq,next,items}))return 'pending';
 if(!items.every(i=>read(i.slot)===null))return 'uncertain';
 for(const i of items)if(!write(i.slot,{type:i.type,amount:i.amount})||!eq(read(i.slot),i))return 'pending';
 return save({v:1,who,phase:'done',seq,next})?'granted':'pending';
}
