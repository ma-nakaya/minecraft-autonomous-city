import {readableText} from './display_ja.js';
// Entity name tags use only actual engine health. ASCII bar survives fallback
// mobile fonts; color formatting reset is explicit and no inferred HP is shown.
export function healthTag(base,hp,max){
 if(typeof base!=='string'||!Number.isFinite(hp)||!Number.isFinite(max)||max<=0||hp<0||hp>max)return base;
 const ratio=hp/max,n=hp>0?Math.max(1,Math.min(10,Math.ceil(ratio*10))):0,color=ratio>.5?'§a':ratio>.25?'§e':'§c';
 return base+'\n'+color+'|'.repeat(n)+'§8'+'|'.repeat(10-n)+'§r';
}
export function updateHealthTag(e,base){
 try{if(!e?.isValid)return false;const health=e.getComponent('minecraft:health'),hp=health?.currentValue,max=health?.effectiveMax??health?.defaultValue;const tag=healthTag(readableText(base),hp,max);if(e.nameTag!==tag)e.nameTag=tag;return true}catch{return false}
}

