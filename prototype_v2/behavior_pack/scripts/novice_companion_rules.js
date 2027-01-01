export const NOVICE_KEY='lanternmap:novice.companion.v1.';
const principal=n=>typeof n==='string'&&n.trim()&&n.length<=128?n.normalize('NFC').toLowerCase():null;
export const noviceKey=n=>principal(n)?NOVICE_KEY+encodeURIComponent(principal(n)):null;
export function noviceReceipt(raw,name){if(raw===undefined)return null;try{const s=JSON.parse(raw);return s?.v===1&&s.who===principal(name)&&/^s[1-9]\d*$/.test(s.creature)?s:undefined}catch{return undefined}}
export function novicePhase({eligible,receipt,ledger,whistle,beams,hunger,manifested}){
 if(!eligible||receipt!==null||!ledger?.ok)return null;
 if(manifested&&ledger.active&&ledger.creatures.some(c=>c.id===ledger.active))return 'complete';
 if(ledger.creatures.some(c=>c.xp>0))return null; // returning experienced players
 if(!whistle)return Number.isInteger(beams)&&beams>=2?'craft':'materials';
 if(!ledger.creatures.length)return 'capture';
 if(!Number.isFinite(hunger))return null;
 if(hunger<4)return 'food';
 return 'summon';
}
export function completeNovice(world,name,ledger,verifiedEntity){
 const key=noviceKey(name);if(!key||noviceReceipt(world.getDynamicProperty(key),name)!==null||!verifiedEntity||!ledger?.ok||!ledger.active||!ledger.creatures.some(c=>c.id===ledger.active))return false;
 const record=JSON.stringify({v:1,who:principal(name),creature:ledger.active});world.setDynamicProperty(key,record);return world.getDynamicProperty(key)===record;
}
