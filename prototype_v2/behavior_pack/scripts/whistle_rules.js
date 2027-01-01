import {allSummonSpecies,guardSummonSpecies,lifeSummonSpecies} from './summon_catalog.js';
export const BASIC_WHISTLE='lanternmap:binding_whistle';
const profiles=Object.freeze({
 [BASIC_WHISTLE]:Object.freeze({name:'結び笛',cost:2,species:allSummonSpecies,bonus:null,guide:'全種族・空腹2・死亡時も持ち物に残る'}),
 'lanternmap:guard_whistle':Object.freeze({name:'守りの笛',cost:3,species:guardSummonSpecies,bonus:'resistance',guide:'コクアシ・レッキュウ・カゲヅメ・空腹3・仲間の防御8秒'}),
 'lanternmap:life_whistle':Object.freeze({name:'癒やしの笛',cost:3,species:lifeSummonSpecies,bonus:'heal',guide:'メテ・カスミ・空腹3・自分のHPを2回復'})
});
export const whistleProfile=type=>Object.hasOwn(profiles,type)?profiles[type]:null;
export const isWhistle=type=>whistleProfile(type)!==null;
export const allowsSummon=(profile,species)=>!!profile?.species.includes(species);
export function inventoryWhistle(p,basicOnly=false){try{const inv=p.getComponent('minecraft:inventory')?.container;if(!inv)return false;for(let i=0;i<inv.size;i++){const t=inv.getItem(i)?.typeId;if(basicOnly?t===BASIC_WHISTLE:isWhistle(t))return true}return false}catch{return false}}
export const selectedWhistle=p=>{try{return whistleProfile(p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId)}catch{return null}};
export const BONUS_KEY='lanternmap:whistle.bonus.v1',BONUS_MS=60000;
export function applyWhistleBonus(p,e,profile,now=Date.now()){
 if(!profile?.bonus)return 'none';
 try{
  const old=p.getDynamicProperty(BONUS_KEY);if(old!==undefined&&(!Number.isSafeInteger(old)||old<0))return 'unknown';
  if(old>now)return 'cooldown';
  const due=now+BONUS_MS;p.setDynamicProperty(BONUS_KEY,due);if(p.getDynamicProperty(BONUS_KEY)!==due)return 'unknown';
  if(profile.bonus==='resistance'){e.addEffect('resistance',160,{amplifier:0,showParticles:true});return 'resistance'}
  if(profile.bonus==='heal'){const h=p.getComponent('minecraft:health');if(!h||!Number.isFinite(h.currentValue)||!Number.isFinite(h.effectiveMax))return 'unknown';const target=Math.min(h.effectiveMax,h.currentValue+2);h.setCurrentValue(target);return h.currentValue===target?'heal':'unknown'}
  return 'unknown'
 }catch{return 'unknown'}
}
export function protectBasicSlot(p,slot){try{
 const inv=p.getComponent('minecraft:inventory')?.container;if(!inv||!Number.isInteger(slot)||slot<0||slot>=inv.size)return false;
 const item=inv.getItem(slot);if(item?.typeId!==BASIC_WHISTLE||item.keepOnDeath===true)return false;
 item.keepOnDeath=true;inv.setItem(slot,item);
 return inv.getItem(slot)?.typeId===BASIC_WHISTLE&&inv.getItem(slot)?.keepOnDeath===true
 }catch{return false}}
export function protectBasicInventory(p){try{const inv=p.getComponent('minecraft:inventory')?.container;if(inv)for(let slot=0;slot<inv.size;slot++)protectBasicSlot(p,slot)}catch{}}
