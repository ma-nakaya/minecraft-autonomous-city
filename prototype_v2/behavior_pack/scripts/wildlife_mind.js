// Per-individual, generation-scoped physiology. No simulated death, kill or capture while unloaded.
const clamp=(v)=>Math.min(100,Math.max(0,v));
const modes=new Set(["graze","flee","herd","rest","patrol","hunt","defend","investigate","return"]);
export function freshLife(species,gen,now){return {v:1,gen,at:now,hunger:species==="rekkyu"?60:35,fatigue:15,fear:0,mode:"rest",meals:0,escapes:0};}
const finite=n=>Number.isSafeInteger(n)&&n>=0;
export function validateLife(l,gen){return l?.v===1&&l.gen===gen&&finite(l.at)&&[l.hunger,l.fatigue,l.fear].every(n=>finite(n)&&n<=100)&&modes.has(l.mode)&&finite(l.meals)&&finite(l.escapes);}
export function lifeFor(record,species,now){if(!record.life||record.life.gen!==record.gen)record.life=freshLife(species,record.gen,now);else if(!validateLife(record.life,record.gen))throw Error("invalid wildlife life");return record.life;}
export function evolveLife(l,species,now,{kind,grazed=false,threat=false}={}){
 if(!modes.has(kind)||!finite(now)||now-l.at<5000)return false;
 // No catch-up for unloaded periods. One bounded change per verified observation and no prior action results inferred.
 l.at=now;
 l.hunger=clamp(l.hunger+(grazed&&kind==="graze"?-8:species==="rekkyu"?3:2));
 if(grazed&&kind==="graze")l.meals=Math.min(100000,l.meals+1);
 l.fatigue=clamp(l.fatigue+(kind==="rest"?-8:["hunt","flee","defend"].includes(kind)?5:1));
 l.fear=clamp(l.fear+(threat?15:-6));
 if(l.mode==="flee"&&!threat&&kind!=="flee")l.escapes=Math.min(100000,l.escapes+1);
 l.mode=kind;return true;
}
export function verifiedMeal(l){l.hunger=clamp(l.hunger-35);l.meals=Math.min(100000,l.meals+1);}
export function preyBehavior(l,nearPredator,nearHerd){
 if(nearPredator)return "flee";
 if(l.fear>35&&nearHerd)return "herd";
 if(l.fatigue>70&&l.hunger<70)return "rest";
 return l.hunger>45?"graze":nearHerd?"herd":"graze";
}
