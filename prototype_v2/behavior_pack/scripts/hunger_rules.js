// Actual engine hunger, two points per new summon, never reduce below two.
export const SUMMON_HUNGER_COST=2,MIN_HUNGER_AFTER=2,EMERGENCY_HUNGER=6;
export const FOOD_GUIDE='携帯食を手に持ち、長押しで食べる。北の共同商店（X=-5 Z=-20）で2貨、対岸の炊事場（X=94 Z=21）で落ち枝と交換。空腹がひどい時は旅人宿のイスで休めます。';
export function hungerSnapshot(p){try{const c=p.getComponent('minecraft:player.hunger'),value=c?.currentValue,max=c?.effectiveMax??c?.defaultValue;if(!Number.isFinite(value)||!Number.isFinite(max)||value<0||value>max)return null;return {c,value,max}}catch{return null}}
export function summonCost(h,cost=SUMMON_HUNGER_COST){if(![2,3].includes(cost)||!h||h.value<cost+MIN_HUNGER_AFTER)return null;return h.value-cost}
export function writeHunger(h,target){try{if(!h||!Number.isFinite(target)||target<0||target>h.max||h.c.currentValue!==h.value)return false;h.c.setCurrentValue(target);return h.c.currentValue===target}catch{return false}}
export function emergencyHunger(h){return h&&h.value<Math.min(h.max,EMERGENCY_HUNGER)?Math.min(h.max,EMERGENCY_HUNGER):null}
