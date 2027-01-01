// Fail closed on explicit native zero. A callback is a short-lived fallback only.
export const POWER_FRESH_TICKS=120;
export function windPower(live,seen,now){
 if(Number.isInteger(live)&&live>=0&&live<=15)return live>0;
 return Number.isSafeInteger(now)&&Number.isSafeInteger(seen?.tick)&&now>=seen.tick&&now-seen.tick<=POWER_FRESH_TICKS&&Number.isInteger(seen.level)&&seen.level>0&&seen.level<=15;
}
export function oldGeneration(tags,current){
 if(!Array.isArray(tags)||!Number.isSafeInteger(current)||current<2)return null;
 const all=tags.filter(t=>typeof t==='string'&&/^trial:g[1-9]\d*$/.test(t));
 if(all.length!==1)return null;
 const gen=Number(all[0].slice(7));return Number.isSafeInteger(gen)&&gen>0&&gen<current?gen:null;
}
export const rewardFinal=x=>x?.ok===true||['evidence_used','max_level'].includes(x?.reason);
